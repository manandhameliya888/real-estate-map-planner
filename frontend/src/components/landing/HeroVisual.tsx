'use client';

import { useEffect, useMemo, useState } from 'react';
import { computeMetrics, demoParcelPolygon, useOf } from '@/lib/geo';
import { packSitePlan } from '@/lib/packing';
import { PLAN_TEMPLATES, templateParams } from '@/lib/templates';
import type { GeoPoint } from '@/lib/types';
import { PlanThumbnail } from '@/components/plan/PlanThumbnail';
import { TYPOLOGY_COLORS } from '@/components/plan/colors';

const CENTER: GeoPoint = { lat: 30.2672, lng: -97.7431 };
/** A cross-section of what the planner does, from houses on lots to towers and warehouses. */
const HERO_IDS = ['townhomes', 'subdivision', 'multifamily', 'midrise', 'highrise', 'office', 'retail', 'industrial'];
const HERO = HERO_IDS.map((id) => PLAN_TEMPLATES.find((t) => t.id === id)!).filter(Boolean);
const boundaryFor = (t: (typeof HERO)[number]) => demoParcelPolygon(CENTER, t.demoParcel.widthFt, t.demoParcel.depthFt);

/**
 * Hero visual: the real planner packing a typical parcel for each building type in turn,
 * next to the numbers it produces. Runs in the browser; no store, so it never clashes with the demo below.
 */
export function HeroVisual() {
  const [idx, setIdx] = useState(0);
  const [paused, setPaused] = useState(false);
  const [cache, setCache] = useState<Record<string, ReturnType<typeof plan>>>({});
  const t = HERO[idx];

  useEffect(() => {
    if (cache[t.id]) return;
    const id = setTimeout(() => setCache((c) => ({ ...c, [t.id]: plan(idx) })), 0);
    return () => clearTimeout(id);
  }, [idx, t.id, cache]);

  useEffect(() => {
    if (paused) return;
    const id = setInterval(() => setIdx((i) => (i + 1) % HERO.length), 4200);
    return () => clearInterval(id);
  }, [paused]);

  const p = cache[t.id];
  const mix = useMemo(
    () =>
      p
        ? p.typologies.map((ty, i) => {
            const use = useOf(ty);
            const count =
              use === 'residential'
                ? p.metrics.unitMix[ty.id] ?? 0
                : use === 'hotel'
                  ? (p.metrics.buildingMix?.[ty.id] ?? 0) * (ty.unitsPerBuilding ?? 0)
                  : Math.round((p.metrics.gfaMix?.[ty.id] ?? 0) / 1000);
            const unit = use === 'residential' ? '' : use === 'hotel' ? ' keys' : 'k sf';
            return { name: ty.name, count, unit, color: TYPOLOGY_COLORS[i % TYPOLOGY_COLORS.length] };
          })
        : [],
    [p],
  );
  const maxMix = Math.max(1, ...mix.map((x) => x.count));

  return (
    <div
      className="grid overflow-hidden rounded-2xl border border-slate-700/60 bg-slate-900 shadow-2xl shadow-teal-900/30 md:grid-cols-[1fr_280px]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      data-testid="hero-visual"
    >
      <div className="relative bg-slate-100">
        <div className="absolute left-3 top-3 z-10 flex flex-wrap gap-1.5">
          {HERO.map((x, i) => (
            <button
              key={x.id}
              type="button"
              onClick={() => setIdx(i)}
              className={`rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm transition ${i === idx ? 'bg-slate-900 text-white' : 'bg-white/90 text-slate-600 hover:bg-white'}`}
            >
              {x.name}
            </button>
          ))}
        </div>
        {p ? (
          <PlanThumbnail key={t.id} boundary={boundaryFor(t)} centroid={CENTER} elements={p.elements} typologies={p.typologies} className="h-[340px] w-full animate-[fadein_.5s_ease] p-4 pt-12 md:h-[420px]" />
        ) : (
          <div className="h-[340px] md:h-[420px]" />
        )}
        <div className="absolute bottom-2 left-3 text-[10px] text-slate-500">
          {((t.demoParcel.widthFt * t.demoParcel.depthFt) / 43560).toFixed(1)} ac parcel · planned live in your browser
        </div>
      </div>
      <div className="space-y-4 p-5 text-white">
        <div className="grid grid-cols-3 gap-2 text-center">
          {!p || p.metrics.unitCount > 0 ? (
            <>
              <Big label="Units" value={p ? p.metrics.unitCount.toLocaleString() : '–'} />
              <Big label={(p?.metrics.lotCount ?? 0) > 0 ? 'Lots' : 'Beds'} value={p ? ((p.metrics.lotCount ?? 0) > 0 ? p.metrics.lotCount! : p.metrics.bedCount ?? 0).toLocaleString() : '–'} />
            </>
          ) : (
            <>
              <Big label="k sf" value={Math.round(p.metrics.gfaSqFt / 1000).toLocaleString()} />
              <Big label="Buildings" value={Object.values(p.metrics.buildingMix ?? {}).reduce((a, b) => a + b, 0).toLocaleString()} />
            </>
          )}
          <Big label="Stalls req." value={p ? String(p.metrics.requiredStalls ?? 0) : '–'} />
        </div>
        <div>
          <div className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Program</div>
          <div className="space-y-2">
            {mix.map((x) => (
              <div key={x.name} className="text-[11px]">
                <div className="flex justify-between text-slate-300">
                  <span className="truncate">{x.name}</span>
                  <b className="tabular-nums text-white">
                    {x.count.toLocaleString()}
                    {x.unit}
                  </b>
                </div>
                <div className="mt-1 h-1.5 overflow-hidden rounded bg-slate-800">
                  <div className="h-full rounded transition-all duration-500" style={{ width: `${(x.count / maxMix) * 100}%`, background: x.color }} />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2 border-t border-slate-800 pt-4 text-[11px]">
          <Small label="Floor area" value={p ? `${Math.round(p.metrics.gfaSqFt).toLocaleString()} sf` : '–'} accent />
          <Small label="Lot coverage" value={p ? `${p.metrics.lotCoveragePct.toFixed(1)}%` : '–'} />
          <Small label="FAR" value={p ? p.metrics.far.toFixed(2) : '–'} />
          <Small label="Density" value={p ? `${(p.metrics.densityUnitsPerAcre ?? 0).toFixed(1)} du/ac` : '–'} />
        </div>
      </div>
    </div>
  );
}

function plan(idx: number) {
  const t = HERO[idx];
  const BOUNDARY = boundaryFor(t);
  const params = templateParams(t);
  const typologies = t.typologies.map((x) => ({ ...x }));
  const elements = packSitePlan({ boundary: BOUNDARY, centroid: CENTER, params, typologies });
  const metrics = computeMetrics(BOUNDARY, CENTER, elements, params, typologies);
  return { elements, metrics, typologies };
}

function Big({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-800/70 px-2 py-2.5">
      <div className="font-display text-2xl font-bold tabular-nums leading-none">{value}</div>
      <div className="mt-1 text-[10px] text-slate-400">{label}</div>
    </div>
  );
}

function Small({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div>
      <div className="text-slate-400">{label}</div>
      <div className={`text-sm font-bold tabular-nums ${accent ? 'text-teal-300' : 'text-white'}`}>{value}</div>
    </div>
  );
}
