import { Injectable } from '@nestjs/common';
import { PDFDocument, PDFFont, PDFPage, StandardFonts, rgb } from 'pdf-lib';
import { DEFAULT_FINANCE, ProjectDocument } from '../common/types';
import { computeFinance, elementCorners, polygonToLocalFt, useOf } from '../common/geo';

const INK = rgb(0.1, 0.12, 0.15);
const MUTED = rgb(0.42, 0.45, 0.5);
const money = (n: number) => `${n < 0 ? '-' : ''}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;

@Injectable()
export class ExportService {
  async buildDealSheetPdf(project: ProjectDocument): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([792, 612]); // landscape letter
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();
    const text = (t: string, x: number, y: number, size = 10, b = false, color = INK) =>
      page.drawText(t, { x, y, size, font: b ? bold : font, color });

    text('PlotPlanner — Deal Summary Sheet', 40, height - 40, 18, true);
    text(project.name, 40, height - 62, 13, true);
    if (project.address) text(project.address.slice(0, 70), 40, height - 78, 10, false, MUTED);

    const m = project.metrics;
    const p = project.params;
    const typoName = (id: string) => project.typologies.find((t) => t.id === id)?.name ?? id;

    let y = height - 108;
    const sf = (n: number) => `${Math.round(n).toLocaleString()} sf`;
    const parkingParts = [
      (m.garageStalls ?? 0) > 0 ? `${m.garageStalls} garage` : '',
      (m.undergroundStalls ?? 0) > 0 ? `${m.undergroundStalls} below grade` : '',
      (m.privateStalls ?? 0) > 0 ? `${m.privateStalls} private` : '',
    ].filter(Boolean);
    const yieldRows: Array<[string, string]> = [];
    if (m.unitCount > 0) {
      yieldRows.push(['Homes', `${m.unitCount}${m.bedCount ? ` · ${m.bedCount} bedrooms` : ''}`]);
      yieldRows.push(['Density', m.densityUnitsPerAcre !== undefined ? `${m.densityUnitsPerAcre.toFixed(1)} du/ac` : '—']);
    }
    if ((m.lotCount ?? 0) > 0) yieldRows.push(['Lots', `${m.lotCount} · avg ${sf(m.avgLotSqFt ?? 0)}`]);
    if ((m.commercialSqFt ?? 0) - (m.sqftByUse?.hotel ?? 0) > 0) yieldRows.push(['Commercial floor area', sf((m.commercialSqFt ?? 0) - (m.sqftByUse?.hotel ?? 0))]);
    if ((m.hotelKeys ?? 0) > 0) yieldRows.push(['Hotel keys', String(m.hotelKeys)]);
    y = section(page, bold, font, 'Yield', 40, y, [
      ...yieldRows,
      ['Gross floor area', sf(m.gfaSqFt)],
      ['Site area', `${(m.siteAreaSqFt / 43560).toFixed(2)} ac (${Math.round(m.siteAreaSqFt).toLocaleString()} sf)`],
      ['Lot coverage', `${m.lotCoveragePct.toFixed(1)}% (max ${p.maxLotCoveragePct}%)`],
      ['FAR', `${m.far.toFixed(2)} (max ${p.maxFar})`],
      ['Parking', `${m.parkingStalls} of ${m.requiredStalls ?? '—'} required · ${m.adaStalls} accessible · ${m.evStalls ?? 0} EV`],
      ...(parkingParts.length ? ([['', parkingParts.join(' · ')]] as Array<[string, string]>) : []),
      ['Zoning', `${p.zoningDistrict} · setbacks ${p.frontSetbackFt}/${p.sideSetbackFt}/${p.rearSetbackFt} ft`],
    ]);

    y = section(
      page,
      bold,
      font,
      'Program mix',
      40,
      y - 8,
      project.typologies
        .filter((t) => (m.buildingMix?.[t.id] ?? 0) > 0 || (m.unitMix[t.id] ?? 0) > 0)
        .slice(0, 6)
        .map((t): [string, string] => {
          const use = useOf(t);
          const nb = m.buildingMix?.[t.id] ?? 0;
          const what =
            use === 'residential'
              ? `${m.unitMix[t.id] ?? 0} homes`
              : use === 'hotel'
                ? `${nb * (t.unitsPerBuilding ?? 0)} keys`
                : sf(m.gfaMix?.[t.id] ?? 0);
          return [typoName(t.id).slice(0, 34), `${what} · ${nb} bldg`];
        }),
    );

    const f = { ...DEFAULT_FINANCE, ...(project.finance || {}) };
    const r = computeFinance(m, project.typologies, f);
    y = section(page, bold, font, 'Costs & returns (estimate)', 40, y - 8, [
      ['Total development cost', `${money(r.totalCost)} (${m.unitCount > 0 ? `${money(r.costPerUnit)} / home` : (m.hotelKeys ?? 0) > 0 ? `${money(r.costPerUnit)} / key` : `${money(r.costPerSf ?? 0)} / sf`})`],
      ['Net operating income', `${money(r.noi)} / yr`],
      ['Yield on cost', `${pct(r.yieldOnCost, 2)} vs ${f.capRatePct}% cap rate`],
      ['Value at cap rate', money(r.value)],
      ['Profit', `${money(r.profit)} (${pct(r.margin)} on cost)`],
    ]);

    if (m.setbackViolations.length && y > 70) {
      text('Compliance flags', 40, y - 8, 11, true);
      y -= 24;
      for (const v of m.setbackViolations.slice(0, 4)) {
        if (y < 50) break;
        text(`• ${v}`.slice(0, 80), 48, y, 9, false, rgb(0.7, 0.15, 0.1));
        y -= 13;
      }
    }

    // Site plan on the right, true scale, north up
    const box = { x: 430, y: 70, w: 322, h: 440 };
    page.drawRectangle({ x: box.x, y: box.y, width: box.w, height: box.h, borderColor: rgb(0.8, 0.83, 0.86), borderWidth: 1, color: rgb(0.97, 0.98, 0.97) });
    text('Site plan (true scale, north up)', box.x, box.y + box.h + 10, 10, true);

    const parcel = polygonToLocalFt(project.boundary, project.centroid);
    const xs = parcel.map((pt) => pt.xFt);
    const ys = parcel.map((pt) => pt.yFt);
    const minX = Math.min(...xs);
    const minY = Math.min(...ys);
    const spanX = Math.max(...xs) - minX || 1;
    const spanY = Math.max(...ys) - minY || 1;
    const scale = Math.min((box.w - 30) / spanX, (box.h - 30) / spanY);
    const ox = box.x + (box.w - spanX * scale) / 2;
    const oy = box.y + (box.h - spanY * scale) / 2;
    const toPdf = (pt: { xFt: number; yFt: number }) => ({ x: ox + (pt.xFt - minX) * scale, y: oy + (pt.yFt - minY) * scale });

    // drawSvgPath uses a y-down coordinate system from its origin, so flip y explicitly
    const path = (pts: Array<{ x: number; y: number }>) =>
      pts.map((q, i) => `${i ? 'L' : 'M'}${q.x.toFixed(2)},${(-q.y).toFixed(2)}`).join(' ') + ' Z';
    page.drawSvgPath(path(parcel.map(toPdf)), { x: 0, y: 0, color: rgb(0.93, 0.98, 0.96), borderColor: rgb(0.06, 0.46, 0.43), borderWidth: 1.2 });

    for (const el of project.elements) {
      if (el.visible === false) continue;
      const color =
        el.type === 'lot'
          ? rgb(0.93, 0.99, 0.8)
          : el.type === 'street'
            ? rgb(0.25, 0.25, 0.28)
            : el.type === 'parking_garage'
              ? rgb(0.58, 0.64, 0.72)
              : el.category === 'building'
          ? rgb(0.15, 0.39, 0.92)
          : el.type === 'ada_stall'
            ? rgb(0.01, 0.52, 0.78)
            : el.type === 'ev_stall'
              ? rgb(0.09, 0.64, 0.29)
              : el.type === 'drive_aisle'
                ? rgb(0.2, 0.25, 0.32)
                : el.category === 'parking'
                  ? rgb(0.45, 0.47, 0.5)
                  : el.type === 'flex_plot'
                    ? rgb(0.8, 0.84, 0.88)
                    : rgb(0.35, 0.6, 0.35);
      page.drawSvgPath(path(elementCorners(el).map(toPdf)), { x: 0, y: 0, color, borderColor: rgb(1, 1, 1), borderWidth: 0.2 });
    }
    // scale bar: 100 ft
    const bar = 100 * scale;
    page.drawLine({ start: { x: box.x + 12, y: box.y + 12 }, end: { x: box.x + 12 + bar, y: box.y + 12 }, thickness: 1.5, color: INK });
    text('100 ft', box.x + 14 + bar, box.y + 9, 8, false, MUTED);

    text('Preliminary test fit for feasibility only. Verify zoning and costs locally.', 40, 40, 8, false, MUTED);
    text(`Generated ${new Date().toISOString().slice(0, 10)} · plan ${project.id.slice(0, 8)}`, 40, 28, 8, false, MUTED);
    text('plotplanner', width - 90, 28, 8, true, MUTED);

    return pdf.save();
  }
}

function section(page: PDFPage, bold: PDFFont, font: PDFFont, title: string, x: number, y: number, rows: Array<[string, string]>): number {
  page.drawText(title, { x, y, size: 11, font: bold, color: rgb(0.06, 0.46, 0.43) });
  y -= 17;
  for (const [label, value] of rows) {
    page.drawText(label, { x, y, size: 9, font: bold, color: INK });
    page.drawText(value.slice(0, 60), { x: x + 130, y, size: 9, font, color: INK });
    y -= 13;
  }
  return y - 4;
}
