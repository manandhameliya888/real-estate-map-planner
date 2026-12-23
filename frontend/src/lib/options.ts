import { computeFinance, computeMetrics } from './geo';
import { packSitePlan } from './packing';
import { isCompliant } from './checks';
import type { FinanceInputs, FinanceResult, GeoPoint, GeoPolygon, PlanElement, ProjectMetrics, SiteParams, UnitTypology } from './types';

export type PlanOption = {
  id: string;
  name: string;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
  metrics: ProjectMetrics;
  finance: FinanceResult;
  compliant: boolean;
};

type Base = {
  boundary: GeoPolygon;
  centroid: GeoPoint;
  params: SiteParams;
  typologies: UnitTypology[];
  finance: FinanceInputs;
};

type Variant = { name: string; typologies: UnitTypology[] };

/** Unit-mix × height variations of the current plan. Each is packed with the real planner. */
function variants(base: Base): Variant[] {
  const ts = base.typologies.filter((t) => t.widthFt > 0 && t.depthFt > 0);
  const mixes: Array<{ label: string; ratios: number[] }> = [{ label: 'Current mix', ratios: ts.map((t) => t.mixRatio) }];
  if (ts.length > 1) {
    mixes.push({ label: 'Even mix', ratios: ts.map(() => 1 / ts.length) });
    ts.forEach((t, i) => mixes.push({ label: `All ${t.name}`, ratios: ts.map((_, j) => (j === i ? 1 : 0)) }));
    ts.forEach((t, i) => mixes.push({ label: `${t.name}-heavy`, ratios: ts.map((_, j) => (j === i ? 0.75 : 0.25 / (ts.length - 1))) }));
  }
  const maxStories = base.params.maxStories;
  const heights: Array<{ label: string; fn: (t: UnitTypology) => number }> = [{ label: '', fn: (t) => t.stories }];
  if (ts.some((t) => t.stories < maxStories)) heights.push({ label: ' · max height', fn: () => maxStories });

  const out: Variant[] = [];
  for (const mix of mixes) {
    for (const h of heights) {
      out.push({
        name: mix.label + h.label,
        typologies: ts.map((t, i) => ({ ...t, mixRatio: mix.ratios[i], stories: h.fn(t) })),
      });
    }
  }
  return out;
}

/**
 * Generate design options. Runs in small batches so the page stays responsive on big sites;
 * `onProgress` receives the options found so far.
 */
export async function generateOptions(base: Base, onProgress?: (done: number, total: number) => void): Promise<PlanOption[]> {
  const list = variants(base);
  const options: PlanOption[] = [];
  const seen = new Set<string>();
  for (let i = 0; i < list.length; i++) {
    const v = list[i];
    const elements = packSitePlan({ boundary: base.boundary, centroid: base.centroid, params: base.params, typologies: v.typologies });
    const metrics = computeMetrics(base.boundary, base.centroid, elements, base.params, v.typologies);
    // Different inputs can pack to the same result — keep one of each
    const key = `${metrics.unitCount}:${Object.values(metrics.unitMix).join(',')}:${Math.round(metrics.gfaSqFt)}`;
    if (!seen.has(key) && metrics.unitCount > 0) {
      seen.add(key);
      options.push({
        id: `opt-${i}`,
        name: v.name,
        params: base.params,
        typologies: v.typologies,
        elements,
        metrics,
        finance: computeFinance(metrics, v.typologies, base.finance),
        compliant: isCompliant(metrics, base.params),
      });
    }
    onProgress?.(i + 1, list.length);
    if (i % 3 === 2) await new Promise((r) => setTimeout(r, 0));
  }
  return options;
}

export type OptionSort = 'units' | 'beds' | 'yield' | 'profit' | 'far' | 'parking';

export const SORTS: { value: OptionSort; label: string; get: (o: PlanOption) => number }[] = [
  { value: 'yield', label: 'Yield on cost', get: (o) => o.finance.yieldOnCost },
  { value: 'profit', label: 'Profit', get: (o) => o.finance.profit },
  { value: 'units', label: 'Homes', get: (o) => o.metrics.unitCount },
  { value: 'beds', label: 'Bedrooms', get: (o) => o.metrics.bedCount ?? 0 },
  { value: 'far', label: 'FAR', get: (o) => o.metrics.far },
  { value: 'parking', label: 'Parking ratio', get: (o) => o.metrics.parkingRatio },
];
