// NOTE: this file is shared verbatim with backend/src/common/types.ts — keep them identical.

export type GeoPoint = { lat: number; lng: number };

export type GeoPolygon = {
  type: 'Polygon';
  coordinates: number[][][]; // [lng, lat] rings
};

export type UnitTypology = {
  id: string;
  name: string;
  widthFt: number;
  depthFt: number;
  stories: number;
  /** Bedrooms per unit (for bed counts in the yield panel) */
  beds?: number;
  /** Dwelling units in one building of this type (1 for a townhome, e.g. 12 for a 3-storey walk-up). Default 1. */
  unitsPerBuilding?: number;
  /** Market rent per home per month; falls back to the plan's default rent. */
  rentMonthly?: number;
  minNeighborSetbackFt: number;
  canMirror: boolean;
  canRotate: boolean;
  mixRatio: number; // 0-1 share of target mix
};

export type SiteParams = {
  zoningDistrict: string;
  frontSetbackFt: number;
  sideSetbackFt: number;
  rearSetbackFt: number;
  maxStories: number;
  maxLotCoveragePct: number;
  maxFar: number;
  parkingStallsPerUnit: number;
  adaStallPct: number;
  compactStallPct: number;
  /** How accessible stalls are counted: the 2010 ADA Standards table (208.2) or a flat percentage. */
  adaMode?: AdaMode;
  /** Share of required stalls built EV-ready (charger or conduit), in percent. */
  evReadyPct?: number;
  parkingStallWidthFt?: number;
  parkingStallDepthFt?: number;
  driveAisleWidthFt?: number;
};

export type AdaMode = 'table' | 'percent';

export type PlanElementCategory =
  | 'building'
  | 'parking'
  | 'amenity'
  | 'landscaping'
  | 'flex'
  | 'circulation'
  | 'custom';

export type PlanElementType =
  | 'unit'
  | 'parking_stall'
  | 'ada_stall'
  | 'ev_stall'
  | 'drive_aisle'
  | 'guest_parking'
  | 'garden'
  | 'playground'
  | 'trash_enclosure'
  | 'mail_kiosk'
  | 'bike_parking'
  | 'retention_pond'
  | 'fencing'
  | 'gate'
  | 'flex_plot'
  | 'custom';

export type FlexUse =
  | 'landscaping'
  | 'retention'
  | 'guest_parking'
  | 'dumpster'
  | 'custom_unit'
  | 'manual_review';

export type PlanElement = {
  id: string;
  type: PlanElementType;
  category: PlanElementCategory;
  label: string;
  /** Local feet coords relative to site centroid (x east, y north); lower-left corner before rotation */
  xFt: number;
  yFt: number;
  widthFt: number;
  depthFt: number;
  /** Clockwise rotation (plan view) about the element's centre */
  rotationDeg: number;
  typologyId?: string;
  flexUse?: FlexUse;
  locked?: boolean;
  visible?: boolean;
};

export type ProjectMetrics = {
  siteAreaSqFt: number;
  buildableAreaSqFt: number;
  unitCount: number;
  unitMix: Record<string, number>;
  gfaSqFt: number;
  parkingStalls: number;
  adaStalls: number;
  parkingRatio: number;
  lotCoveragePct: number;
  far: number;
  setbackViolations: string[];
  flexPlotCount: number;
  /** Added in v0.2 — may be missing on older saved projects */
  bedCount?: number;
  requiredStalls?: number;
  densityUnitsPerAcre?: number;
  evStalls?: number;
};

/** Cost and income assumptions for the live pro forma. Money in the plan's currency (USD by default). */
export type FinanceInputs = {
  landCost: number;
  /** Hard cost per gross square foot of building */
  hardCostPerSf: number;
  parkingCostPerStall: number;
  /** Site work (grading, utilities, paving, landscaping) per square foot of land */
  siteworkPerSf: number;
  softCostPct: number; // of hard + parking + site work
  contingencyPct: number; // of hard + parking + site work
  financingPct: number; // of all costs before financing
  defaultRentMonthly: number;
  otherIncomeMonthly: number; // per home
  vacancyPct: number;
  opexPerUnitYear: number;
  capRatePct: number;
};

export type FinanceResult = {
  hard: number;
  parking: number;
  sitework: number;
  soft: number;
  contingency: number;
  financing: number;
  land: number;
  totalCost: number;
  costPerUnit: number;
  grossRent: number; // per year
  egi: number;
  opex: number;
  noi: number;
  yieldOnCost: number; // fraction
  value: number;
  profit: number;
  margin: number; // fraction of cost
  spreadBps: number;
};

export type DealStatus = 'active' | 'paused' | 'won' | 'lost' | 'completed';

/** A saved design option the user can compare and restore. */
export type PlanScheme = {
  id: string;
  name: string;
  createdAt: string;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
  metrics: ProjectMetrics;
  finance?: FinanceInputs;
};

export type ProjectComment = {
  id: string;
  userId: string;
  userName: string;
  body: string;
  createdAt: string;
  elementId?: string;
};

export type ProjectDocument = {
  id: string;
  orgId: string;
  userId: string;
  name: string;
  address?: string;
  boundary: GeoPolygon;
  centroid: GeoPoint;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
  metrics: ProjectMetrics;
  /** Live re-planning on: the layout follows the inputs. Off once the user edits the layout by hand. */
  autoPlan?: boolean;
  finance?: FinanceInputs;
  schemes?: PlanScheme[];
  status?: DealStatus;
  createdAt: string;
  updatedAt: string;
  comments?: ProjectComment[];
};

export type ZoningPreset = {
  id: string;
  jurisdiction: string;
  district: string;
  frontSetbackFt: number;
  sideSetbackFt: number;
  rearSetbackFt: number;
  maxStories: number;
  maxLotCoveragePct: number;
  maxFar: number;
  parkingStallsPerUnit: number;
  notes: string[];
};

export type LayoutProposal = {
  buildingZones: Array<{
    xFt: number;
    yFt: number;
    widthFt: number;
    depthFt: number;
    rotationDeg: number;
    preferredTypologyIds: string[];
  }>;
  parkingZones: Array<{
    xFt: number;
    yFt: number;
    widthFt: number;
    depthFt: number;
    rotationDeg: number;
  }>;
  flexSuggestions: Array<{
    xFt: number;
    yFt: number;
    widthFt: number;
    depthFt: number;
    suggestedUse: FlexUse;
    reason: string;
  }>;
  notes: string[];
};

export const DEFAULT_SITE_PARAMS: SiteParams = {
  zoningDistrict: 'R-3 Multifamily',
  frontSetbackFt: 25,
  sideSetbackFt: 10,
  rearSetbackFt: 20,
  maxStories: 3,
  maxLotCoveragePct: 45,
  maxFar: 1.2,
  parkingStallsPerUnit: 1.5,
  adaStallPct: 4,
  compactStallPct: 0,
  adaMode: 'table',
  evReadyPct: 10,
  parkingStallWidthFt: 9,
  parkingStallDepthFt: 18,
  driveAisleWidthFt: 24,
};

export const DEFAULT_FINANCE: FinanceInputs = {
  landCost: 2_000_000,
  hardCostPerSf: 150,
  parkingCostPerStall: 5_000,
  siteworkPerSf: 6,
  softCostPct: 15,
  contingencyPct: 5,
  financingPct: 4,
  defaultRentMonthly: 1_900,
  otherIncomeMonthly: 50,
  vacancyPct: 5,
  opexPerUnitYear: 6_000,
  capRatePct: 5.5,
};

export const DEAL_STATUSES: DealStatus[] = ['active', 'paused', 'won', 'lost', 'completed'];

export const DEFAULT_TYPOLOGIES: UnitTypology[] = [
  {
    id: 'th-2br',
    name: '2BR Townhome',
    rentMonthly: 2_700,
    widthFt: 24,
    depthFt: 45,
    stories: 2,
    beds: 2,
    minNeighborSetbackFt: 6,
    canMirror: true,
    canRotate: true,
    mixRatio: 0.6,
  },
  {
    id: 'flat-1br',
    name: '1BR Flat',
    rentMonthly: 1_500,
    widthFt: 20,
    depthFt: 36,
    stories: 1,
    beds: 1,
    minNeighborSetbackFt: 6,
    canMirror: true,
    canRotate: true,
    mixRatio: 0.4,
  },
];

export const PALETTE_DEFAULTS: Array<{
  type: PlanElementType;
  category: PlanElementCategory;
  label: string;
  widthFt: number;
  depthFt: number;
}> = [
  { type: 'guest_parking', category: 'parking', label: 'Guest Parking Bay', widthFt: 18, depthFt: 36 },
  { type: 'garden', category: 'landscaping', label: 'Garden / Courtyard', widthFt: 30, depthFt: 30 },
  { type: 'playground', category: 'amenity', label: 'Playground', widthFt: 40, depthFt: 40 },
  { type: 'trash_enclosure', category: 'amenity', label: 'Trash Enclosure', widthFt: 12, depthFt: 20 },
  { type: 'mail_kiosk', category: 'amenity', label: 'Mail Kiosk', widthFt: 8, depthFt: 4 },
  { type: 'bike_parking', category: 'amenity', label: 'Bike Parking', widthFt: 10, depthFt: 6 },
  { type: 'retention_pond', category: 'landscaping', label: 'Retention Pond', widthFt: 40, depthFt: 30 },
  { type: 'fencing', category: 'custom', label: 'Fence Segment', widthFt: 40, depthFt: 1 },
  { type: 'gate', category: 'custom', label: 'Gate', widthFt: 12, depthFt: 2 },
  { type: 'custom', category: 'custom', label: 'Custom Block', widthFt: 20, depthFt: 20 },
];
