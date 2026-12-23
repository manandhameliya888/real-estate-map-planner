import { DEFAULT_SITE_PARAMS, type SiteParams, type UnitTypology } from './types';

/** A starting point for a new plan: building types plus typical zoning inputs for that product. */
export type PlanTemplate = {
  id: string;
  name: string;
  summary: string;
  typologies: UnitTypology[];
  params: Partial<SiteParams>;
};

const base = { canMirror: true, canRotate: true };

export const PLAN_TEMPLATES: PlanTemplate[] = [
  {
    id: 'townhomes',
    name: 'Townhomes',
    summary: '2- and 3-storey for-sale or rental townhomes with a shared surface lot.',
    typologies: [
      { ...base, id: 'th-2br', rentMonthly: 2700, name: '2BR Townhome', widthFt: 24, depthFt: 45, stories: 2, beds: 2, minNeighborSetbackFt: 6, mixRatio: 0.6 },
      { ...base, id: 'th-3br', rentMonthly: 3400, name: '3BR Townhome', widthFt: 28, depthFt: 48, stories: 3, beds: 3, minNeighborSetbackFt: 6, mixRatio: 0.4 },
    ],
    params: { maxStories: 3, parkingStallsPerUnit: 1.5 },
  },
  {
    id: 'garden',
    name: 'Garden apartments',
    summary: '3-storey breezeway buildings of 12 units, spaced around surface parking.',
    typologies: [
      { ...base, id: 'garden-1br', rentMonthly: 1450, name: 'Garden · 1BR', widthFt: 120, depthFt: 40, stories: 3, beds: 1, unitsPerBuilding: 12, minNeighborSetbackFt: 30, mixRatio: 0.5 },
      { ...base, id: 'garden-2br', rentMonthly: 1850, name: 'Garden · 2BR', widthFt: 140, depthFt: 42, stories: 3, beds: 2, unitsPerBuilding: 12, minNeighborSetbackFt: 30, mixRatio: 0.5 },
    ],
    params: { maxStories: 3, maxLotCoveragePct: 35, maxFar: 1, parkingStallsPerUnit: 1.75, sideSetbackFt: 15 },
  },
  {
    id: 'multifamily',
    name: 'Walk-up multifamily',
    summary: '4-storey walk-up or elevator buildings with studios to 2BRs.',
    typologies: [
      { ...base, id: 'mf-1br', rentMonthly: 1550, name: 'Walk-up · Studio/1BR', widthFt: 160, depthFt: 60, stories: 4, beds: 1, unitsPerBuilding: 32, minNeighborSetbackFt: 25, mixRatio: 0.55 },
      { ...base, id: 'mf-2br', rentMonthly: 2150, name: 'Walk-up · 2BR', widthFt: 160, depthFt: 60, stories: 4, beds: 2, unitsPerBuilding: 24, minNeighborSetbackFt: 25, mixRatio: 0.45 },
    ],
    params: { maxStories: 4, maxLotCoveragePct: 40, maxFar: 1.6, parkingStallsPerUnit: 1.25, frontSetbackFt: 20 },
  },
  {
    id: 'subdivision',
    name: 'Single-family subdivision',
    summary: 'Detached homes with side yards; parking is in each driveway and garage.',
    typologies: [
      { ...base, id: 'sfh-3br', rentMonthly: 3400, name: '3BR House', widthFt: 36, depthFt: 50, stories: 2, beds: 3, minNeighborSetbackFt: 12, mixRatio: 0.6 },
      { ...base, id: 'sfh-4br', rentMonthly: 4200, name: '4BR House', widthFt: 44, depthFt: 55, stories: 2, beds: 4, minNeighborSetbackFt: 12, mixRatio: 0.4 },
    ],
    params: { maxStories: 2, maxLotCoveragePct: 40, maxFar: 0.6, parkingStallsPerUnit: 0, adaStallPct: 0 },
  },
];

export function findTemplate(id: string | null | undefined): PlanTemplate | undefined {
  return PLAN_TEMPLATES.find((t) => t.id === id);
}

export function templateParams(t: PlanTemplate): SiteParams {
  return { ...DEFAULT_SITE_PARAMS, ...t.params };
}
