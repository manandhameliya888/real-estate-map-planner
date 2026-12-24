'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, ChevronLeft, Crosshair, Hexagon, Loader2, RectangleHorizontal, Search, Trash2 } from 'lucide-react';
import { api } from '@/lib/api';
import { geocode, type GeocodeResult } from '@/lib/geocode';
import {
  demoParcelPolygon,
  polygonAreaSqFt,
  polygonCentroid,
  polygonEdgeLengthsFt,
  polygonToLocalFt,
} from '@/lib/geo';
import { fmtArea, fmtLand, fmtLength, fromDisplayLength, lengthUnit, toDisplayLength, type UnitSystem } from '@/lib/format';
import { type GeoPolygon, type ZoningPreset } from '@/lib/types';
import { PLAN_TEMPLATES, TEMPLATE_GROUPS, findTemplate, templateParams } from '@/lib/templates';
import type { ParcelMapHandle } from '@/components/map/ParcelMap';
import { LogoMark } from '@/components/brand/Logo';
import { Segmented } from '@/components/ui/Fields';

const ParcelMap = dynamic(() => import('@/components/map/ParcelMap').then((m) => m.ParcelMap), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-slate-200 text-sm text-slate-500">
      <Loader2 size={16} className="mr-2 animate-spin" /> Loading satellite map…
    </div>
  ),
});

export default function NewPlanPage() {
  const router = useRouter();
  const mapRef = useRef<ParcelMapHandle>(null);
  const [boundary, setBoundary] = useState<GeoPolygon | null>(null);
  const [drawing, setDrawing] = useState(false);
  const [unitSystem, setUnitSystem] = useState<UnitSystem>('imperial');

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<GeocodeResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [presets, setPresets] = useState<ZoningPreset[]>([]);
  const [presetId, setPresetId] = useState('');
  const [rectW, setRectW] = useState('300');
  const [rectD, setRectD] = useState('200');
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [templateId, setTemplateId] = useState('townhomes');
  const suggested = findTemplate(templateId)?.demoParcel;
  // Picking a building type also suggests a typical parcel size for the rectangle tool
  const chooseTemplate = (id: string) => {
    setTemplateId(id);
    const t = findTemplate(id);
    if (!t) return;
    setRectW(String(Math.round(toDisplayLength(t.demoParcel.widthFt, unitSystem))));
    setRectD(String(Math.round(toDisplayLength(t.demoParcel.depthFt, unitSystem))));
  };

  useEffect(() => {
    api.zoningPresets().then(setPresets).catch(() => undefined);
    // Typology pages link here as /app/new?template=garden
    const fromUrl = findTemplate(new URLSearchParams(window.location.search).get('template'));
    if (fromUrl) chooseTemplate(fromUrl.id);
  }, []);

  const stats = useMemo(() => {
    if (!boundary) return null;
    const c = polygonCentroid(boundary);
    const local = polygonToLocalFt(boundary, c);
    const sides = polygonEdgeLengthsFt(local);
    return { area: polygonAreaSqFt(local), perimeter: sides.reduce((a, b) => a + b, 0), sides };
  }, [boundary]);

  const search = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    setSearchError(null);
    try {
      const rows = await geocode(query.trim());
      setResults(rows);
      if (!rows.length) setSearchError('No matches — try adding the city or postcode.');
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : String(err));
    } finally {
      setSearching(false);
    }
  };

  const pick = (r: GeocodeResult) => {
    setResults([]);
    setAddress(r.label);
    if (!name) setName(r.label.split(',').slice(0, 2).join(',').trim());
    if (r.bbox) mapRef.current?.fitBounds(...r.bbox);
    else mapRef.current?.flyTo({ lat: r.lat, lng: r.lng }, 18);
  };

  const placeRectangle = () => {
    const w = fromDisplayLength(Number(rectW), unitSystem);
    const d = fromDisplayLength(Number(rectD), unitSystem);
    if (!(w > 5 && d > 5)) return;
    const center = mapRef.current?.getCenter();
    if (!center) return;
    setBoundary(demoParcelPolygon(center, w, d));
    setTimeout(() => mapRef.current?.zoomToBoundary(), 50);
  };

  const create = async () => {
    if (!boundary) return;
    setCreating(true);
    setError(null);
    const preset = presets.find((p) => p.id === presetId);
    const template = findTemplate(templateId) ?? PLAN_TEMPLATES[0];
    const templateDefaults = templateParams(template);
    try {
      const doc = await api.createProject({
        name: name.trim() || 'Untitled plan',
        address: address || undefined,
        boundary,
        centroid: polygonCentroid(boundary),
        typologies: template.typologies.map((t) => ({ ...t })),
        // Building-type defaults first; a chosen zoning preset overrides the zoning limits.
        params: preset
          ? {
              ...templateDefaults,
              zoningDistrict: `${preset.jurisdiction} ${preset.district}`,
              frontSetbackFt: preset.frontSetbackFt,
              sideSetbackFt: preset.sideSetbackFt,
              rearSetbackFt: preset.rearSetbackFt,
              maxStories: preset.maxStories,
              maxLotCoveragePct: preset.maxLotCoveragePct,
              maxFar: preset.maxFar,
              parkingStallsPerUnit: preset.parkingStallsPerUnit,
            }
          : templateDefaults,
      });
      router.push(`/app/project/${doc.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
      setCreating(false);
    }
  };

  return (
    <div className="relative h-screen">
      <ParcelMap
        handleRef={mapRef}
        className="absolute inset-0"
        boundary={boundary}
        onBoundaryChange={setBoundary}
        onDrawingChange={setDrawing}
        unitSystem={unitSystem}
      />

      <aside className="absolute bottom-4 left-4 top-4 z-[1000] flex w-[360px] flex-col overflow-hidden rounded-xl bg-white shadow-2xl">
        <div className="flex items-center gap-2 border-b border-slate-100 px-4 py-3">
          <Link href="/app" className="flex items-center text-slate-400 hover:text-slate-700" title="Back to my plans">
            <ChevronLeft size={18} />
            <LogoMark size={22} />
          </Link>
          <h1 className="font-semibold">New site plan</h1>
          <div className="ml-auto">
            <Segmented
              value={unitSystem}
              onChange={setUnitSystem}
              options={[
                { value: 'imperial', label: 'ft' },
                { value: 'metric', label: 'm' },
              ]}
            />
          </div>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto p-4">
          {/* 1. find */}
          <Step n={1} title="Find your site">
            <form onSubmit={search} className="flex gap-2">
              <div className="relative flex-1">
                <Search size={15} className="absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Address, city or place"
                  className="w-full rounded-lg border border-slate-300 py-2 pl-8 pr-2 text-sm focus:border-teal-500 focus:outline-none"
                />
              </div>
              <button type="submit" disabled={searching} className="rounded-lg bg-slate-900 px-3 text-sm font-semibold text-white disabled:opacity-60">
                {searching ? <Loader2 size={15} className="animate-spin" /> : 'Go'}
              </button>
            </form>
            {results.length > 0 && (
              <ul className="max-h-48 divide-y divide-slate-100 overflow-y-auto rounded-lg border border-slate-200 text-xs">
                {results.map((r) => (
                  <li key={`${r.lat},${r.lng}`}>
                    <button type="button" onClick={() => pick(r)} className="w-full px-3 py-2 text-left hover:bg-teal-50">
                      {r.label}
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {searchError && <p className="text-xs text-amber-700">{searchError}</p>}
            <button
              type="button"
              onClick={() =>
                navigator.geolocation?.getCurrentPosition(
                  (pos) => mapRef.current?.flyTo({ lat: pos.coords.latitude, lng: pos.coords.longitude }, 18),
                  () => setSearchError('Location permission denied'),
                )
              }
              className="flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
            >
              <Crosshair size={13} /> Use my location
            </button>
          </Step>

          {/* 2. outline */}
          <Step n={2} title="Outline the parcel">
            <div className="grid grid-cols-2 gap-2">
              <ToolButton active={drawing} onClick={() => mapRef.current?.startDraw('Polygon')} icon={<Hexagon size={16} />} label="Draw polygon" />
              <ToolButton onClick={() => mapRef.current?.startDraw('Rectangle')} icon={<RectangleHorizontal size={16} />} label="Draw rectangle" />
            </div>
            {drawing && (
              <p className="rounded-md bg-teal-50 px-2 py-1.5 text-[11px] text-teal-800">
                Click each corner on the map. Click the first corner again to finish.{' '}
                <button type="button" className="font-semibold underline" onClick={() => mapRef.current?.cancelDraw()}>
                  Cancel
                </button>
              </p>
            )}
            <div className="rounded-lg border border-slate-200 p-2.5">
              <div className="text-[11px] font-semibold text-slate-500">…or place an exact size at the map centre</div>
              <div className="mt-2 flex items-center gap-1.5 text-xs">
                <input value={rectW} onChange={(e) => setRectW(e.target.value)} className="w-16 rounded border border-slate-300 px-1.5 py-1 text-right" aria-label="Width" inputMode="decimal" />
                <span className="text-slate-400">×</span>
                <input value={rectD} onChange={(e) => setRectD(e.target.value)} className="w-16 rounded border border-slate-300 px-1.5 py-1 text-right" aria-label="Depth" inputMode="decimal" />
                <span className="text-slate-500">{lengthUnit(unitSystem)}</span>
                <button type="button" onClick={placeRectangle} className="ml-auto rounded-md bg-slate-100 px-2 py-1 font-semibold text-slate-700 hover:bg-slate-200">
                  Place
                </button>
              </div>
            </div>

            {stats && boundary ? (
              <div className="space-y-2 rounded-lg bg-slate-900 p-3 text-white">
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-teal-300">Parcel size</div>
                    <div className="text-2xl font-bold tabular-nums">{fmtLand(stats.area, unitSystem)}</div>
                    <div className="text-xs tabular-nums text-slate-400">{fmtArea(stats.area, unitSystem)}</div>
                  </div>
                  <div className="text-right text-xs text-slate-300">
                    Perimeter
                    <div className="font-semibold tabular-nums text-white">{fmtLength(stats.perimeter, unitSystem)}</div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1 border-t border-slate-700 pt-2">
                  {stats.sides.map((s, i) => (
                    <span key={i} className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] tabular-nums text-slate-300">
                      {String.fromCharCode(65 + (i % 26))}: {fmtLength(s, unitSystem)}
                    </span>
                  ))}
                </div>
                <button type="button" onClick={() => setBoundary(null)} className="flex items-center gap-1 text-[11px] text-slate-400 hover:text-red-300">
                  <Trash2 size={12} /> Clear outline
                </button>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Tip: zoom in close (the scale bar is bottom-right) and trace the lot lines you see on the imagery.
                Drag the corner handles afterwards to fine-tune.
              </p>
            )}
          </Step>

          {/* 3. details */}
          <Step n={3} title="Details">
            <label className="block text-xs font-medium text-slate-600">
              Plan name
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Elm St infill" className="mt-1 w-full rounded-lg border border-slate-300 px-2.5 py-2 text-sm focus:border-teal-500 focus:outline-none" />
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Building type
              <select value={templateId} onChange={(e) => chooseTemplate(e.target.value)} aria-label="Building type" className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm">
                {TEMPLATE_GROUPS.map((g) => (
                  <optgroup key={g} label={g}>
                    {PLAN_TEMPLATES.filter((t) => t.group === g).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
              <span className="mt-1 block text-[11px] font-normal text-slate-400">{findTemplate(templateId)?.summary}</span>
              {suggested && (
                <span className="mt-0.5 block text-[11px] font-normal text-slate-400">
                  Typical site: {fmtLand(suggested.widthFt * suggested.depthFt, unitSystem)} ({fmtLength(suggested.widthFt, unitSystem)} × {fmtLength(suggested.depthFt, unitSystem)})
                  {stats && stats.area < suggested.widthFt * suggested.depthFt * 0.35 && ' — your parcel is smaller, so expect fewer or smaller buildings.'}
                </span>
              )}
            </label>
            <label className="block text-xs font-medium text-slate-600">
              Zoning (optional)
              <select value={presetId} onChange={(e) => setPresetId(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-sm">
                <option value="">Default rules — edit later</option>
                {presets.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.jurisdiction} — {p.district}
                  </option>
                ))}
              </select>
            </label>
          </Step>
        </div>

        <div className="border-t border-slate-100 p-4">
          {error && <p className="mb-2 rounded-md bg-red-50 px-2 py-1.5 text-xs text-red-700">{error}</p>}
          <button
            type="button"
            disabled={!boundary || creating}
            onClick={create}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-600 py-2.5 text-sm font-semibold text-white hover:bg-teal-500 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {creating ? <Loader2 size={16} className="animate-spin" /> : null}
            {boundary ? 'Create plan' : 'Outline a parcel to continue'} {boundary && !creating && <ArrowRight size={16} />}
          </button>
        </div>
      </aside>
    </div>
  );
}

function Step({ n, title, children }: { n: number; title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h2 className="flex items-center gap-2 text-sm font-semibold">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-[11px] font-bold text-white">{n}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function ToolButton({ icon, label, onClick, active }: { icon: React.ReactNode; label: string; onClick: () => void; active?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
        active ? 'border-teal-500 bg-teal-50 text-teal-700' : 'border-slate-200 text-slate-700 hover:border-teal-500'
      }`}
    >
      {icon} {label}
    </button>
  );
}
