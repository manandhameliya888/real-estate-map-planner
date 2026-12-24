import { computeFinance, computeMetrics, useOf } from './geo';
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

type Variant = { name: string; typologies: UnitTypology[]; params: SiteParams };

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
  const lots = (base.params.siteLayout ?? 'rows') === 'lots';
  // Taller variants only where adding floors is normal: apartments, offices, hotels, storage — not houses on lots,
  // warehouses, shops or data halls. Very tall caps are limited to +50% so a 4-storey block doesn't jump to 40.
  const stackable = (t: UnitTypology) => {
    const use = useOf(t);
    if (lots) return false;
    return use === 'residential' ? (t.unitsPerBuilding ?? 1) > 1 : ['office', 'medical', 'hotel', 'storage'].includes(use);
  };
  const taller = (t: UnitTypology) => (stackable(t) ? Math.max(t.stories, Math.min(maxStories, Math.ceil(t.stories * 1.5))) : t.stories);
  const heights: Array<{ label: string; fn: (t: UnitTypology) => number }> = [{ label: '', fn: (t) => t.stories }];
  if (!lots && ts.some((t) => taller(t) > t.stories)) heights.push({ label: ' · taller', fn: taller });

  // Parking alternatives: a garage for mid-rise and up, surface for low-rise plans now in a structure
  const mode = base.params.parkingMode ?? 'surface';
  const parking: Array<{ label: string; params: SiteParams }> = [{ label: '', params: base.params }];
  const tall = ts.some((t) => t.stories >= 4);
  if (!lots && mode === 'surface' && tall) parking.push({ label: ' · garage', params: { ...base.params, parkingMode: 'garage' } });
  if (!lots && mode !== 'surface' && !ts.some((t) => t.stories >= 8)) parking.push({ label: ' · surface lot', params: { ...base.params, parkingMode: 'surface' } });

  const out: Variant[] = [];
  for (const mix of mixes) {
    for (const h of heights) {
      for (const pk of parking) {
        out.push({
          name: mix.label + h.label + pk.label,
          params: pk.params,
          typologies: ts.map((t, i) => ({ ...t, mixRatio: mix.ratios[i], stories: h.fn(t) })),
        });
      }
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
    const elements = packSitePlan({ boundary: base.boundary, centroid: base.centroid, params: v.params, typologies: v.typologies });
    const metrics = computeMetrics(base.boundary, base.centroid, elements, v.params, v.typologies);
    // Different inputs can pack to the same result — keep one of each
    const key = `${v.params.parkingMode ?? 'surface'}:${metrics.unitCount}:${Object.values(metrics.unitMix).join(',')}:${Math.round(metrics.gfaSqFt)}`;
    if (!seen.has(key) && metrics.gfaSqFt > 0) {
      seen.add(key);
      options.push({
        id: `opt-${i}`,
        name: v.name,
        params: v.params,
        typologies: v.typologies,
        elements,
        metrics,
        finance: computeFinance(metrics, v.typologies, base.finance),
        compliant: isCompliant(metrics, v.params),
      });
    }
    onProgress?.(i + 1, list.length);
    if (i % 3 === 2) await new Promise((r) => setTimeout(r, 0));
  }
  return options;
}

export type OptionSort = 'units' | 'beds' | 'area' | 'yield' | 'profit' | 'far' | 'parking';

export const SORTS: { value: OptionSort; label: string; get: (o: PlanOption) => number }[] = [
  { value: 'yield', label: 'Yield on cost', get: (o) => o.finance.yieldOnCost },
  { value: 'profit', label: 'Profit', get: (o) => o.finance.profit },
  { value: 'units', label: 'Homes', get: (o) => o.metrics.unitCount },
  { value: 'beds', label: 'Bedrooms', get: (o) => o.metrics.bedCount ?? 0 },
  { value: 'area', label: 'Floor area', get: (o) => o.metrics.gfaSqFt },
  { value: 'far', label: 'FAR', get: (o) => o.metrics.far },
  { value: 'parking', label: 'Parking ratio', get: (o) => o.metrics.parkingRatio },
];
