// NOTE: this file is shared verbatim with backend/src/common/types.ts — keep them identical.

export type GeoPoint = { lat: number; lng: number };

export type GeoPolygon = {
  type: 'Polygon';
  coordinates: number[][][]; // [lng, lat] rings
};

/** What a building is used for. Drives parking demand, income model, floor height and cost defaults. */
export type BuildingUse =
  | 'residential'
  | 'hotel'
  | 'office'
  | 'medical'
  | 'retail'
  | 'industrial'
  | 'storage'
  | 'datacenter';

/** How the site is laid out: rows of buildings around parking, or lots along internal streets. */
export type SiteLayout = 'rows' | 'lots';

/** Where shared parking goes: a surface lot, a parking garage on site, or below grade under the site. */
export type ParkingMode = 'surface' | 'garage' | 'underground';

export type UnitTypology = {
  id: string;
  name: string;
  /** Default 'residential'. */
  use?: BuildingUse;
  widthFt: number;
  depthFt: number;
  stories: number;
  /** Bedrooms per unit (for bed counts in the yield panel) */
  beds?: number;
  /**
   * Residential: dwelling units in one building (1 for a townhome, e.g. 12 for a 3-storey walk-up).
   * Hotel: guest rooms (keys) in one building. Ignored for other uses. Default 1.
   */
  unitsPerBuilding?: number;
  /**
   * Residential: market rent per home per month (falls back to the plan's default rent).
   * Hotel: room revenue per key per month (ADR × occupancy × 30.4).
   */
  rentMonthly?: number;
  /** Commercial uses: net rent per leasable sf per year. Residential: rent for its ground-floor retail. */
  rentPerSfYear?: number;
  /** Leasable ÷ gross floor area, in percent (commercial uses). */
  efficiencyPct?: number;
  /** Operating costs as % of income (commercial and hotel). */
  opexPct?: number;
  /** Residential: operating costs per home per year; falls back to the plan's opex per home. */
  opexPerHomeYear?: number;
  /** Construction cost per gross sf; falls back to the plan's hard cost. */
  hardCostPerSf?: number;
  /** Floor-to-floor height in feet (default from the use: 10.5 ft homes, 13.5 ft office, 40 ft warehouse …). */
  storyHeightFt?: number;
  /** Residential mixed-use: ground floors of retail inside the stories (e.g. 1 for a 5-over-1). */
  retailFloors?: number;
  /** Private parking per home (garage or driveway), counted toward the requirement. */
  garageSpaces?: number;
  /** Lots-and-streets layout: lot size for one building of this type. */
  lotWidthFt?: number;
  lotDepthFt?: number;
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
  /** Stalls per 1,000 sf of floor area by non-residential use (hotel: per room). Missing uses use DEFAULT_PARKING_RATIOS. */
  parkingRatios?: Partial<Record<BuildingUse, number>>;
  /** Shared parking: surface lot (default), parking garage or underground. */
  parkingMode?: ParkingMode;
  /** Maximum levels of a parking garage (default 4) or below-grade parking (default 2). */
  garageLevels?: number;
  undergroundLevels?: number;
  /** 'rows' (default) or 'lots' — lots along internal streets for houses, duplexes and manufactured homes. */
  siteLayout?: SiteLayout;
  /** Lots layout: street right-of-way width, house setback from the street, and share of land kept as a park. */
  streetWidthFt?: number;
  frontYardFt?: number;
  openSpacePct?: number;
};

export type AdaMode = 'table' | 'percent';

export type PlanElementCategory =
  | 'building'
  | 'parking'
  | 'amenity'
  | 'landscaping'
  | 'flex'
  | 'circulation'
  | 'lot'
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
  | 'parking_garage'
  | 'street'
  | 'lot'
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
  /** Parking garages: levels, stalls provided, and how many of those are accessible / EV-ready. */
  levels?: number;
  capacity?: number;
  adaCount?: number;
  evCount?: number;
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
  /** Added in v0.3 — floor area and building count per typology, and non-residential totals. */
  gfaMix?: Record<string, number>;
  buildingMix?: Record<string, number>;
  /** Non-residential gross floor area by use (includes ground-floor retail in mixed-use buildings). */
  sqftByUse?: Partial<Record<BuildingUse, number>>;
  commercialSqFt?: number;
  hotelKeys?: number;
  lotCount?: number;
  avgLotSqFt?: number;
  /** Stalls in parking garages, below grade, and private garage or driveway spaces. */
  garageStalls?: number;
  undergroundStalls?: number;
  privateStalls?: number;
  undergroundLevelsUsed?: number;
};

/** Cost and income assumptions for the live pro forma. Money in the plan's currency (USD by default). */
export type FinanceInputs = {
  landCost: number;
  /** Hard cost per gross square foot of building */
  hardCostPerSf: number;
  parkingCostPerStall: number;
  /** Cost per stall in a parking garage and below grade (optional; defaults in DEFAULT_FINANCE). */
  garageCostPerStall?: number;
  undergroundCostPerStall?: number;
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
  /** Total cost per gross sf of building. */
  costPerSf?: number;
  /** Income split: homes, commercial space, hotel rooms (per year, before vacancy). */
  residentialIncome?: number;
  commercialIncome?: number;
  hotelIncome?: number;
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
  parkingMode: 'surface',
  garageLevels: 4,
  undergroundLevels: 2,
  siteLayout: 'rows',
  streetWidthFt: 50,
  frontYardFt: 20,
  openSpacePct: 8,
};

export const DEFAULT_FINANCE: FinanceInputs = {
  landCost: 2_000_000,
  hardCostPerSf: 150,
  parkingCostPerStall: 5_000,
  siteworkPerSf: 6,
  softCostPct: 15,
  contingencyPct: 5,
  financingPct: 4,
  garageCostPerStall: 30_000,
  undergroundCostPerStall: 55_000,
  defaultRentMonthly: 1_900,
  otherIncomeMonthly: 50,
  vacancyPct: 5,
  opexPerUnitYear: 6_000,
  capRatePct: 5.5,
};

/** Typical suburban US parking requirements (stalls per 1,000 sf; hotel per room). Always check local code. */
export const DEFAULT_PARKING_RATIOS: Record<BuildingUse, number> = {
  residential: 0, // residential uses stalls per home (SiteParams.parkingStallsPerUnit)
  hotel: 1,
  office: 3,
  medical: 4.5,
  retail: 4,
  industrial: 0.5,
  storage: 0.15,
  datacenter: 0.3,
};

/** Defaults per use, applied when a building type doesn't set its own. */
export const USE_DEFAULTS: Record<
  BuildingUse,
  { label: string; storyHeightFt: number; efficiencyPct: number; opexPct: number; rentPerSfYear: number; hardCostPerSf: number }
> = {
  residential: { label: 'Residential', storyHeightFt: 10.5, efficiencyPct: 85, opexPct: 0, rentPerSfYear: 30, hardCostPerSf: 150 },
  hotel: { label: 'Hotel', storyHeightFt: 10.5, efficiencyPct: 100, opexPct: 68, rentPerSfYear: 0, hardCostPerSf: 230 },
  office: { label: 'Office', storyHeightFt: 13.5, efficiencyPct: 87, opexPct: 12, rentPerSfYear: 30, hardCostPerSf: 250 },
  medical: { label: 'Medical office', storyHeightFt: 14, efficiencyPct: 88, opexPct: 10, rentPerSfYear: 34, hardCostPerSf: 330 },
  retail: { label: 'Retail', storyHeightFt: 18, efficiencyPct: 98, opexPct: 8, rentPerSfYear: 26, hardCostPerSf: 190 },
  industrial: { label: 'Industrial', storyHeightFt: 40, efficiencyPct: 98, opexPct: 5, rentPerSfYear: 9, hardCostPerSf: 95 },
  storage: { label: 'Self-storage', storyHeightFt: 10, efficiencyPct: 75, opexPct: 35, rentPerSfYear: 16, hardCostPerSf: 85 },
  datacenter: { label: 'Data center', storyHeightFt: 22, efficiencyPct: 70, opexPct: 20, rentPerSfYear: 180, hardCostPerSf: 1000 },
};

export const BUILDING_USES = Object.keys(USE_DEFAULTS) as BuildingUse[];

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
