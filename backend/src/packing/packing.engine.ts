// NOTE: shared with frontend/src/lib/packing.ts (only the import paths differ) — keep in sync.
import type {
  FlexUse,
  GeoPoint,
  GeoPolygon,
  LayoutProposal,
  PlanElement,
  SiteParams,
  UnitTypology,
} from '../common/types';
import {
  GARAGE_SF_PER_STALL,
  adaStallsNeeded,
  boundingBox,
  buildingParkingDemand,
  insetBounds,
  privateStallsPerBuilding,
  undergroundFor,
  useOf,
  pointInPolygon,
  polygonAreaSqFt,
  polygonToLocalFt,
  rectInPolygon,
  rectsOverlap,
} from '../common/geo';
import { newId } from '../common/id';

const MAX_UNITS = 400;
const MAX_LOTS = 1500;

function classifyFlex(areaSqFt: number): FlexUse {
  if (areaSqFt < 300) return 'landscaping';
  if (areaSqFt <= 800) return 'guest_parking';
  return 'manual_review';
}

export function flexLabel(use: FlexUse): string {
  switch (use) {
    case 'landscaping':
      return 'Landscaping Buffer';
    case 'retention':
      return 'Retention Area';
    case 'guest_parking':
      return 'Extra Guest Parking';
    case 'dumpster':
      return 'Dumpster Enclosure';
    case 'custom_unit':
      return 'Custom Unit Candidate';
    default:
      return 'Manual Review Flex Plot';
  }
}

type PackInput = {
  boundary: GeoPolygon;
  centroid: GeoPoint;
  params: SiteParams;
  typologies: UnitTypology[];
  proposal?: LayoutProposal | null;
  targetUnits?: number;
};

/** Parking/building splits tried by packSitePlan (share of the buildable depth used for parking). */
const PARKING_SHARES = [0.2, 0.25, 0.3, 0.35, 0.4, 0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75];

/**
 * Deterministic, zoning-aware packing:
 *  1. place fixed-size buildings in rows inside the setback envelope (north band),
 *     stopping before lot coverage or FAR would exceed the zoning maximums;
 *  2. lay a double-loaded parking field in the south band for the required stalls;
 *  3. mark leftover pockets as flex plots.
 * Without an AI proposal it tries several parking/building splits and keeps the one that
 * houses the most fully-parked dwellings. Fast enough to re-run on every slider change.
 */
export function packSitePlan(input: PackInput): PlanElement[] {
  if ((input.params.siteLayout ?? 'rows') === 'lots') return packLots(input);
  if (input.proposal?.buildingZones?.length) return packOnce(input).elements;
  let best = packBest(input);
  if (best.gfa > 0) return best.elements;

  // Nothing fit. Floor-area uses (office, retail, industrial …) are sized by area, so shrink their
  // footprints to the buildable area and then step down until a building fits with its parking.
  const isAreaUse = (t: UnitTypology) => useOf(t) !== 'residential' && useOf(t) !== 'hotel';
  if (!input.typologies.some(isAreaUse)) return best.elements;
  const local = polygonToLocalFt(input.boundary, input.centroid);
  const bb = insetBounds(boundingBox(local), input.params.frontSetbackFt, input.params.sideSetbackFt, input.params.rearSetbackFt);
  const maxW = Math.max(0, bb.maxX - bb.minX);
  const maxD = Math.max(0, bb.maxY - bb.minY);
  for (const k of [1, 0.85, 0.7, 0.55, 0.4]) {
    const typologies = input.typologies.map((t) =>
      isAreaUse(t)
        ? { ...t, widthFt: Math.max(20, Math.floor(Math.min(t.widthFt * k, maxW))), depthFt: Math.max(20, Math.floor(Math.min(t.depthFt * k, maxD))) }
        : t,
    );
    best = packBest({ ...input, typologies });
    if (best.gfa > 0) break;
  }
  return best.elements;
}

function packBest(input: PackInput): PackResult {
  // Score = floor area whose parking is fully provided (homes, offices, shops … all count by area).
  const score = (r: PackResult) => (r.demand <= r.supply + 1e-9 ? r.gfa : r.gfa * (r.supply / r.demand));
  let best = packOnce(input);
  const mode = input.params.parkingMode ?? 'surface';
  // Garages and below-grade parking need little or no surface band; no-parking plans can use the whole site.
  const anyDemand = input.typologies.some((t) => buildingParkingDemand(t, 1000, input.params) > 0);
  const shares = mode !== 'surface' ? [0, 0.1, 0.15, ...PARKING_SHARES] : anyDemand ? PARKING_SHARES : [0, ...PARKING_SHARES];
  for (const share of shares) {
    const r = packOnce(input, share);
    const a = score(r);
    const b = score(best);
    // More parked floor area wins; on a tie prefer the plan whose parking fully covers its buildings.
    if (a > b + 1e-6 || (Math.abs(a - b) <= 1e-6 && r.demand <= r.supply && best.demand > best.supply)) best = r;
  }
  return best;
}

type PackResult = { elements: PlanElement[]; gfa: number; demand: number; supply: number };

function packOnce(input: PackInput, parkingShareOverride?: number): PackResult {
  const { boundary, centroid, params, typologies } = input;
  const STALL_W = params.parkingStallWidthFt || 9;
  const STALL_D = params.parkingStallDepthFt || 18;
  const AISLE = params.driveAisleWidthFt || 24;

  const local = polygonToLocalFt(boundary, centroid);
  const siteArea = polygonAreaSqFt(local);
  const box = boundingBox(local);
  const buildable = insetBounds(
    box,
    params.frontSetbackFt,
    params.sideSetbackFt,
    params.rearSetbackFt,
  );

  const elements: PlanElement[] = [];
  const placedRects: Array<{ x: number; y: number; w: number; d: number; gap: number }> = [];

  const sorted = [...typologies]
    .filter((t) => t.widthFt > 0 && t.depthFt > 0 && t.mixRatio > 0)
    .sort((a, b) => b.mixRatio - a.mixRatio);
  const totalMix = sorted.reduce((s, t) => s + t.mixRatio, 0) || 1;

  const buildW = Math.max(0, buildable.maxX - buildable.minX);
  const buildD = Math.max(0, buildable.maxY - buildable.minY);
  const avgFoot = sorted.length
    ? sorted.reduce((s, t) => s + t.widthFt * t.depthFt, 0) / sorted.length
    : 1000;
  const estimated = Math.max(
    1,
    Math.min(MAX_UNITS, Math.floor((buildW * buildD * 0.5) / avgFoot)),
  );
  const targetUnits = Math.min(MAX_UNITS, input.targetUnits ?? estimated);

  // Parking band size follows parking demand: deeper band for higher ratios
  const parkingShare =
    parkingShareOverride ?? Math.min(0.55, Math.max(0.25, 0.22 + params.parkingStallsPerUnit * 0.1));
  const parkingBandTop = buildable.minY + buildD * parkingShare;
  const unitBand = {
    minX: buildable.minX,
    maxX: buildable.maxX,
    minY: parkingBandTop + 8,
    maxY: buildable.maxY,
  };

  const zones = input.proposal?.buildingZones?.length
    ? input.proposal.buildingZones
    : [
        {
          xFt: unitBand.minX,
          yFt: unitBand.minY,
          widthFt: unitBand.maxX - unitBand.minX,
          depthFt: unitBand.maxY - unitBand.minY,
          rotationDeg: 0,
          preferredTypologyIds: sorted.map((t) => t.id),
        },
      ];

  // Zoning caps: stop adding units once coverage or FAR would be exceeded
  const maxFootprint = siteArea * (params.maxLotCoveragePct / 100);
  const maxGfa = siteArea * params.maxFar;
  let footprint = 0;
  let gfa = 0;

  let unitsPlaced = 0; // buildings
  // Per placed building: floor area, parking demand and private (garage) stalls, in placement order
  const built: Array<{ el: PlanElement; gfa: number; demand: number; priv: number }> = [];
  const quota = sorted.map((t) => ({
    typo: t,
    count: Math.max(1, Math.round((t.mixRatio / totalMix) * targetUnits)),
  }));

  const placedBy = new Map<string, number>();
  const share = (q: (typeof quota)[number]) =>
    (placedBy.get(q.typo.id) || 0) / q.typo.mixRatio;

  for (const zone of zones) {
    let cursorY = zone.yFt;
    while (cursorY + 20 < zone.yFt + zone.depthFt && unitsPlaced < targetUnits) {
      let cursorX = zone.xFt;
      let rowHeight = 0;
      while (cursorX < zone.xFt + zone.widthFt && unitsPlaced < targetUnits) {
        // Typologies that still have quota and fit here, most under-represented first,
        // so the built mix tracks the target mix instead of filling rows with one type.
        const candidates = quota
          .filter(
            (q) =>
              q.count > 0 &&
              cursorX + q.typo.widthFt <= zone.xFt + zone.widthFt &&
              cursorY + q.typo.depthFt <= zone.yFt + zone.depthFt,
          )
          .sort((a, b) => share(a) - share(b));
        if (!candidates.length) break;

        let placed = false;
        for (const q of candidates) {
          const t = q.typo;
          const gap = t.minNeighborSetbackFt;
          const area = t.widthFt * t.depthFt;
          if (footprint + area > maxFootprint || gfa + area * t.stories > maxGfa) {
            q.count = 0; // this typology no longer fits under the zoning caps
            continue;
          }
          const rect = { x: cursorX, y: cursorY, w: t.widthFt, d: t.depthFt };
          if (!rectInPolygon(rect, local)) continue;
          if (placedRects.some((r) => rectsOverlap(rect, r, Math.max(gap, r.gap)))) continue;
          const el: PlanElement = {
            id: newId(),
            type: 'unit',
            category: 'building',
            label: t.name,
            xFt: rect.x,
            yFt: rect.y,
            widthFt: t.widthFt,
            depthFt: t.depthFt,
            rotationDeg: zone.rotationDeg || 0,
            typologyId: t.id,
            visible: true,
          };
          elements.push(el);
          built.push({ el, gfa: area * t.stories, demand: buildingParkingDemand(t, area * t.stories, params), priv: privateStallsPerBuilding(t) });
          placedRects.push({ ...rect, gap });
          placedBy.set(t.id, (placedBy.get(t.id) || 0) + 1);
          q.count -= 1;
          unitsPlaced += 1;
          footprint += area;
          gfa += area * t.stories;
          rowHeight = Math.max(rowHeight, t.depthFt);
          cursorX += t.widthFt + gap;
          placed = true;
          break;
        }
        if (!placed) cursorX += 4;
      }
      if (rowHeight === 0) {
        cursorY += 10; // irregular parcel: try a little further north
        continue;
      }
      cursorY += rowHeight + 8;
    }
  }

  const sum = (k: 'demand' | 'priv' | 'gfa') => built.reduce((s, b) => s + b[k], 0);
  const mode = params.parkingMode ?? 'surface';
  const evPct = (params.evReadyPct ?? 0) / 100;
  // Shared stalls needed after private garages / driveways
  let publicNeed = Math.max(0, Math.ceil(sum('demand') - sum('priv') - 1e-9));
  let structured = 0;
  let bandX = buildable.minX; // surface parking starts east of any garage
  const bandDepth = Math.max(0, parkingBandTop - buildable.minY);

  if (mode === 'underground' && publicNeed > 0) {
    structured = undergroundFor(publicNeed, buildW * buildD, params.undergroundLevels ?? 2).capacity;
  } else if (mode === 'garage' && publicNeed > 0 && bandDepth >= 60) {
    // A rectangular garage at the west end of the parking band, sized for the demand
    const levels = Math.max(1, params.garageLevels ?? 4);
    const gd = Math.min(bandDepth, 124);
    let gw = Math.min(buildW, Math.max(60, Math.ceil((publicNeed * GARAGE_SF_PER_STALL) / levels / gd / 2) * 2));
    while (gw >= 60 && !rectInPolygon({ x: buildable.minX, y: buildable.minY, w: gw, d: gd }, local)) gw -= 10;
    if (gw >= 60) {
      const levelsUsed = Math.min(levels, Math.ceil((publicNeed * GARAGE_SF_PER_STALL) / (gw * gd)));
      const capacity = Math.floor((levelsUsed * gw * gd) / GARAGE_SF_PER_STALL);
      elements.push({
        id: newId(),
        type: 'parking_garage',
        category: 'parking',
        label: `Parking garage · ${levelsUsed} level${levelsUsed > 1 ? 's' : ''}`,
        xFt: buildable.minX,
        yFt: buildable.minY,
        widthFt: gw,
        depthFt: gd,
        rotationDeg: 0,
        levels: levelsUsed,
        capacity,
        adaCount: adaStallsNeeded(capacity, params),
        evCount: Math.ceil(capacity * evPct - 1e-9),
        visible: true,
      });
      placedRects.push({ x: buildable.minX, y: buildable.minY, w: gw, d: gd, gap: 0 });
      structured = capacity;
      bandX = buildable.minX + gw + AISLE / 2;
    }
  }

  // Surface parking: double-loaded aisles, repeated until demand is met or the band is full
  const requiredStalls = Math.max(0, publicNeed - structured);
  const adaNeeded = adaStallsNeeded(requiredStalls, params);
  const evNeeded = Math.ceil(requiredStalls * evPct - 1e-9);
  let ev = 0;
  let stalls = 0; // eslint-disable-line prefer-const
  let ada = 0;

  const parkZones = input.proposal?.parkingZones?.length
    ? input.proposal.parkingZones
    : [
        {
          xFt: bandX,
          yFt: buildable.minY,
          widthFt: Math.max(0, buildable.maxX - bandX),
          depthFt: Math.max(STALL_D * 2 + AISLE, bandDepth),
          rotationDeg: 0,
        },
      ];

  const moduleDepth = STALL_D * 2 + AISLE;
  for (const pz of parkZones) {
    for (
      let modY = pz.yFt;
      modY + moduleDepth <= pz.yFt + pz.depthFt + 0.01 && stalls < requiredStalls;
      modY += moduleDepth
    ) {
      const aisleY = modY + STALL_D;
      // Never pave over a building or garage
      if (placedRects.some((r) => rectsOverlap({ x: pz.xFt, y: modY, w: pz.widthFt, d: moduleDepth }, r, 0))) continue;
      let moduleStalls = 0;
      for (const rowY of [modY, aisleY + AISLE]) {
        for (
          let x = pz.xFt;
          x + STALL_W <= pz.xFt + pz.widthFt && stalls < requiredStalls;
          x += STALL_W
        ) {
          const rect = { x, y: rowY, w: STALL_W, d: STALL_D };
          if (!rectInPolygon(rect, local)) continue;
          const isAda = ada < adaNeeded;
          // ADA stalls get an access aisle: take two stall widths
          if (isAda) {
            if (x + STALL_W * 1.6 > pz.xFt + pz.widthFt) continue;
          }
          const w = isAda ? STALL_W * 1.6 : STALL_W;
          // EV-ready stalls sit next to the accessible ones, closest to the buildings' entry aisle
          const isEv = !isAda && ev < evNeeded;
          if (isEv) ev += 1;
          elements.push({
            id: newId(),
            type: isAda ? 'ada_stall' : isEv ? 'ev_stall' : 'parking_stall',
            category: 'parking',
            label: isAda ? 'ADA Stall' : isEv ? 'EV-ready Stall' : 'Parking Stall',
            xFt: x,
            yFt: rowY,
            widthFt: w,
            depthFt: STALL_D,
            rotationDeg: 0,
            visible: true,
          });
          if (isAda) {
            ada += 1;
            x += w - STALL_W;
          }
          stalls += 1;
          moduleStalls += 1;
        }
      }
      if (moduleStalls > 0) {
        elements.push({
          id: newId(),
          type: 'drive_aisle',
          category: 'circulation',
          label: 'Drive Aisle',
          xFt: pz.xFt,
          yFt: aisleY,
          widthFt: pz.widthFt,
          depthFt: AISLE,
          rotationDeg: 0,
          visible: true,
        });
      }
    }
  }

  // Not enough room for the required parking: drop the last-placed buildings until the
  // stalls cover them, so the plan stays compliant instead of over-promising floor area.
  const supplyShared = structured + stalls;
  while (built.length && Math.ceil(sum('demand') - 1e-9) > supplyShared + sum('priv')) {
    const last = built.pop()!;
    const idx = elements.indexOf(last.el);
    if (idx >= 0) elements.splice(idx, 1);
    const r = placedRects.findIndex((pr) => pr.x === last.el.xFt && pr.y === last.el.yFt && pr.w === last.el.widthFt);
    if (r >= 0) placedRects.splice(r, 1);
  }
  publicNeed = Math.max(0, Math.ceil(sum('demand') - sum('priv') - 1e-9));

  // Trimmed buildings no longer need their parking: shrink the garage and drop surplus surface stalls
  const garageEl = elements.find((e) => e.type === 'parking_garage');
  let structuredLeft = structured;
  if (garageEl) {
    const area = garageEl.widthFt * garageEl.depthFt;
    const levelsUsed = mode === 'garage' ? Math.min(garageEl.levels ?? 1, Math.ceil((publicNeed * GARAGE_SF_PER_STALL) / area)) : 0;
    if (levelsUsed <= 0) {
      elements.splice(elements.indexOf(garageEl), 1);
      structuredLeft = 0;
    } else {
      const capacity = Math.floor((levelsUsed * area) / GARAGE_SF_PER_STALL);
      Object.assign(garageEl, {
        levels: levelsUsed,
        capacity,
        label: `Parking garage · ${levelsUsed} level${levelsUsed > 1 ? 's' : ''}`,
        adaCount: adaStallsNeeded(capacity, params),
        evCount: Math.ceil(capacity * evPct - 1e-9),
      });
      structuredLeft = capacity;
    }
  } else if (mode === 'underground') {
    structuredLeft = undergroundFor(publicNeed, buildW * buildD, params.undergroundLevels ?? 2).capacity;
  }
  let surplus = stalls - Math.max(0, publicNeed - structuredLeft);
  for (let i = elements.length - 1; i >= 0 && surplus > 0; i--) {
    if (elements[i].type === 'parking_stall' || (elements[i].type === 'ev_stall' && publicNeed === 0)) {
      elements.splice(i, 1);
      surplus -= 1;
      stalls -= 1;
    }
  }
  if (publicNeed === 0) {
    for (let i = elements.length - 1; i >= 0; i--) if (elements[i].type === 'ada_stall') { elements.splice(i, 1); stalls -= 1; }
  }
  // Drive aisles left without stalls on either side
  for (let i = elements.length - 1; i >= 0; i--) {
    const a = elements[i];
    if (a.type !== 'drive_aisle') continue;
    const used = elements.some(
      (e) => (e.type === 'parking_stall' || e.type === 'ada_stall' || e.type === 'ev_stall') && e.yFt >= a.yFt - STALL_D - 0.01 && e.yFt <= a.yFt + AISLE + 0.01,
    );
    if (!used) elements.splice(i, 1);
  }

  // Flex plots: AI suggestions first, then leftover cells in the unit band
  const cell = 18;
  const candidateFlex: PlanElement[] = [];
  for (const sug of input.proposal?.flexSuggestions || []) {
    candidateFlex.push({
      id: newId(),
      type: 'flex_plot',
      category: 'flex',
      label: flexLabel(sug.suggestedUse),
      xFt: sug.xFt,
      yFt: sug.yFt,
      widthFt: sug.widthFt,
      depthFt: sug.depthFt,
      rotationDeg: 0,
      flexUse: sug.suggestedUse,
      visible: true,
    });
  }

  for (let y = unitBand.minY; y <= unitBand.maxY - cell; y += cell) {
    for (let x = unitBand.minX; x <= unitBand.maxX - cell; x += cell) {
      const rect = { x, y, w: cell, d: cell };
      if (!pointInPolygon(x + cell / 2, y + cell / 2, local)) continue;
      if (placedRects.some((r) => rectsOverlap(rect, r, 1))) continue;
      const nearExisting = candidateFlex.some(
        (e) => Math.hypot(e.xFt - x, e.yFt - y) < cell * 1.5,
      );
      if (nearExisting) continue;
      const use = classifyFlex(cell * cell);
      candidateFlex.push({
        id: newId(),
        type: 'flex_plot',
        category: 'flex',
        label: flexLabel(use),
        xFt: x,
        yFt: y,
        widthFt: cell,
        depthFt: cell,
        rotationDeg: 0,
        flexUse: use,
        visible: true,
      });
    }
  }

  elements.push(...candidateFlex.slice(0, 12));
  return {
    elements,
    gfa: sum('gfa'),
    demand: Math.ceil(sum('demand') - 1e-9),
    supply: structuredLeft + stalls + sum('priv'),
  };
}

/**
 * Lots-and-streets layout for houses, duplexes, cottages and manufactured homes:
 *  - an entry street runs north–south along the west edge to the front property line;
 *  - east–west local streets each serve a row of lots on both sides (back-to-back between streets);
 *  - every lot holds one building set back from its street by the front yard, with private parking;
 *  - the last lots are kept as a community park until the open-space target is met.
 * Stops before lot coverage or FAR would exceed the zoning maximums.
 */
function packLots(input: PackInput): PlanElement[] {
  const local = polygonToLocalFt(input.boundary, input.centroid);
  const box = boundingBox(local);
  const env = insetBounds(box, input.params.frontSetbackFt, input.params.sideSetbackFt, input.params.rearSetbackFt);
  const ew = packLotsLocal(input, local, box, env);
  // Same layout with north–south streets: mirror across the diagonal, pack, mirror back
  const swap = <T extends { minX: number; maxX: number; minY: number; maxY: number }>(b: T) => ({ minX: b.minY, maxX: b.maxY, minY: b.minX, maxY: b.maxX });
  const ns = packLotsLocal(input, local.map((q) => ({ xFt: q.yFt, yFt: q.xFt })), swap(box), swap(env)).map((e) => ({
    ...e,
    xFt: e.yFt,
    yFt: e.xFt,
    widthFt: e.depthFt,
    depthFt: e.widthFt,
  }));
  const homes = (els: PlanElement[]) => els.filter((e) => e.category === 'building').length;
  return homes(ns) > homes(ew) ? ns : ew;
}

function packLotsLocal(
  input: PackInput,
  local: Array<{ xFt: number; yFt: number }>,
  box: { minX: number; maxX: number; minY: number; maxY: number },
  env: { minX: number; maxX: number; minY: number; maxY: number },
): PlanElement[] {
  const { params } = input;
  const siteArea = polygonAreaSqFt(local);
  const S = Math.max(20, params.streetWidthFt ?? 50);
  const FY = Math.max(0, params.frontYardFt ?? 20);
  const typos = input.typologies
    .filter((t) => useOf(t) === 'residential' && t.widthFt > 0 && t.depthFt > 0 && t.mixRatio > 0)
    .sort((a, b) => b.mixRatio - a.mixRatio);
  if (!typos.length || env.maxX - env.minX < S + 20) return [];

  const lotW = (t: UnitTypology) => Math.max(t.lotWidthFt ?? t.widthFt + 10, t.widthFt + 2);
  const rowD = Math.max(...typos.map((t) => Math.max(t.lotDepthFt ?? t.depthFt + FY + 20, t.depthFt + FY + 5)));
  const xStart = env.minX + S; // west strip is the entry street

  // Rows of lots, south to north: [row facing north | street | row facing south] per block
  const rows: Array<{ y: number; frontNorth: boolean }> = [];
  const streetYs: number[] = [];
  let y = env.minY;
  while (y + rowD + S <= env.maxY + 0.01) {
    rows.push({ y, frontNorth: true });
    streetYs.push(y + rowD);
    y += rowD + S;
    if (y + rowD > env.maxY + 0.01) break;
    rows.push({ y, frontNorth: false });
    y += rowD;
  }
  // Leftover depth at the front: one more row of lots facing the public road on the property line
  if (y + rowD <= env.maxY + 0.01 && (rows.length === 0 || !rows[rows.length - 1].frontNorth || y > env.minY)) {
    rows.push({ y, frontNorth: true });
  }
  if (!rows.length) return [];

  const totalMix = typos.reduce((sm, t) => sm + t.mixRatio, 0) || 1;
  const avgW = typos.reduce((sm, t) => sm + lotW(t) * t.mixRatio, 0) / totalMix;
  const estimate = Math.min(MAX_LOTS, rows.length * Math.max(1, Math.floor((env.maxX - xStart) / avgW)));
  const quota = typos.map((t) => ({ typo: t, count: Math.max(1, Math.round((t.mixRatio / totalMix) * estimate)) }));
  const placedBy = new Map<string, number>();
  const maxFootprint = siteArea * (params.maxLotCoveragePct / 100);
  const maxGfa = siteArea * params.maxFar;
  let footprint = 0;
  let gfa = 0;

  const lots: Array<{ lot: PlanElement; house: PlanElement; rowY: number }> = [];
  for (const row of rows) {
    let x = xStart;
    while (x < env.maxX && lots.length < MAX_LOTS) {
      const candidates = quota
        .filter((q) => q.count > 0 && x + lotW(q.typo) <= env.maxX + 0.01)
        .sort((a, b) => (placedBy.get(a.typo.id) || 0) / a.typo.mixRatio - (placedBy.get(b.typo.id) || 0) / b.typo.mixRatio);
      if (!candidates.length) break;
      let done = false;
      for (const q of candidates) {
        const t = q.typo;
        const lw = lotW(t);
        const area = t.widthFt * t.depthFt;
        if (footprint + area > maxFootprint || gfa + area * t.stories > maxGfa) {
          q.count = 0;
          continue;
        }
        if (!rectInPolygon({ x, y: row.y, w: lw, d: rowD }, local)) continue;
        const hx = x + (lw - t.widthFt) / 2;
        const hy = row.frontNorth ? row.y + rowD - FY - t.depthFt : row.y + FY;
        lots.push({
          rowY: row.y,
          lot: { id: newId(), type: 'lot', category: 'lot', label: 'Lot', xFt: x, yFt: row.y, widthFt: lw, depthFt: rowD, rotationDeg: 0, visible: true },
          house: { id: newId(), type: 'unit', category: 'building', label: t.name, xFt: hx, yFt: hy, widthFt: t.widthFt, depthFt: t.depthFt, rotationDeg: 0, typologyId: t.id, visible: true },
        });
        placedBy.set(t.id, (placedBy.get(t.id) || 0) + 1);
        q.count -= 1;
        footprint += area;
        gfa += area * t.stories;
        x += lw;
        done = true;
        break;
      }
      if (!done) x += 10; // lot doesn't fit here (irregular parcel or caps): try further east
    }
  }

  // Community park: give the last (north-east) lots back as open space until the target is met
  const parkTarget = siteArea * Math.max(0, params.openSpacePct ?? 0) / 100;
  const parkLots: typeof lots = [];
  let parkArea = 0;
  while (parkArea < parkTarget && lots.length > 20) {
    const l = lots.pop()!;
    parkLots.push(l);
    parkArea += l.lot.widthFt * l.lot.depthFt;
  }
  const parks: PlanElement[] = [];
  for (const rowY of Array.from(new Set(parkLots.map((l) => l.rowY)))) {
    const inRow = parkLots.filter((l) => l.rowY === rowY);
    const minX = Math.min(...inRow.map((l) => l.lot.xFt));
    const maxX = Math.max(...inRow.map((l) => l.lot.xFt + l.lot.widthFt));
    parks.push({ id: newId(), type: 'garden', category: 'landscaping', label: 'Community park', xFt: minX, yFt: rowY, widthFt: maxX - minX, depthFt: rowD, rotationDeg: 0, visible: true });
  }

  // Streets: one per block, as far east as its lots reach, plus the entry street to the front line
  const streets: PlanElement[] = [];
  const allLots = [...lots, ...parkLots];
  streetYs.forEach((sy, i) => {
    const served = allLots.filter((l) => l.rowY === sy - rowD || l.rowY === sy + S);
    if (!served.length) return;
    const east = Math.max(...served.map((l) => l.lot.xFt + l.lot.widthFt));
    streets.push({ id: newId(), type: 'street', category: 'circulation', label: `Street ${String.fromCharCode(65 + (i % 26))}`, xFt: env.minX, yFt: sy, widthFt: east - env.minX, depthFt: S, rotationDeg: 0, visible: true });
  });
  if (streets.length) {
    const south = Math.min(...streets.map((s) => s.yFt));
    streets.push({ id: newId(), type: 'street', category: 'circulation', label: 'Entry street', xFt: env.minX, yFt: south, widthFt: S, depthFt: box.maxY - south, rotationDeg: 0, visible: true });
  }

  return [...streets, ...parks, ...lots.map((l) => l.lot), ...lots.map((l) => l.house)];
}
