'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import type * as Leaflet from 'leaflet';
import type { ProjectDocument } from '@/lib/types';
import { STATUS_META } from '@/lib/checks';
import { fmtLand } from '@/lib/format';

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);

/** Every plan as a pin on one map, coloured by deal status. */
export function DealsMap({ projects, className }: { projects: ProjectDocument[]; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Leaflet.Map | null>(null);
  const layerRef = useRef<Leaflet.LayerGroup | null>(null);
  const LRef = useRef<typeof Leaflet | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const L = (await import('leaflet')).default;
      if (cancelled || !ref.current) return;
      LRef.current = L;
      const map = L.map(ref.current, { center: [39.5, -98.35], zoom: 4, maxZoom: 19 });
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        maxZoom: 19,
        attribution: '&copy; OpenStreetMap contributors',
      }).addTo(map);
      mapRef.current = map;
      layerRef.current = L.layerGroup().addTo(map);
      draw();
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [projects]);

  function draw() {
    const L = LRef.current;
    const map = mapRef.current;
    const layer = layerRef.current;
    if (!L || !map || !layer) return;
    layer.clearLayers();
    const pts: Leaflet.LatLngTuple[] = [];
    for (const p of projects) {
      if (!p.centroid) continue;
      const meta = STATUS_META[p.status || 'active'];
      const ll: Leaflet.LatLngTuple = [p.centroid.lat, p.centroid.lng];
      pts.push(ll);
      L.circleMarker(ll, { radius: 9, color: '#fff', weight: 2, fillColor: meta.dot, fillOpacity: 0.95 })
        .bindPopup(
          `<div style="min-width:180px">
            <div style="font-weight:700;font-size:13px">${esc(p.name)}</div>
            ${p.address ? `<div style="color:#64748b;font-size:11px">${esc(p.address)}</div>` : ''}
            <div style="margin-top:6px;font-size:12px"><b>${p.metrics.unitCount}</b> homes · ${fmtLand(p.metrics.siteAreaSqFt, 'imperial')}</div>
            <div style="margin-top:2px;font-size:11px;color:${meta.dot};font-weight:700">${meta.label}</div>
            <a href="/app/project/${encodeURIComponent(p.id)}" style="display:inline-block;margin-top:8px;font-weight:600;color:#0f766e">Open plan →</a>
          </div>`,
        )
        .addTo(layer);
    }
    if (pts.length === 1) map.setView(pts[0], 15);
    else if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [40, 40], maxZoom: 15 });
  }

  return <div ref={ref} className={className} data-testid="deals-map" />;
}
