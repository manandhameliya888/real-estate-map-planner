import type { DealStatus, ProjectMetrics, SiteParams } from './types';

export type Check = { label: string; ok: boolean };

/** The zoning and parking checks shown in the yield panel, options and scheme comparison. */
export function planChecks(m: ProjectMetrics, params: SiteParams): Check[] {
  const v = m.setbackViolations;
  const required = m.requiredStalls ?? Math.ceil(m.unitCount * params.parkingStallsPerUnit);
  return [
    { label: 'Inside setbacks', ok: !v.some((x) => x.includes('setback')) },
    { label: 'Inside parcel line', ok: !v.some((x) => x.includes('outside parcel')) },
    { label: `Height ≤ ${params.maxStories} stories`, ok: !v.some((x) => x.includes('stories')) },
    { label: `Lot coverage ≤ ${params.maxLotCoveragePct}%`, ok: m.lotCoveragePct <= params.maxLotCoveragePct },
    { label: `FAR ≤ ${params.maxFar}`, ok: m.far <= params.maxFar },
    { label: 'Parking requirement met', ok: m.parkingStalls >= required },
  ];
}

export const isCompliant = (m: ProjectMetrics, params: SiteParams) => planChecks(m, params).every((c) => c.ok);

export const STATUS_META: Record<DealStatus, { label: string; cls: string; dot: string }> = {
  active: { label: 'Active', cls: 'bg-sky-100 text-sky-800', dot: '#0284c7' },
  paused: { label: 'On hold', cls: 'bg-amber-100 text-amber-800', dot: '#d97706' },
  won: { label: 'Won', cls: 'bg-emerald-100 text-emerald-800', dot: '#059669' },
  lost: { label: 'Passed', cls: 'bg-slate-200 text-slate-700', dot: '#64748b' },
  completed: { label: 'Completed', cls: 'bg-violet-100 text-violet-800', dot: '#7c3aed' },
};
