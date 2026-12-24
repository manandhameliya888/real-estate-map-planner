// NOTE: this file is shared verbatim with backend/src/common/geo.ts — keep them identical.
import type {
  BuildingUse,
  FinanceResult,
  FinanceInputs,
  GeoPoint,
  GeoPolygon,
  PlanElement,
  ProjectMetrics,
  SiteParams,
  UnitTypology,
} from './types';
import { DEFAULT_PARKING_RATIOS, USE_DEFAULTS } from './types';

export type LocalPt = { xFt: number; yFt: number };

const FT_PER_DEG_LAT = 364000;
const FT_PER_DEG_LNG_AT_EQUATOR = 365217;
export const SQFT_PER_ACRE = 43560;

export function feetPerDegLng(lat: number): number {
  return FT_PER_DEG_LNG_AT_EQUATOR * Math.cos((lat * Math.PI) / 180);
}

export function polygonCentroid(boundary: GeoPolygon): GeoPoint {
  const ring = boundary.coordinates[0];
  let area = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const [x0, y0] = ring[i];
    const [x1, y1] = ring[i + 1];
    const a = x0 * y1 - x1 * y0;
    area += a;
    cx += (x0 + x1) * a;
    cy += (y0 + y1) * a;
  }
  area *= 0.5;
  if (Math.abs(area) < 1e-12) {
    const n = ring.length - 1;
    const sum = ring.slice(0, n).reduce(
      (acc, [lng, lat]) => ({ lat: acc.lat + lat, lng: acc.lng + lng }),
      { lat: 0, lng: 0 },
    );
    return { lat: sum.lat / n, lng: sum.lng / n };
  }
  return { lng: cx / (6 * area), lat: cy / (6 * area) };
}

export function lngLatToLocalFt(point: GeoPoint, origin: GeoPoint): LocalPt {
  return {
    xFt: (point.lng - origin.lng) * feetPerDegLng(origin.lat),
    yFt: (point.lat - origin.lat) * FT_PER_DEG_LAT,
  };
}

export function localFtToLngLat(xFt: number, yFt: number, origin: GeoPoint): GeoPoint {
  return {
    lng: origin.lng + xFt / feetPerDegLng(origin.lat),
    lat: origin.lat + yFt / FT_PER_DEG_LAT,
  };
}

/** Parcel ring in local feet (closing vertex dropped). */
export function polygonToLocalFt(boundary: GeoPolygon, origin: GeoPoint): LocalPt[] {
  return boundary.coordinates[0]
    .slice(0, -1)
    .map(([lng, lat]) => lngLatToLocalFt({ lat, lng }, origin));
}

/** Shoelace area in square feet for a local-ft polygon */
export function polygonAreaSqFt(pts: LocalPt[]): number {
  let area = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length;
    area += pts[i].xFt * pts[j].yFt - pts[j].xFt * pts[i].yFt;
  }
  return Math.abs(area) / 2;
}

/** Length of each side of the polygon, in feet (side i runs from vertex i to i+1). */
export function polygonEdgeLengthsFt(pts: LocalPt[]): number[] {
  return pts.map((p, i) => {
    const q = pts[(i + 1) % pts.length];
    return Math.hypot(q.xFt - p.xFt, q.yFt - p.yFt);
  });
}

export function boundingBox(pts: LocalPt[]) {
  const xs = pts.map((p) => p.xFt);
  const ys = pts.map((p) => p.yFt);
  return {
    minX: Math.min(...xs),
    maxX: Math.max(...xs),
    minY: Math.min(...ys),
    maxY: Math.max(...ys),
  };
}

export function insetBounds(
  box: { minX: number; maxX: number; minY: number; maxY: number },
  front: number,
  side: number,
  rear: number,
) {
  // Approximate: north = front, south = rear, east/west = side
  return {
    minX: box.minX + side,
    maxX: box.maxX - side,
    minY: box.minY + rear,
    maxY: box.maxY - front,
  };
}

export function rectsOverlap(
  a: { x: number; y: number; w: number; d: number },
  b: { x: number; y: number; w: number; d: number },
  gap = 0,
): boolean {
  return !(
    a.x + a.w + gap <= b.x ||
    b.x + b.w + gap <= a.x ||
    a.y + a.d + gap <= b.y ||
    b.y + b.d + gap <= a.y
  );
}

export function pointInPolygon(x: number, y: number, pts: LocalPt[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const xi = pts[i].xFt;
    const yi = pts[i].yFt;
    const xj = pts[j].xFt;
    const yj = pts[j].yFt;
    const intersect =
      yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** True when all four corners of the axis-aligned rect lie inside the polygon. */
export function rectInPolygon(
  r: { x: number; y: number; w: number; d: number },
  pts: LocalPt[],
): boolean {
  return (
    pointInPolygon(r.x, r.y, pts) &&
    pointInPolygon(r.x + r.w, r.y, pts) &&
    pointInPolygon(r.x, r.y + r.d, pts) &&
    pointInPolygon(r.x + r.w, r.y + r.d, pts)
  );
}

/**
 * The element's four corners in local feet, after rotating clockwise (plan view)
 * about its centre. Every view (2D, 3D, map, PDF) draws from this one helper.
 */
export function elementCorners(
  el: Pick<PlanElement, 'xFt' | 'yFt' | 'widthFt' | 'depthFt' | 'rotationDeg'>,
): LocalPt[] {
  const cx = el.xFt + el.widthFt / 2;
  const cy = el.yFt + el.depthFt / 2;
  const hw = el.widthFt / 2;
  const hd = el.depthFt / 2;
  const t = ((el.rotationDeg || 0) * Math.PI) / 180;
  const cos = Math.cos(t);
  const sin = Math.sin(t);
  return [
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
  ].map(([dx, dy]) => ({
    xFt: cx + dx * cos + dy * sin,
    yFt: cy - dx * sin + dy * cos,
  }));
}

/** Axis-aligned bounds of a (possibly rotated) element. */
export function elementBounds(el: PlanElement) {
  return boundingBox(elementCorners(el));
}

/**
 * Minimum accessible parking spaces for a parking facility, 2010 ADA Standards Table 208.2.
 * (Residential, medical and some other facilities have extra rules — see 208.2.1–208.2.3.)
 */
export function adaRequired(totalSpaces: number): number {
  const t = Math.max(0, Math.floor(totalSpaces));
  if (t === 0) return 0;
  if (t <= 25) return 1;
  if (t <= 50) return 2;
  if (t <= 75) return 3;
  if (t <= 100) return 4;
  if (t <= 150) return 5;
  if (t <= 200) return 6;
  if (t <= 300) return 7;
  if (t <= 400) return 8;
  if (t <= 500) return 9;
  if (t <= 1000) return Math.ceil(t * 0.02);
  return 20 + Math.ceil((t - 1000) / 100);
}

/** Accessible stalls a plan needs, by the plan's chosen method. */
export function adaStallsNeeded(requiredStalls: number, params: Pick<SiteParams, 'adaMode' | 'adaStallPct'>): number {
  if (requiredStalls <= 0) return 0;
  if ((params.adaMode ?? 'table') === 'table') return adaRequired(requiredStalls);
  return Math.max(1, Math.ceil((requiredStalls * params.adaStallPct) / 100));
}

// ------------------------------------------------------------------ building uses

/** Gross sf of a garage per stall (ramps, aisles, structure) and of below-grade parking. */
export const GARAGE_SF_PER_STALL = 330;
export const UNDERGROUND_SF_PER_STALL = 350;
/** Floor-to-floor height used for ground-floor retail in mixed-use buildings. */
export const RETAIL_FLOOR_FT = 16;

export function useOf(typo?: Pick<UnitTypology, 'use'>): BuildingUse {
  return typo?.use ?? 'residential';
}

export function storyHeightFt(typo?: Pick<UnitTypology, 'use' | 'storyHeightFt'>): number {
  return typo?.storyHeightFt ?? USE_DEFAULTS[useOf(typo)].storyHeightFt;
}

/** Height to the roof: ground-floor retail floors are taller than the floors above. */
export function buildingHeightFt(typo?: Pick<UnitTypology, 'use' | 'storyHeightFt' | 'stories' | 'retailFloors'>): number {
  const stories = typo?.stories ?? 1;
  const retail = Math.min(stories, useOf(typo) === 'residential' ? Math.max(0, typo?.retailFloors ?? 0) : 0);
  return retail * RETAIL_FLOOR_FT + (stories - retail) * storyHeightFt(typo);
}

/** Dwelling units in one building of a typology: at least 1 for residential, 0 for other uses. */
export function dwellingsPerBuilding(typo?: Pick<UnitTypology, 'unitsPerBuilding' | 'use'>): number {
  return useOf(typo) === 'residential' ? Math.max(1, Math.round(typo?.unitsPerBuilding ?? 1)) : 0;
}

/** Guest rooms (keys) in one hotel building; 0 for other uses. */
export function roomsPerBuilding(typo?: Pick<UnitTypology, 'unitsPerBuilding' | 'use'>): number {
  return useOf(typo) === 'hotel' ? Math.max(1, Math.round(typo?.unitsPerBuilding ?? 1)) : 0;
}

/** Share of a building's floor area that is ground-floor retail (mixed-use residential). */
export function retailShare(typo?: Pick<UnitTypology, 'use' | 'stories' | 'retailFloors'>): number {
  if (!typo || useOf(typo) !== 'residential' || !typo.retailFloors) return 0;
  return Math.min(1, Math.max(0, typo.retailFloors) / Math.max(1, typo.stories));
}

export function parkingRatioFor(use: BuildingUse, params: Pick<SiteParams, 'parkingRatios'>): number {
  return params.parkingRatios?.[use] ?? DEFAULT_PARKING_RATIOS[use];
}

/** Parking stalls one building needs, given its gross floor area. */
export function buildingParkingDemand(
  typo: UnitTypology | undefined,
  gfaSqFt: number,
  params: Pick<SiteParams, 'parkingStallsPerUnit' | 'parkingRatios'>,
): number {
  const use = useOf(typo);
  if (use === 'residential') {
    return (
      dwellingsPerBuilding(typo) * params.parkingStallsPerUnit +
      ((gfaSqFt * retailShare(typo)) / 1000) * parkingRatioFor('retail', params)
    );
  }
  if (use === 'hotel') return roomsPerBuilding(typo) * parkingRatioFor('hotel', params);
  return (gfaSqFt / 1000) * parkingRatioFor(use, params);
}

/** Private garage / driveway spaces in one building (residential only). */
export function privateStallsPerBuilding(typo?: UnitTypology): number {
  return useOf(typo) === 'residential' ? Math.max(0, typo?.garageSpaces ?? 0) * dwellingsPerBuilding(typo) : 0;
}

/**
 * Live development pro forma for a plan: costs from floor area (per building type), parking and land;
 * income from homes, commercial space and hotel rooms. Back-of-the-envelope — no lease-up, phasing or debt sizing.
 */
/** Hard cost per gross sf: the building type's own figure, else the plan default (homes) or the use default. */
export function hardCostFor(t: UnitTypology, f: Pick<FinanceInputs, 'hardCostPerSf'>): number {
  if (t.hardCostPerSf != null) return t.hardCostPerSf;
  const use = useOf(t);
  return use === 'residential' ? f.hardCostPerSf : USE_DEFAULTS[use].hardCostPerSf;
}

/** Stalls in a parking garage element: levels × footprint ÷ ~330 sf per stall. */
export function garageCapacity(g: Pick<PlanElement, 'widthFt' | 'depthFt' | 'levels'>): number {
  return Math.floor(((g.levels ?? 1) * g.widthFt * g.depthFt) / GARAGE_SF_PER_STALL);
}

export function computeFinance(
  metrics: Pick<ProjectMetrics, 'unitCount' | 'unitMix' | 'gfaSqFt' | 'parkingStalls' | 'siteAreaSqFt'> &
    Partial<Pick<ProjectMetrics, 'gfaMix' | 'buildingMix' | 'garageStalls' | 'undergroundStalls' | 'privateStalls'>>,
  typologies: UnitTypology[],
  f: FinanceInputs,
): FinanceResult {
  const gfaMix = metrics.gfaMix ?? {};
  const buildingMix = metrics.buildingMix ?? {};
  let typedGfa = 0;
  let hard = 0;
  for (const t of typologies) {
    const g = gfaMix[t.id] || 0;
    typedGfa += g;
    hard += g * hardCostFor(t, f);
  }
  hard += Math.max(0, metrics.gfaSqFt - typedGfa) * f.hardCostPerSf;

  const garage = metrics.garageStalls ?? 0;
  const underground = metrics.undergroundStalls ?? 0;
  const surface = Math.max(0, metrics.parkingStalls - garage - underground - (metrics.privateStalls ?? 0));
  const parking =
    surface * f.parkingCostPerStall +
    garage * (f.garageCostPerStall ?? 30_000) +
    underground * (f.undergroundCostPerStall ?? 55_000);
  const sitework = metrics.siteAreaSqFt * f.siteworkPerSf;
  const base = hard + parking + sitework;
  const soft = base * (f.softCostPct / 100);
  const contingency = base * (f.contingencyPct / 100);
  const beforeFinancing = f.landCost + base + soft + contingency;
  const financing = beforeFinancing * (f.financingPct / 100);
  const totalCost = beforeFinancing + financing;

  const keep = 1 - f.vacancyPct / 100;
  let residentialIncome = 0;
  let commercialIncome = 0;
  let hotelIncome = 0;
  let percentOpex = 0; // commercial + hotel operating costs (share of collected income)
  let homesCounted = 0;
  let homeOpex = 0;
  let rooms = 0;
  for (const t of typologies) {
    const use = useOf(t);
    const d = USE_DEFAULTS[use];
    const g = gfaMix[t.id] || 0;
    if (use === 'residential') {
      const homes = metrics.unitMix[t.id] || 0;
      homesCounted += homes;
      homeOpex += homes * (t.opexPerHomeYear ?? f.opexPerUnitYear);
      residentialIncome += homes * (t.rentMonthly ?? f.defaultRentMonthly) * 12;
      const retailSf = g * retailShare(t);
      if (retailSf > 0) {
        const r = retailSf * (USE_DEFAULTS.retail.efficiencyPct / 100) * (t.rentPerSfYear ?? USE_DEFAULTS.retail.rentPerSfYear);
        commercialIncome += r;
        percentOpex += r * keep * (USE_DEFAULTS.retail.opexPct / 100);
      }
    } else if (use === 'hotel') {
      const keys = (buildingMix[t.id] || 0) * roomsPerBuilding(t);
      rooms += keys;
      const r = keys * (t.rentMonthly ?? 0) * 12;
      hotelIncome += r;
      percentOpex += r * keep * ((t.opexPct ?? d.opexPct) / 100);
    } else {
      const r = g * ((t.efficiencyPct ?? d.efficiencyPct) / 100) * (t.rentPerSfYear ?? d.rentPerSfYear);
      commercialIncome += r;
      percentOpex += r * keep * ((t.opexPct ?? d.opexPct) / 100);
    }
  }
  // Homes not tied to a typology (e.g. hand-placed) earn the default rent
  residentialIncome += Math.max(0, metrics.unitCount - homesCounted) * f.defaultRentMonthly * 12;
  const other = metrics.unitCount * f.otherIncomeMonthly * 12;
  const grossRent = residentialIncome + commercialIncome + hotelIncome;
  const egi = (grossRent + other) * keep;
  const opex = homeOpex + Math.max(0, metrics.unitCount - homesCounted) * f.opexPerUnitYear + percentOpex;
  const noi = egi - opex;
  const yieldOnCost = totalCost > 0 ? noi / totalCost : 0;
  const value = f.capRatePct > 0 ? noi / (f.capRatePct / 100) : 0;
  const profit = value - totalCost;
  const perUnit = metrics.unitCount > 0 ? metrics.unitCount : rooms;
  return {
    hard,
    parking,
    sitework,
    soft,
    contingency,
    financing,
    land: f.landCost,
    totalCost,
    costPerUnit: perUnit > 0 ? totalCost / perUnit : 0,
    costPerSf: metrics.gfaSqFt > 0 ? totalCost / metrics.gfaSqFt : 0,
    residentialIncome,
    commercialIncome,
    hotelIncome,
    grossRent,
    egi,
    opex,
    noi,
    yieldOnCost,
    value,
    profit,
    margin: totalCost > 0 ? profit / totalCost : 0,
    spreadBps: (yieldOnCost - f.capRatePct / 100) * 10_000,
  };
}

/** Below-grade parking needed for `stalls`: levels used (capped) and the stalls those levels hold. */
export function undergroundFor(stalls: number, envelopeSqFt: number, maxLevels: number) {
  if (stalls <= 0 || envelopeSqFt <= 0 || maxLevels <= 0) return { levels: 0, capacity: 0 };
  const perLevel = Math.floor(envelopeSqFt / UNDERGROUND_SF_PER_STALL);
  if (perLevel <= 0) return { levels: 0, capacity: 0 };
  const levels = Math.min(maxLevels, Math.ceil(stalls / perLevel));
  return { levels, capacity: levels * perLevel };
}

export function computeMetrics(
  boundary: GeoPolygon,
  centroid: GeoPoint,
  elements: PlanElement[],
  params: SiteParams,
  typologies: UnitTypology[],
): ProjectMetrics {
  const local = polygonToLocalFt(boundary, centroid);
  const siteAreaSqFt = polygonAreaSqFt(local);
  const box = boundingBox(local);
  const buildable = insetBounds(
    box,
    params.frontSetbackFt,
    params.sideSetbackFt,
    params.rearSetbackFt,
  );
  const buildableAreaSqFt = Math.max(
    0,
    Math.max(0, buildable.maxX - buildable.minX) * Math.max(0, buildable.maxY - buildable.minY),
  );

  const buildings = elements.filter((e) => e.category === 'building');
  const unitMix: Record<string, number> = {};
  const gfaMix: Record<string, number> = {};
  const buildingMix: Record<string, number> = {};
  const sqftByUse: Partial<Record<BuildingUse, number>> = {};
  let gfaSqFt = 0;
  let bedCount = 0;
  let hotelKeys = 0;
  let demand = 0;
  let privateStalls = 0;
  const tooTall = new Set<string>();
  let unitCount = 0;
  for (const b of buildings) {
    const key = b.typologyId || b.label;
    const typo = typologies.find((t) => t.id === b.typologyId);
    const use = useOf(typo);
    const stories = typo?.stories ?? 1;
    const gfa = b.widthFt * b.depthFt * stories;
    gfaSqFt += gfa;
    gfaMix[key] = (gfaMix[key] || 0) + gfa;
    buildingMix[key] = (buildingMix[key] || 0) + 1;
    demand += buildingParkingDemand(typo, gfa, params);
    privateStalls += privateStallsPerBuilding(typo);
    if (use === 'residential') {
      const dwellings = dwellingsPerBuilding(typo);
      unitMix[key] = (unitMix[key] || 0) + dwellings;
      unitCount += dwellings;
      bedCount += (typo?.beds ?? 1) * dwellings;
      const retail = gfa * retailShare(typo);
      if (retail > 0) sqftByUse.retail = (sqftByUse.retail || 0) + retail;
    } else {
      sqftByUse[use] = (sqftByUse[use] || 0) + gfa;
      hotelKeys += roomsPerBuilding(typo);
    }
    if (typo && stories > params.maxStories) tooTall.add(typo.name);
  }
  const requiredStalls = Math.ceil(demand - 1e-9);

  const surfaceStalls = elements.filter(
    (e) =>
      e.type === 'parking_stall' ||
      e.type === 'ada_stall' ||
      e.type === 'ev_stall' ||
      e.type === 'guest_parking',
  ).length;
  const garages = elements.filter((e) => e.type === 'parking_garage');
  // Capacity follows the garage's size and levels, so resizing it in the editor updates the count
  const garageCaps = garages.map(garageCapacity);
  const garageStalls = garageCaps.reduce((s, c) => s + c, 0);
  let undergroundStalls = 0;
  let undergroundLevelsUsed = 0;
  let undergroundAda = 0;
  let undergroundEv = 0;
  if ((params.parkingMode ?? 'surface') === 'underground') {
    const short = requiredStalls - privateStalls - surfaceStalls - garageStalls;
    const u = undergroundFor(short, buildableAreaSqFt, params.undergroundLevels ?? 2);
    undergroundStalls = u.capacity;
    undergroundLevelsUsed = u.levels;
    undergroundAda = adaStallsNeeded(u.capacity, params);
    undergroundEv = Math.ceil((u.capacity * (params.evReadyPct ?? 0)) / 100 - 1e-9);
  }
  const parkingStalls = surfaceStalls + garageStalls + undergroundStalls + privateStalls;
  const adaStalls =
    elements.filter((e) => e.type === 'ada_stall').length +
    garageCaps.reduce((s, c) => s + adaStallsNeeded(c, params), 0) +
    undergroundAda;
  const evStalls =
    elements.filter((e) => e.type === 'ev_stall').length +
    garageCaps.reduce((s, c) => s + Math.ceil((c * (params.evReadyPct ?? 0)) / 100 - 1e-9), 0) +
    undergroundEv;
  const parkingRatio = unitCount > 0 ? parkingStalls / unitCount : 0;

  const coverageFootprint = buildings.reduce(
    (sum, b) => sum + b.widthFt * b.depthFt,
    0,
  );
  const lotCoveragePct =
    siteAreaSqFt > 0 ? (coverageFootprint / siteAreaSqFt) * 100 : 0;
  const far = siteAreaSqFt > 0 ? gfaSqFt / siteAreaSqFt : 0;

  const setbackViolations: string[] = [];
  let setbackCount = 0;
  let outsideCount = 0;
  for (const b of buildings) {
    const bb = elementBounds(b);
    if (
      bb.minX < buildable.minX - 0.01 ||
      bb.minY < buildable.minY - 0.01 ||
      bb.maxX > buildable.maxX + 0.01 ||
      bb.maxY > buildable.maxY + 0.01
    ) {
      setbackCount += 1;
    }
    if (!elementCorners(b).every((p) => pointInPolygon(p.xFt, p.yFt, local))) {
      outsideCount += 1;
    }
  }
  if (setbackCount) {
    setbackViolations.push(`${setbackCount} building${setbackCount > 1 ? 's' : ''} inside setback area`);
  }
  if (outsideCount) {
    setbackViolations.push(`${outsideCount} building${outsideCount > 1 ? 's' : ''} outside parcel line`);
  }
  for (const name of Array.from(tooTall)) {
    setbackViolations.push(`${name} exceeds max ${params.maxStories} stories`);
  }
  if (lotCoveragePct > params.maxLotCoveragePct) {
    setbackViolations.push(
      `Lot coverage ${lotCoveragePct.toFixed(1)}% exceeds max ${params.maxLotCoveragePct}%`,
    );
  }
  if (far > params.maxFar) {
    setbackViolations.push(`FAR ${far.toFixed(2)} exceeds max ${params.maxFar}`);
  }
  if (requiredStalls > 0 && parkingStalls < requiredStalls) {
    setbackViolations.push(`Parking ${parkingStalls} of ${requiredStalls} required stalls`);
  }

  const lots = elements.filter((e) => e.type === 'lot');
  const commercialSqFt = Object.values(sqftByUse).reduce((s, v) => s + (v || 0), 0);

  return {
    siteAreaSqFt,
    buildableAreaSqFt,
    unitCount,
    unitMix,
    gfaSqFt,
    parkingStalls,
    adaStalls,
    evStalls,
    parkingRatio,
    lotCoveragePct,
    far,
    setbackViolations,
    flexPlotCount: elements.filter((e) => e.type === 'flex_plot').length,
    bedCount,
    requiredStalls,
    densityUnitsPerAcre: siteAreaSqFt > 0 ? unitCount / (siteAreaSqFt / SQFT_PER_ACRE) : 0,
    gfaMix,
    buildingMix,
    sqftByUse,
    commercialSqFt,
    hotelKeys,
    lotCount: lots.length,
    avgLotSqFt: lots.length ? lots.reduce((s, l) => s + l.widthFt * l.depthFt, 0) / lots.length : 0,
    garageStalls,
    undergroundStalls,
    privateStalls,
    undergroundLevelsUsed,
  };
}

/** Axis-aligned rectangular parcel of the given size centred on `center`. */
export function demoParcelPolygon(center: GeoPoint, widthFt = 300, depthFt = 220): GeoPolygon {
  const halfW = widthFt / 2;
  const halfD = depthFt / 2;
  const corners = [
    { xFt: -halfW, yFt: -halfD },
    { xFt: halfW, yFt: -halfD },
    { xFt: halfW, yFt: halfD },
    { xFt: -halfW, yFt: halfD },
  ].map((p) => localFtToLngLat(p.xFt, p.yFt, center));
  const ring = corners.map((c) => [c.lng, c.lat]);
  ring.push(ring[0]);
  return { type: 'Polygon', coordinates: [ring] };
}
