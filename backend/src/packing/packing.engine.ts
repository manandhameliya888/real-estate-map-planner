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
  adaStallsNeeded,
  boundingBox,
  dwellingsPerBuilding,
  insetBounds,
  pointInPolygon,
  polygonAreaSqFt,
  polygonToLocalFt,
  rectInPolygon,
  rectsOverlap,
} from '../common/geo';
import { newId } from '../common/id';

const MAX_UNITS = 400;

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
  if (input.proposal?.buildingZones?.length) return packOnce(input).elements;
  const ratio = input.params.parkingStallsPerUnit;
  const score = (r: PackResult) =>
    ratio > 0 ? Math.min(r.dwellings, Math.floor(r.stalls / ratio + 1e-9)) : r.dwellings;
  let best = packOnce(input);
  // No parking required (e.g. houses with driveways): also try giving the whole site to buildings.
  for (const share of ratio > 0 ? PARKING_SHARES : [0, ...PARKING_SHARES]) {
    const r = packOnce(input, share);
    const a = score(r);
    const b = score(best);
    // More parked homes wins; on a tie prefer the plan whose parking fully covers its homes.
    if (a > b || (a === b && r.dwellings === a && best.dwellings !== b)) best = r;
  }
  return best.elements;
}

type PackResult = { elements: PlanElement[]; dwellings: number; stalls: number };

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
  let dwellingsPlaced = 0;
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
          elements.push({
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
          });
          placedRects.push({ ...rect, gap });
          placedBy.set(t.id, (placedBy.get(t.id) || 0) + 1);
          q.count -= 1;
          unitsPlaced += 1;
          dwellingsPlaced += dwellingsPerBuilding(t);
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

  // Parking: double-loaded aisles, repeated until demand is met or the band is full
  const requiredStalls = Math.ceil(dwellingsPlaced * params.parkingStallsPerUnit);
  const adaNeeded = adaStallsNeeded(requiredStalls, params);
  const evNeeded = Math.ceil((requiredStalls * (params.evReadyPct ?? 0)) / 100 - 1e-9);
  let ev = 0;
  let stalls = 0;
  let ada = 0;

  const parkZones = input.proposal?.parkingZones?.length
    ? input.proposal.parkingZones
    : [
        {
          xFt: buildable.minX,
          yFt: buildable.minY,
          widthFt: buildW,
          depthFt: Math.max(STALL_D * 2 + AISLE, parkingBandTop - buildable.minY),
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
  // stalls cover the homes, so the plan stays compliant instead of over-promising units.
  if (params.parkingStallsPerUnit > 0) {
    while (dwellingsPlaced > 0 && Math.ceil(dwellingsPlaced * params.parkingStallsPerUnit) > stalls) {
      const idx = elements.map((e) => e.category).lastIndexOf('building');
      if (idx < 0) break;
      const [removed] = elements.splice(idx, 1);
      placedRects.pop();
      dwellingsPlaced -= dwellingsPerBuilding(sorted.find((t) => t.id === removed.typologyId));
    }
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
  return { elements, dwellings: dwellingsPlaced, stalls };
}
