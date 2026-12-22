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
  parkingStallWidthFt?: number;
  parkingStallDepthFt?: number;
  driveAisleWidthFt?: number;
};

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
  parkingStallWidthFt: 9,
  parkingStallDepthFt: 18,
  driveAisleWidthFt: 24,
};

export const DEFAULT_TYPOLOGIES: UnitTypology[] = [
  {
    id: 'th-2br',
    name: '2BR Townhome',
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
