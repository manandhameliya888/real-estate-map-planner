// NOTE: this file is shared verbatim with backend/src/common/geo.ts — keep them identical.
import type {
  FinanceResult,
  FinanceInputs,
  GeoPoint,
  GeoPolygon,
  PlanElement,
  ProjectMetrics,
  SiteParams,
  UnitTypology,
} from './types';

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

/**
 * Live development pro forma for a plan: costs from floor area, stalls and land; income from
 * homes per building type. Back-of-the-envelope — no lease-up, phasing or debt sizing.
 */
export function computeFinance(
  metrics: Pick<ProjectMetrics, 'unitCount' | 'unitMix' | 'gfaSqFt' | 'parkingStalls' | 'siteAreaSqFt'>,
  typologies: UnitTypology[],
  f: FinanceInputs,
): FinanceResult {
  const hard = metrics.gfaSqFt * f.hardCostPerSf;
  const parking = metrics.parkingStalls * f.parkingCostPerStall;
  const sitework = metrics.siteAreaSqFt * f.siteworkPerSf;
  const base = hard + parking + sitework;
  const soft = base * (f.softCostPct / 100);
  const contingency = base * (f.contingencyPct / 100);
  const beforeFinancing = f.landCost + base + soft + contingency;
  const financing = beforeFinancing * (f.financingPct / 100);
  const totalCost = beforeFinancing + financing;

  let grossRent = 0;
  let counted = 0;
  for (const t of typologies) {
    const homes = metrics.unitMix[t.id] || 0;
    grossRent += homes * (t.rentMonthly ?? f.defaultRentMonthly) * 12;
    counted += homes;
  }
  // Homes not tied to a typology (e.g. hand-placed) earn the default rent
  grossRent += Math.max(0, metrics.unitCount - counted) * f.defaultRentMonthly * 12;
  const other = metrics.unitCount * f.otherIncomeMonthly * 12;
  const egi = (grossRent + other) * (1 - f.vacancyPct / 100);
  const opex = metrics.unitCount * f.opexPerUnitYear;
  const noi = egi - opex;
  const yieldOnCost = totalCost > 0 ? noi / totalCost : 0;
  const value = f.capRatePct > 0 ? noi / (f.capRatePct / 100) : 0;
  const profit = value - totalCost;
  return {
    hard,
    parking,
    sitework,
    soft,
    contingency,
    financing,
    land: f.landCost,
    totalCost,
    costPerUnit: metrics.unitCount > 0 ? totalCost / metrics.unitCount : 0,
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

/** Dwelling units in one building of a typology (at least 1). */
export function dwellingsPerBuilding(typo?: Pick<UnitTypology, 'unitsPerBuilding'>): number {
  return Math.max(1, Math.round(typo?.unitsPerBuilding ?? 1));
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
  let gfaSqFt = 0;
  let bedCount = 0;
  const tooTall = new Set<string>();
  let unitCount = 0;
  for (const b of buildings) {
    const key = b.typologyId || b.label;
    const typo = typologies.find((t) => t.id === b.typologyId);
    const dwellings = dwellingsPerBuilding(typo);
    unitMix[key] = (unitMix[key] || 0) + dwellings;
    unitCount += dwellings;
    const stories = typo?.stories ?? 1;
    gfaSqFt += b.widthFt * b.depthFt * stories;
    bedCount += (typo?.beds ?? 1) * dwellings;
    if (typo && stories > params.maxStories) tooTall.add(typo.name);
  }

  const parkingStalls = elements.filter(
    (e) =>
      e.type === 'parking_stall' ||
      e.type === 'ada_stall' ||
      e.type === 'ev_stall' ||
      e.type === 'guest_parking',
  ).length;
  const adaStalls = elements.filter((e) => e.type === 'ada_stall').length;
  const evStalls = elements.filter((e) => e.type === 'ev_stall').length;
  const parkingRatio = unitCount > 0 ? parkingStalls / unitCount : 0;
  const requiredStalls = Math.ceil(unitCount * params.parkingStallsPerUnit);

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
  if (unitCount > 0 && parkingStalls < requiredStalls) {
    setbackViolations.push(
      `Parking ${parkingStalls} of ${requiredStalls} required stalls (${params.parkingStallsPerUnit}/unit)`,
    );
  }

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
