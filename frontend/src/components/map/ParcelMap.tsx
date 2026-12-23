'use client';

import 'leaflet/dist/leaflet.css';
import '@geoman-io/leaflet-geoman-free/dist/leaflet-geoman.css';
import { useEffect, useImperativeHandle, useRef, useState, type MutableRefObject } from 'react';
import type * as Leaflet from 'leaflet';
import { elementCorners, localFtToLngLat } from '@/lib/geo';
import type { GeoPoint, GeoPolygon, PlanElement, UnitTypology } from '@/lib/types';
import { fmtLength, type UnitSystem } from '@/lib/format';
import { CATEGORY_ORDER, elementColor } from '@/components/plan/colors';

export type ParcelMapHandle = {
  startDraw: (shape: 'Polygon' | 'Rectangle') => void;
  cancelDraw: () => void;
  flyTo: (p: GeoPoint, zoom?: number) => void;
  fitBounds: (south: number, north: number, west: number, east: number) => void;
  getCenter: () => GeoPoint;
  zoomToBoundary: () => void;
};

type Props = {
  boundary: GeoPolygon | null;
  onBoundaryChange?: (b: GeoPolygon) => void;
  editable?: boolean;
  overlay?: { elements: PlanElement[]; centroid: GeoPoint; typologies: UnitTypology[] } | null;
  initialCenter?: GeoPoint;
  initialZoom?: number;
  unitSystem?: UnitSystem;
  onDrawingChange?: (drawing: boolean) => void;
  className?: string;
  /** Receives imperative controls (draw, fly to…). A prop rather than a ref so it survives next/dynamic. */
  handleRef?: MutableRefObject<ParcelMapHandle | null>;
};

const PARCEL_STYLE = { color: '#14b8a6', weight: 3, fillColor: '#2dd4bf', fillOpacity: 0.15 };

function ringToBoundary(latlngs: Leaflet.LatLng[]): GeoPolygon {
  const ring = latlngs.map((ll) => [ll.lng, ll.lat]);
  ring.push([...ring[0]]);
  return { type: 'Polygon', coordinates: [ring] };
}

/**
 * Free satellite basemap (Esri World Imagery) + OpenStreetMap streets, with
 * parcel drawing/editing by Leaflet-Geoman. No API key needed.
 */
export function ParcelMap({
    boundary,
    onBoundaryChange,
    editable = true,
    overlay,
    initialCenter = { lat: 39.5, lng: -98.35 },
    initialZoom = 4,
    unitSystem = 'imperial',
    onDrawingChange,
    className,
    handleRef,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const LRef = useRef<typeof Leaflet | null>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const parcelRef = useRef<Leaflet.Polygon | null>(null);
  const labelsRef = useRef<Leaflet.LayerGroup | null>(null);
  const overlayRef = useRef<Leaflet.LayerGroup | null>(null);
  const lastEmitted = useRef<string>('');
  const fitted = useRef(false);
  const [ready, setReady] = useState(false);

  // Latest callbacks/settings, readable from Leaflet event handlers
  const onChangeRef = useRef(onBoundaryChange);
  onChangeRef.current = onBoundaryChange;
  const onDrawingRef = useRef(onDrawingChange);
  onDrawingRef.current = onDrawingChange;
  const unitRef = useRef(unitSystem);
  unitRef.current = unitSystem;

  const drawEdgeLabels = () => {
    const L = LRef.current;
    const map = mapRef.current;
    const poly = parcelRef.current;
    const group = labelsRef.current;
    if (!L || !map || !group) return;
    group.clearLayers();
    if (!poly) return;
    const ring = (poly.getLatLngs() as Leaflet.LatLng[][])[0] || [];
    ring.forEach((a, i) => {
      const b = ring[(i + 1) % ring.length];
      const meters = map.distance(a, b);
      if (meters < 1) return;
      const mid = L.latLng((a.lat + b.lat) / 2, (a.lng + b.lng) / 2);
      L.marker(mid, {
        interactive: false,
        pmIgnore: true,
        icon: L.divIcon({
          className: 'pp-edge-label',
          html: `<span>${fmtLength(meters / 0.3048, unitRef.current)}</span>`,
          iconSize: [0, 0],
        }),
      } as Leaflet.MarkerOptions).addTo(group);
    });
  };

  const emitFromParcel = () => {
    const poly = parcelRef.current;
    if (!poly) return;
    const ring = (poly.getLatLngs() as Leaflet.LatLng[][])[0];
    if (!ring || ring.length < 3) return;
    const b = ringToBoundary(ring);
    lastEmitted.current = JSON.stringify(b);
    drawEdgeLabels();
    onChangeRef.current?.(b);
  };

  // --- one-time map setup -------------------------------------------------
  useEffect(() => {
    let cancelled = false;
    let ro: ResizeObserver | null = null;
    (async () => {
      const L = (await import('leaflet')).default;
      await import('@geoman-io/leaflet-geoman-free');
      if (cancelled || !containerRef.current) return;
      LRef.current = L;

      const map = L.map(containerRef.current, {
        center: [initialCenter.lat, initialCenter.lng],
        zoom: initialZoom,
        maxZoom: 21,
        zoomControl: true,
      });
      const satellite = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          maxNativeZoom: 19,
          maxZoom: 21,
          attribution:
            'Imagery &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community',
        },
      );
      const labels = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        { maxNativeZoom: 19, maxZoom: 21, pane: 'overlayPane', opacity: 0.9 },
      );
      const streets = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxNativeZoom: 19,
        maxZoom: 21,
        attribution: '&copy; OpenStreetMap contributors',
      });
      const satelliteWithLabels = L.layerGroup([satellite, labels]).addTo(map);
      // Free terrain base maps
      const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
        subdomains: 'abc',
        maxNativeZoom: 17,
        maxZoom: 21,
        attribution: 'Map data &copy; OpenStreetMap contributors, SRTM | Style &copy; OpenTopoMap (CC-BY-SA)',
      });
      const usgsTopo = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}', {
        maxNativeZoom: 16,
        maxZoom: 21,
        attribution: 'USGS The National Map',
      });
      // Site-intelligence overlays (free public data)
      const hillshade = L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Elevation/World_Hillshade/MapServer/tile/{z}/{y}/{x}',
        { maxNativeZoom: 16, maxZoom: 21, opacity: 0.45, attribution: 'Hillshade &copy; Esri' },
      );
      const wetlands = L.tileLayer.wms(
        'https://fwspublicservices.wim.usgs.gov/wetlandsmapservice/services/Wetlands/MapServer/WMSServer',
        {
          layers: '0',
          format: 'image/png',
          transparent: true,
          opacity: 0.6,
          maxZoom: 21,
          attribution: 'Wetlands: U.S. Fish & Wildlife Service NWI',
        },
      );
      L.control
        .layers(
          { Satellite: satelliteWithLabels, Streets: streets, 'Topographic (contours)': topo, 'USGS Topo (US)': usgsTopo },
          { 'Terrain hillshade': hillshade, 'Wetlands (US, USFWS)': wetlands },
          { position: 'topright' },
        )
        .addTo(map);
      L.control.scale({ position: 'bottomright', imperial: true, metric: true }).addTo(map);

      overlayRef.current = L.layerGroup().addTo(map);
      labelsRef.current = L.layerGroup().addTo(map);

      map.pm.setGlobalOptions({ allowSelfIntersection: false, snappable: true, pathOptions: PARCEL_STYLE });
      map.on('pm:drawstart', () => onDrawingRef.current?.(true));
      map.on('pm:drawend', () => onDrawingRef.current?.(false));
      map.on('pm:create', (e: { layer: Leaflet.Layer }) => {
        const layer = e.layer as Leaflet.Polygon;
        const ring = (layer.getLatLngs() as Leaflet.LatLng[][])[0];
        map.removeLayer(layer);
        if (ring && ring.length >= 3) onChangeRef.current?.(ringToBoundary(ring));
      });
      map.on('zoomend', drawEdgeLabels);

      mapRef.current = map;
      ro = new ResizeObserver(() => map.invalidateSize());
      ro.observe(containerRef.current);
      setReady(true);
    })();
    return () => {
      cancelled = true;
      ro?.disconnect();
      mapRef.current?.remove();
      mapRef.current = null;
      parcelRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // --- keep the parcel polygon in sync with the `boundary` prop ------------
  useEffect(() => {
    const L = LRef.current;
    const map = mapRef.current;
    if (!ready || !L || !map) return;
    const json = boundary ? JSON.stringify(boundary) : '';
    if (json && json === lastEmitted.current && parcelRef.current) return; // our own edit echoing back

    parcelRef.current?.remove();
    parcelRef.current = null;
    if (!boundary) {
      drawEdgeLabels();
      return;
    }
    lastEmitted.current = json;
    const latlngs = boundary.coordinates[0].slice(0, -1).map(([lng, lat]) => L.latLng(lat, lng));
    const poly = L.polygon(latlngs, PARCEL_STYLE).addTo(map);
    parcelRef.current = poly;
    if (editable) {
      poly.pm.enable({ allowSelfIntersection: false, draggable: false });
      poly.on('pm:markerdrag', drawEdgeLabels);
      poly.on('pm:edit', emitFromParcel);
    }
    if (!fitted.current) {
      map.fitBounds(poly.getBounds(), { padding: [60, 60], maxZoom: 19 });
      fitted.current = true;
    }
    drawEdgeLabels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, boundary, editable]);

  useEffect(() => {
    if (ready) drawEdgeLabels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [unitSystem, ready]);

  // --- plan overlay (units, parking … on top of the satellite image) -------
  useEffect(() => {
    const L = LRef.current;
    const group = overlayRef.current;
    if (!ready || !L || !group) return;
    group.clearLayers();
    if (!overlay) return;
    const sorted = [...overlay.elements]
      .filter((e) => e.visible !== false)
      .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category));
    for (const el of sorted) {
      const latlngs = elementCorners(el).map((p) => {
        const g = localFtToLngLat(p.xFt, p.yFt, overlay.centroid);
        return L.latLng(g.lat, g.lng);
      });
      L.polygon(latlngs, {
        color: '#0f172a',
        weight: el.type === 'unit' ? 0.8 : 0.3,
        fillColor: elementColor(el, overlay.typologies),
        fillOpacity: el.type === 'unit' ? 0.9 : 0.7,
        interactive: false,
        pmIgnore: true,
      } as Leaflet.PolylineOptions).addTo(group);
    }
  }, [ready, overlay]);

  useImperativeHandle(handleRef, () => ({
    startDraw: (shape) => {
      mapRef.current?.pm.enableDraw(shape, { allowSelfIntersection: false, pathOptions: PARCEL_STYLE });
    },
    cancelDraw: () => mapRef.current?.pm.disableDraw(),
    flyTo: (p, zoom = 18) => mapRef.current?.flyTo([p.lat, p.lng], zoom, { duration: 1.2 }),
    fitBounds: (s, n, w, e) =>
      mapRef.current?.flyToBounds(
        [
          [s, w],
          [n, e],
        ],
        { maxZoom: 19, duration: 1.2 },
      ),
    getCenter: () => {
      const c = mapRef.current?.getCenter();
      return c ? { lat: c.lat, lng: c.lng } : initialCenter;
    },
    zoomToBoundary: () => {
      if (parcelRef.current && mapRef.current) {
        mapRef.current.fitBounds(parcelRef.current.getBounds(), { padding: [60, 60], maxZoom: 19 });
      }
    },
  }));

  return <div ref={containerRef} className={className} />;
}
