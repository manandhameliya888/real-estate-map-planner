import { DEFAULT_SITE_PARAMS, type SiteParams, type UnitTypology } from './types';

export type TemplateGroup = 'Residential' | 'Mixed-use' | 'Commercial' | 'Industrial & special';

/**
 * A starting point for a new plan: building types plus typical zoning inputs for that product.
 * Sizes, rents and costs are typical US / Canadian figures for a first pass — not local advice.
 */
export type PlanTemplate = {
  id: string;
  name: string;
  group: TemplateGroup;
  summary: string;
  typologies: UnitTypology[];
  params: Partial<SiteParams>;
  /** Parcel size (ft) used for demos and suggested when sizing a new plan. */
  demoParcel: { widthFt: number; depthFt: number };
};

const base = { canMirror: true, canRotate: true };

export const PLAN_TEMPLATES: PlanTemplate[] = [
  // ------------------------------------------------------------------ Residential
  {
    id: 'subdivision',
    name: 'Single-family community',
    group: 'Residential',
    summary: 'Detached houses on lots along internal streets, with 2-car garages and a community park.',
    typologies: [
      { ...base, id: 'sfh-3br', name: '3BR House', rentMonthly: 2800, hardCostPerSf: 145, widthFt: 36, depthFt: 40, stories: 2, beds: 3, garageSpaces: 2, lotWidthFt: 50, lotDepthFt: 110, minNeighborSetbackFt: 10, mixRatio: 0.6 },
      { ...base, id: 'sfh-4br', name: '4BR House', rentMonthly: 3400, hardCostPerSf: 145, widthFt: 42, depthFt: 44, stories: 2, beds: 4, garageSpaces: 2, lotWidthFt: 60, lotDepthFt: 110, minNeighborSetbackFt: 10, mixRatio: 0.4 },
    ],
    params: { zoningDistrict: 'R-1 Single-family', siteLayout: 'lots', maxStories: 2, maxLotCoveragePct: 40, maxFar: 0.6, parkingStallsPerUnit: 2, frontSetbackFt: 10, sideSetbackFt: 10, rearSetbackFt: 10, streetWidthFt: 50, frontYardFt: 20, openSpacePct: 8 },
    demoParcel: { widthFt: 900, depthFt: 700 },
  },
  {
    id: 'missing-middle',
    name: 'Duplexes & fourplexes',
    group: 'Residential',
    summary: '“Missing middle” plexes on small lots along streets — a fit for new US and Canadian infill rules.',
    typologies: [
      { ...base, id: 'duplex', name: 'Duplex', rentMonthly: 2300, hardCostPerSf: 160, widthFt: 40, depthFt: 44, stories: 2, beds: 3, unitsPerBuilding: 2, garageSpaces: 1, lotWidthFt: 55, lotDepthFt: 105, minNeighborSetbackFt: 10, mixRatio: 0.5 },
      { ...base, id: 'fourplex', name: 'Fourplex', rentMonthly: 1850, hardCostPerSf: 165, widthFt: 50, depthFt: 56, stories: 2, beds: 2, unitsPerBuilding: 4, garageSpaces: 1, lotWidthFt: 65, lotDepthFt: 115, minNeighborSetbackFt: 10, mixRatio: 0.5 },
    ],
    params: { zoningDistrict: 'R-2 Multiplex', siteLayout: 'lots', maxStories: 3, maxLotCoveragePct: 50, maxFar: 1, parkingStallsPerUnit: 1, frontSetbackFt: 10, sideSetbackFt: 10, rearSetbackFt: 10, streetWidthFt: 50, frontYardFt: 15, openSpacePct: 5 },
    demoParcel: { widthFt: 700, depthFt: 520 },
  },
  {
    id: 'townhomes',
    name: 'Townhomes',
    group: 'Residential',
    summary: '2- and 3-storey for-sale or rental townhomes with a shared surface lot.',
    typologies: [
      { ...base, id: 'th-2br', name: '2BR Townhome', rentMonthly: 2700, widthFt: 24, depthFt: 45, stories: 2, beds: 2, minNeighborSetbackFt: 6, mixRatio: 0.6 },
      { ...base, id: 'th-3br', name: '3BR Townhome', rentMonthly: 3400, widthFt: 28, depthFt: 48, stories: 3, beds: 3, minNeighborSetbackFt: 6, mixRatio: 0.4 },
    ],
    params: { zoningDistrict: 'RM Townhouse', maxStories: 3, parkingStallsPerUnit: 1.5 },
    demoParcel: { widthFt: 600, depthFt: 450 },
  },
  {
    id: 'btr',
    name: 'Build-to-rent cottages',
    group: 'Residential',
    summary: 'Detached single-storey rental cottages around shared parking — horizontal apartments.',
    typologies: [
      { ...base, id: 'btr-1br', name: 'Cottage · 1BR', rentMonthly: 1650, hardCostPerSf: 165, widthFt: 26, depthFt: 34, stories: 1, beds: 1, minNeighborSetbackFt: 10, mixRatio: 0.45 },
      { ...base, id: 'btr-2br', name: 'Cottage · 2BR', rentMonthly: 2050, hardCostPerSf: 160, widthFt: 30, depthFt: 40, stories: 1, beds: 2, minNeighborSetbackFt: 10, mixRatio: 0.55 },
    ],
    params: { zoningDistrict: 'RM Residential', maxStories: 1, maxLotCoveragePct: 40, maxFar: 0.5, parkingStallsPerUnit: 1.5 },
    demoParcel: { widthFt: 600, depthFt: 450 },
  },
  {
    id: 'garden',
    name: 'Garden apartments',
    group: 'Residential',
    summary: '3-storey breezeway buildings of 12 units, spaced around surface parking.',
    typologies: [
      { ...base, id: 'garden-1br', name: 'Garden · 1BR', rentMonthly: 1450, widthFt: 120, depthFt: 40, stories: 3, beds: 1, unitsPerBuilding: 12, minNeighborSetbackFt: 30, mixRatio: 0.5 },
      { ...base, id: 'garden-2br', name: 'Garden · 2BR', rentMonthly: 1850, widthFt: 140, depthFt: 42, stories: 3, beds: 2, unitsPerBuilding: 12, minNeighborSetbackFt: 30, mixRatio: 0.5 },
    ],
    params: { zoningDistrict: 'R-3 Multifamily', maxStories: 3, maxLotCoveragePct: 35, maxFar: 1, parkingStallsPerUnit: 1.75, sideSetbackFt: 15 },
    demoParcel: { widthFt: 600, depthFt: 450 },
  },
  {
    id: 'multifamily',
    name: 'Walk-up multifamily',
    group: 'Residential',
    summary: '4-storey walk-up or elevator buildings with studios to 2BRs.',
    typologies: [
      { ...base, id: 'mf-1br', name: 'Walk-up · Studio/1BR', rentMonthly: 1550, widthFt: 160, depthFt: 60, stories: 4, beds: 1, unitsPerBuilding: 32, minNeighborSetbackFt: 25, mixRatio: 0.55 },
      { ...base, id: 'mf-2br', name: 'Walk-up · 2BR', rentMonthly: 2150, widthFt: 160, depthFt: 60, stories: 4, beds: 2, unitsPerBuilding: 24, minNeighborSetbackFt: 25, mixRatio: 0.45 },
    ],
    params: { zoningDistrict: 'R-4 Multifamily', maxStories: 4, maxLotCoveragePct: 40, maxFar: 1.6, parkingStallsPerUnit: 1.25, frontSetbackFt: 20 },
    demoParcel: { widthFt: 600, depthFt: 450 },
  },
  {
    id: 'senior',
    name: 'Senior apartments (55+)',
    group: 'Residential',
    summary: 'Elevator-served 4-storey independent living with lower parking needs.',
    typologies: [
      { ...base, id: 'senior-1br', name: 'Senior · 1BR', rentMonthly: 2100, hardCostPerSf: 210, widthFt: 220, depthFt: 64, stories: 4, beds: 1, unitsPerBuilding: 60, minNeighborSetbackFt: 40, mixRatio: 0.6 },
      { ...base, id: 'senior-2br', name: 'Senior · 2BR', rentMonthly: 2700, hardCostPerSf: 210, widthFt: 220, depthFt: 64, stories: 4, beds: 2, unitsPerBuilding: 44, minNeighborSetbackFt: 40, mixRatio: 0.4 },
    ],
    params: { zoningDistrict: 'R-4 Multifamily', maxStories: 4, maxLotCoveragePct: 40, maxFar: 1.5, parkingStallsPerUnit: 0.75, frontSetbackFt: 25 },
    demoParcel: { widthFt: 600, depthFt: 450 },
  },
  {
    id: 'manufactured',
    name: 'Manufactured home community',
    group: 'Residential',
    summary: 'Pads for single- and double-section homes on private streets. Residents own the homes; income is pad rent and cost is pads and infrastructure.',
    typologies: [
      { ...base, id: 'mh-single', name: 'Single-section pad', rentMonthly: 750, opexPerHomeYear: 3000, hardCostPerSf: 25, widthFt: 16, depthFt: 72, stories: 1, beds: 2, garageSpaces: 2, lotWidthFt: 40, lotDepthFt: 100, minNeighborSetbackFt: 10, mixRatio: 0.4 },
      { ...base, id: 'mh-double', name: 'Double-section pad', rentMonthly: 900, opexPerHomeYear: 3000, hardCostPerSf: 25, widthFt: 28, depthFt: 60, stories: 1, beds: 3, garageSpaces: 2, lotWidthFt: 50, lotDepthFt: 100, minNeighborSetbackFt: 10, mixRatio: 0.6 },
    ],
    params: { zoningDistrict: 'MH Manufactured home', siteLayout: 'lots', maxStories: 1, maxLotCoveragePct: 40, maxFar: 0.4, parkingStallsPerUnit: 2, frontSetbackFt: 15, sideSetbackFt: 15, rearSetbackFt: 15, streetWidthFt: 36, frontYardFt: 15, openSpacePct: 6 },
    demoParcel: { widthFt: 900, depthFt: 700 },
  },

  // ------------------------------------------------------------------ Mixed-use & high-rise
  {
    id: 'midrise',
    name: 'Mid-rise mixed-use (5-over-1)',
    group: 'Mixed-use',
    summary: 'Five floors of apartments over ground-floor retail, parked in a structured garage.',
    typologies: [
      { ...base, id: 'podium-1br', name: '5-over-1 · Studio/1BR', rentMonthly: 1900, rentPerSfYear: 32, hardCostPerSf: 260, widthFt: 220, depthFt: 110, stories: 6, retailFloors: 1, beds: 1, unitsPerBuilding: 130, minNeighborSetbackFt: 40, mixRatio: 0.6 },
      { ...base, id: 'podium-2br', name: '5-over-1 · 2BR', rentMonthly: 2650, rentPerSfYear: 32, hardCostPerSf: 260, widthFt: 220, depthFt: 110, stories: 6, retailFloors: 1, beds: 2, unitsPerBuilding: 95, minNeighborSetbackFt: 40, mixRatio: 0.4 },
    ],
    params: { zoningDistrict: 'MU-5 Mixed-use', maxStories: 7, maxLotCoveragePct: 70, maxFar: 4, parkingStallsPerUnit: 1, parkingRatios: { retail: 3 }, parkingMode: 'garage', garageLevels: 5, frontSetbackFt: 10, sideSetbackFt: 10, rearSetbackFt: 10 },
    demoParcel: { widthFt: 600, depthFt: 450 },
  },
  {
    id: 'highrise',
    name: 'High-rise residential tower',
    group: 'Mixed-use',
    summary: '30-storey residential towers with a retail and lobby ground floor and below-grade parking.',
    typologies: [
      { ...base, id: 'tower-1br', name: 'Tower · Studio/1BR', rentMonthly: 2600, rentPerSfYear: 40, hardCostPerSf: 400, widthFt: 120, depthFt: 110, stories: 30, retailFloors: 1, beds: 1, unitsPerBuilding: 360, minNeighborSetbackFt: 80, mixRatio: 0.55 },
      { ...base, id: 'tower-2br', name: 'Tower · 2BR', rentMonthly: 3600, rentPerSfYear: 40, hardCostPerSf: 400, widthFt: 120, depthFt: 110, stories: 30, retailFloors: 1, beds: 2, unitsPerBuilding: 260, minNeighborSetbackFt: 80, mixRatio: 0.45 },
    ],
    params: { zoningDistrict: 'D-1 Downtown', maxStories: 40, maxLotCoveragePct: 70, maxFar: 12, parkingStallsPerUnit: 0.6, parkingRatios: { retail: 2 }, parkingMode: 'underground', undergroundLevels: 4, frontSetbackFt: 10, sideSetbackFt: 10, rearSetbackFt: 10 },
    demoParcel: { widthFt: 420, depthFt: 320 },
  },

  // ------------------------------------------------------------------ Commercial
  {
    id: 'office',
    name: 'Suburban office',
    group: 'Commercial',
    summary: '4-storey Class A office buildings with surface parking at 3 per 1,000 sf.',
    typologies: [
      { ...base, id: 'office-a', name: 'Office · 4 storey', use: 'office', rentPerSfYear: 30, hardCostPerSf: 250, widthFt: 200, depthFt: 120, stories: 4, minNeighborSetbackFt: 60, mixRatio: 1 },
    ],
    params: { zoningDistrict: 'O-1 Office', maxStories: 6, maxLotCoveragePct: 35, maxFar: 1, parkingStallsPerUnit: 0, parkingRatios: { office: 3 } },
    demoParcel: { widthFt: 700, depthFt: 520 },
  },
  {
    id: 'office-tower',
    name: 'Office tower',
    group: 'Commercial',
    summary: 'A 20-storey urban office tower with a structured parking garage.',
    typologies: [
      { ...base, id: 'office-tower', name: 'Office tower · 20 storey', use: 'office', rentPerSfYear: 45, efficiencyPct: 85, hardCostPerSf: 380, widthFt: 140, depthFt: 140, stories: 20, minNeighborSetbackFt: 80, mixRatio: 1 },
    ],
    params: { zoningDistrict: 'CBD Central business', maxStories: 40, maxLotCoveragePct: 70, maxFar: 10, parkingStallsPerUnit: 0, parkingRatios: { office: 2 }, parkingMode: 'garage', garageLevels: 8, frontSetbackFt: 10, sideSetbackFt: 10, rearSetbackFt: 10 },
    demoParcel: { widthFt: 420, depthFt: 360 },
  },
  {
    id: 'medical',
    name: 'Medical office',
    group: 'Commercial',
    summary: '3-storey medical office buildings; higher parking demand at 4.5 per 1,000 sf.',
    typologies: [
      { ...base, id: 'mob', name: 'Medical office · 3 storey', use: 'medical', rentPerSfYear: 34, hardCostPerSf: 330, widthFt: 150, depthFt: 120, stories: 3, minNeighborSetbackFt: 50, mixRatio: 1 },
    ],
    params: { zoningDistrict: 'O-M Medical office', maxStories: 4, maxLotCoveragePct: 35, maxFar: 0.8, parkingStallsPerUnit: 0, parkingRatios: { medical: 4.5 } },
    demoParcel: { widthFt: 600, depthFt: 450 },
  },
  {
    id: 'retail',
    name: 'Retail center',
    group: 'Commercial',
    summary: 'Grocery-anchored neighbourhood center: anchor, inline shops and restaurant pads at 4 per 1,000 sf.',
    typologies: [
      { ...base, id: 'retail-anchor', name: 'Grocery anchor', use: 'retail', rentPerSfYear: 16, hardCostPerSf: 170, storyHeightFt: 24, widthFt: 250, depthFt: 200, stories: 1, minNeighborSetbackFt: 30, mixRatio: 0.2 },
      { ...base, id: 'retail-inline', name: 'Inline shops', use: 'retail', rentPerSfYear: 28, hardCostPerSf: 190, widthFt: 240, depthFt: 70, stories: 1, minNeighborSetbackFt: 30, mixRatio: 0.4 },
      { ...base, id: 'retail-pad', name: 'Restaurant pad', use: 'retail', rentPerSfYear: 45, hardCostPerSf: 300, widthFt: 80, depthFt: 60, stories: 1, minNeighborSetbackFt: 40, mixRatio: 0.4 },
    ],
    params: { zoningDistrict: 'C-2 Commercial', maxStories: 2, maxLotCoveragePct: 30, maxFar: 0.4, parkingStallsPerUnit: 0, parkingRatios: { retail: 4 } },
    demoParcel: { widthFt: 800, depthFt: 600 },
  },
  {
    id: 'hotel',
    name: 'Select-service hotel',
    group: 'Commercial',
    summary: '5-storey, 120-key select-service hotel with surface parking at 1 stall per room.',
    typologies: [
      { ...base, id: 'hotel-select', name: 'Hotel · 120 keys', use: 'hotel', rentMonthly: 3300, opexPct: 68, hardCostPerSf: 230, widthFt: 260, depthFt: 70, stories: 5, unitsPerBuilding: 120, minNeighborSetbackFt: 60, mixRatio: 1 },
    ],
    params: { zoningDistrict: 'C-3 Commercial', maxStories: 6, maxLotCoveragePct: 40, maxFar: 1.5, parkingStallsPerUnit: 0, parkingRatios: { hotel: 1 } },
    demoParcel: { widthFt: 500, depthFt: 400 },
  },

  // ------------------------------------------------------------------ Industrial & special
  {
    id: 'industrial',
    name: 'Industrial / warehouse',
    group: 'Industrial & special',
    summary: 'Distribution warehouses with 36′ clear height and truck courts, plus small-bay flex.',
    typologies: [
      { ...base, id: 'warehouse', name: 'Distribution warehouse', use: 'industrial', rentPerSfYear: 9, hardCostPerSf: 95, widthFt: 400, depthFt: 250, stories: 1, minNeighborSetbackFt: 130, mixRatio: 0.6 },
      { ...base, id: 'flex-bay', name: 'Small-bay flex', use: 'industrial', rentPerSfYear: 14, hardCostPerSf: 120, storyHeightFt: 26, widthFt: 240, depthFt: 120, stories: 1, minNeighborSetbackFt: 60, mixRatio: 0.4 },
    ],
    params: { zoningDistrict: 'I-1 Light industrial', maxStories: 2, maxLotCoveragePct: 50, maxFar: 0.6, parkingStallsPerUnit: 0, parkingRatios: { industrial: 0.5 }, frontSetbackFt: 30, sideSetbackFt: 20, rearSetbackFt: 30 },
    demoParcel: { widthFt: 1000, depthFt: 800 },
  },
  {
    id: 'storage',
    name: 'Self-storage',
    group: 'Industrial & special',
    summary: '3-storey climate-controlled self-storage; very low parking needs.',
    typologies: [
      { ...base, id: 'storage-3', name: 'Self-storage · 3 storey', use: 'storage', rentPerSfYear: 16, hardCostPerSf: 85, widthFt: 250, depthFt: 100, stories: 3, minNeighborSetbackFt: 30, mixRatio: 1 },
    ],
    params: { zoningDistrict: 'I-1 Light industrial', maxStories: 4, maxLotCoveragePct: 50, maxFar: 1.2, parkingStallsPerUnit: 0, parkingRatios: { storage: 0.15 } },
    demoParcel: { widthFt: 500, depthFt: 400 },
  },
  {
    id: 'datacenter',
    name: 'Data center',
    group: 'Industrial & special',
    summary: 'Two-storey hyperscale data halls. Rent per sf is a rough stand-in for per-kW pricing.',
    typologies: [
      { ...base, id: 'dc-hall', name: 'Data hall · 2 storey', use: 'datacenter', rentPerSfYear: 180, hardCostPerSf: 1000, widthFt: 400, depthFt: 200, stories: 2, minNeighborSetbackFt: 80, mixRatio: 1 },
    ],
    params: { zoningDistrict: 'I-2 Industrial', maxStories: 3, maxLotCoveragePct: 50, maxFar: 1, parkingStallsPerUnit: 0, parkingRatios: { datacenter: 0.3 }, frontSetbackFt: 50, sideSetbackFt: 50, rearSetbackFt: 50 },
    demoParcel: { widthFt: 1000, depthFt: 800 },
  },
];

export const TEMPLATE_GROUPS: TemplateGroup[] = ['Residential', 'Mixed-use', 'Commercial', 'Industrial & special'];

export function findTemplate(id: string | null | undefined): PlanTemplate | undefined {
  return PLAN_TEMPLATES.find((t) => t.id === id);
}

export function templateParams(t: PlanTemplate): SiteParams {
  return { ...DEFAULT_SITE_PARAMS, ...t.params, parkingRatios: { ...t.params.parkingRatios } };
}
