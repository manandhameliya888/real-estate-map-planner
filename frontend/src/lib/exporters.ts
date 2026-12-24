/**
 * Client-side plan exports: DXF (CAD, feet), CSV (quantity takeoff + pro forma) and GLB (3D massing).
 * All coordinates are local feet: x east, y north, origin at the plan's fixed centroid.
 */
import { boundingBox, buildingHeightFt, computeFinance, dwellingsPerBuilding, elementCorners, insetBounds, polygonToLocalFt, useOf } from './geo';
import { USE_DEFAULTS } from './types';
import type { FinanceInputs, GeoPoint, GeoPolygon, PlanElement, ProjectMetrics, SiteParams, UnitTypology } from './types';

export type ExportPlan = {
  name: string;
  boundary: GeoPolygon;
  centroid: GeoPoint;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
  metrics: ProjectMetrics;
  finance: FinanceInputs;
};

export function download(fileName: string, data: BlobPart, type: string) {
  const url = URL.createObjectURL(new Blob([data], { type }));
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export const safeFileName = (name: string) => name.replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-').toLowerCase() || 'plan';

// ------------------------------------------------------------------ DXF (AutoCAD R12, ASCII)

const LAYERS: Array<[string, number]> = [
  ['PARCEL', 3], // green
  ['SETBACK', 1], // red
  ['BUILDINGS', 5], // blue
  ['PARKING', 8], // grey
  ['PARKING_ADA', 4], // cyan
  ['PARKING_EV', 3],
  ['DRIVE_AISLES', 9],
  ['PARKING_STRUCTURE', 8],
  ['STREETS', 251],
  ['LOTS', 52],
  ['OPEN_SPACE', 62],
  ['LABELS', 7],
];

function layerFor(el: PlanElement): string {
  if (el.category === 'building') return 'BUILDINGS';
  if (el.type === 'lot') return 'LOTS';
  if (el.type === 'street') return 'STREETS';
  if (el.type === 'parking_garage') return 'PARKING_STRUCTURE';
  if (el.type === 'ada_stall') return 'PARKING_ADA';
  if (el.type === 'ev_stall') return 'PARKING_EV';
  if (el.type === 'drive_aisle') return 'DRIVE_AISLES';
  if (el.category === 'parking') return 'PARKING';
  return 'OPEN_SPACE';
}

export function buildDxf(plan: ExportPlan): string {
  const out: Array<string | number> = [];
  const g = (code: number, value: string | number) => out.push(code, typeof value === 'number' ? Number(value.toFixed(4)) : value);
  const poly = (layer: string, pts: Array<{ xFt: number; yFt: number }>) => {
    g(0, 'POLYLINE');
    g(8, layer);
    g(66, 1);
    g(70, 1); // closed
    g(10, 0);
    g(20, 0);
    g(30, 0);
    for (const p of pts) {
      g(0, 'VERTEX');
      g(8, layer);
      g(10, p.xFt);
      g(20, p.yFt);
      g(30, 0);
    }
    g(0, 'SEQEND');
    g(8, layer);
  };
  const label = (txt: string, x: number, y: number, h: number) => {
    g(0, 'TEXT');
    g(8, 'LABELS');
    g(10, x);
    g(20, y);
    g(30, 0);
    g(40, h);
    g(1, txt.replace(/[^\x20-\x7e]/g, '-'));
    g(72, 1); // centre
    g(73, 2); // middle
    g(11, x);
    g(21, y);
    g(31, 0);
  };

  g(0, 'SECTION');
  g(2, 'HEADER');
  g(9, '$ACADVER');
  g(1, 'AC1009');
  g(0, 'ENDSEC');

  g(0, 'SECTION');
  g(2, 'TABLES');
  g(0, 'TABLE');
  g(2, 'LAYER');
  g(70, LAYERS.length);
  for (const [name, color] of LAYERS) {
    g(0, 'LAYER');
    g(2, name);
    g(70, 0);
    g(62, color);
    g(6, 'CONTINUOUS');
  }
  g(0, 'ENDTAB');
  g(0, 'ENDSEC');

  g(0, 'SECTION');
  g(2, 'ENTITIES');
  const parcel = polygonToLocalFt(plan.boundary, plan.centroid);
  poly('PARCEL', parcel);
  const b = insetBounds(boundingBox(parcel), plan.params.frontSetbackFt, plan.params.sideSetbackFt, plan.params.rearSetbackFt);
  if (b.maxX > b.minX && b.maxY > b.minY) {
    poly('SETBACK', [
      { xFt: b.minX, yFt: b.minY },
      { xFt: b.maxX, yFt: b.minY },
      { xFt: b.maxX, yFt: b.maxY },
      { xFt: b.minX, yFt: b.maxY },
    ]);
  }
  for (const el of plan.elements) {
    if (el.visible === false) continue;
    poly(layerFor(el), elementCorners(el));
    if (el.category === 'building') {
      label(el.label.slice(0, 40), el.xFt + el.widthFt / 2, el.yFt + el.depthFt / 2, Math.max(1.5, Math.min(el.widthFt, el.depthFt) / 8));
    }
  }
  const box = boundingBox(parcel);
  label(
    `${plan.name} - units: feet - origin ${plan.centroid.lat.toFixed(6)}, ${plan.centroid.lng.toFixed(6)} - north up`,
    (box.minX + box.maxX) / 2,
    box.minY - 15,
    5,
  );
  g(0, 'ENDSEC');
  g(0, 'EOF');
  return out.join('\r\n') + '\r\n';
}

// ------------------------------------------------------------------ CSV takeoff

const csvCell = (v: string | number) => {
  const s = typeof v === 'number' ? (Number.isInteger(v) ? String(v) : v.toFixed(2)) : v;
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export function buildCsv(plan: ExportPlan): string {
  const m = plan.metrics;
  const f = computeFinance(m, plan.typologies, plan.finance);
  const rows: Array<Array<string | number>> = [];
  const blank = () => rows.push([]);

  rows.push(['PlotPlanner quantity takeoff', plan.name]);
  rows.push(['Units', 'feet / square feet / USD']);
  blank();
  rows.push(['SUMMARY', 'Value']);
  rows.push(['Site area (sf)', m.siteAreaSqFt]);
  rows.push(['Site area (ac)', m.siteAreaSqFt / 43560]);
  rows.push(['Homes', m.unitCount]);
  rows.push(['Bedrooms', m.bedCount ?? 0]);
  rows.push(['Density (du/ac)', m.densityUnitsPerAcre ?? 0]);
  rows.push(['Gross floor area (sf)', m.gfaSqFt]);
  rows.push(['Commercial floor area (sf)', m.commercialSqFt ?? 0]);
  rows.push(['Hotel keys', m.hotelKeys ?? 0]);
  rows.push(['Lots', m.lotCount ?? 0]);
  rows.push(['Lot coverage (%)', m.lotCoveragePct]);
  rows.push(['FAR', m.far]);
  rows.push(['Parking stalls', m.parkingStalls]);
  rows.push(['Required stalls', m.requiredStalls ?? 0]);
  rows.push(['Garage stalls', m.garageStalls ?? 0]);
  rows.push(['Underground stalls', m.undergroundStalls ?? 0]);
  rows.push(['Private garage / driveway stalls', m.privateStalls ?? 0]);
  rows.push(['Accessible stalls', m.adaStalls]);
  rows.push(['EV-ready stalls', m.evStalls ?? 0]);
  rows.push(['Compliance flags', m.setbackViolations.join('; ') || 'none']);
  blank();

  rows.push(['BUILDING TYPES', 'Use', 'Buildings', 'Homes / building', 'Homes', 'Beds', 'Hotel keys', 'Stories', 'Height (ft)', 'Floor area (sf)', 'Rent', 'Rent basis']);
  for (const t of plan.typologies) {
    const n = plan.elements.filter((e) => e.typologyId === t.id && e.category === 'building').length;
    const per = dwellingsPerBuilding(t);
    const use = useOf(t);
    const gfa = m.gfaMix?.[t.id] ?? n * t.widthFt * t.depthFt * t.stories;
    const rent =
      use === 'residential'
        ? [t.rentMonthly ?? plan.finance.defaultRentMonthly, 'per home / month']
        : use === 'hotel'
          ? [t.rentMonthly ?? 0, 'per key / month']
          : [t.rentPerSfYear ?? USE_DEFAULTS[use].rentPerSfYear, 'per leasable sf / year'];
    rows.push([t.name, USE_DEFAULTS[use].label, n, per, n * per, n * per * (t.beds ?? 1), use === 'hotel' ? n * (t.unitsPerBuilding ?? 0) : 0, t.stories, Math.round(buildingHeightFt(t)), gfa, rent[0], rent[1]]);
  }
  blank();

  rows.push(['PRO FORMA', 'USD']);
  rows.push(['Land', f.land]);
  rows.push(['Hard cost (building)', f.hard]);
  rows.push(['Parking', f.parking]);
  rows.push(['Site work', f.sitework]);
  rows.push(['Soft costs', f.soft]);
  rows.push(['Contingency', f.contingency]);
  rows.push(['Financing & carry', f.financing]);
  rows.push(['Total development cost', f.totalCost]);
  rows.push([m.unitCount > 0 ? 'Cost per home' : (m.hotelKeys ?? 0) > 0 ? 'Cost per key' : 'Cost per unit', f.costPerUnit]);
  rows.push(['Cost per gross sf', f.costPerSf ?? 0]);
  rows.push(['Gross rent / year', f.grossRent]);
  rows.push(['Effective gross income / year', f.egi]);
  rows.push(['Operating expenses / year', f.opex]);
  rows.push(['Net operating income / year', f.noi]);
  rows.push(['Yield on cost (%)', f.yieldOnCost * 100]);
  rows.push(['Value at cap rate', f.value]);
  rows.push(['Profit', f.profit]);
  blank();

  rows.push(['ELEMENTS', 'Type', 'Category', 'x (ft)', 'y (ft)', 'Width (ft)', 'Depth (ft)', 'Rotation (deg)', 'Area (sf)']);
  for (const e of plan.elements) {
    rows.push([e.label, e.type, e.category, e.xFt, e.yFt, e.widthFt, e.depthFt, e.rotationDeg || 0, e.widthFt * e.depthFt]);
  }
  return rows.map((r) => r.map(csvCell).join(',')).join('\r\n') + '\r\n';
}

// ------------------------------------------------------------------ GLB (3D massing)

export async function buildGlb(plan: ExportPlan): Promise<ArrayBuffer> {
  const THREE = await import('three');
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const STORY_FT = 10.5;
  const M_PER_FT = 0.3048; // glTF is defined in metres
  const scene = new THREE.Scene();
  const materials = new Map<string, InstanceType<typeof THREE.MeshStandardMaterial>>();
  const material = (color: string) => {
    if (!materials.has(color)) materials.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    return materials.get(color)!;
  };
  scene.name = plan.name;

  const extrude = (pts: Array<{ xFt: number; yFt: number }>, height: number, color: string, name: string) => {
    const shape = new THREE.Shape(pts.map((p) => new THREE.Vector2(p.xFt, p.yFt)));
    const geo = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2); // plan (x east, y north) → glTF (y up, -z north)
    geo.scale(M_PER_FT, M_PER_FT, M_PER_FT);
    const mesh = new THREE.Mesh(geo, material(color));
    mesh.name = name;
    scene.add(mesh);
  };

  extrude(polygonToLocalFt(plan.boundary, plan.centroid), 0.2, '#d1e7dd', 'Parcel');
  for (const el of plan.elements) {
    if (el.visible === false) continue;
    const typo = plan.typologies.find((t) => t.id === el.typologyId);
    if (el.category === 'building') {
      extrude(elementCorners(el), buildingHeightFt(typo), '#3b82f6', el.label);
    } else if (el.type === 'parking_garage') {
      extrude(elementCorners(el), (el.levels ?? 1) * STORY_FT, '#94a3b8', el.label);
    } else {
      const color = el.type === 'ada_stall' ? '#0284c7' : el.type === 'ev_stall' ? '#16a34a' : el.category === 'parking' || el.category === 'circulation' ? '#4b5563' : '#86efac';
      extrude(elementCorners(el), 0.4, color, el.label);
    }
  }
  // Metres, origin at the parcel centroid; recorded for whoever opens the file
  scene.userData = { units: 'metres', origin: plan.centroid, generator: 'PlotPlanner' };

  const exporter = new GLTFExporter();
  return (await exporter.parseAsync(scene, { binary: true })) as ArrayBuffer;
}
