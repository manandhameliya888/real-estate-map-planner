import { Injectable } from '@nestjs/common';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { ProjectDocument } from '../common/types';

@Injectable()
export class ExportService {
  async buildDealSheetPdf(project: ProjectDocument): Promise<Uint8Array> {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([792, 612]); // landscape letter
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const { width, height } = page.getSize();

    const drawText = (
      text: string,
      x: number,
      y: number,
      size = 11,
      useBold = false,
    ) => {
      page.drawText(text, {
        x,
        y,
        size,
        font: useBold ? bold : font,
        color: rgb(0.1, 0.12, 0.15),
      });
    };

    drawText('PlotPlanner — Deal Summary Sheet', 40, height - 40, 18, true);
    drawText(project.name, 40, height - 64, 14, true);
    if (project.address) drawText(project.address, 40, height - 82, 11);

    const m = project.metrics;
    const rows: Array<[string, string]> = [
      ['Site area', `${Math.round(m.siteAreaSqFt).toLocaleString()} sq ft`],
      ['Buildable area', `${Math.round(m.buildableAreaSqFt).toLocaleString()} sq ft`],
      ['Unit count', String(m.unitCount)],
      ['GFA', `${Math.round(m.gfaSqFt).toLocaleString()} sq ft`],
      ['Parking stalls', String(m.parkingStalls)],
      ['ADA stalls', String(m.adaStalls)],
      ['Parking ratio', m.parkingRatio.toFixed(2)],
      ['Lot coverage', `${m.lotCoveragePct.toFixed(1)}%`],
      ['FAR', m.far.toFixed(2)],
      ['Flex plots', String(m.flexPlotCount)],
      ['Zoning', project.params.zoningDistrict],
      [
        'Setbacks (F/S/R)',
        `${project.params.frontSetbackFt}/${project.params.sideSetbackFt}/${project.params.rearSetbackFt} ft`,
      ],
    ];

    let y = height - 120;
    for (const [label, value] of rows) {
      drawText(label, 40, y, 11, true);
      drawText(value, 220, y, 11);
      y -= 18;
    }

    drawText('Unit mix', 40, y - 10, 12, true);
    y -= 30;
    for (const [key, count] of Object.entries(m.unitMix)) {
      drawText(`${key}: ${count}`, 50, y, 11);
      y -= 16;
    }

    if (m.setbackViolations.length) {
      y -= 10;
      drawText('Compliance flags', 40, y, 12, true);
      y -= 20;
      for (const v of m.setbackViolations.slice(0, 6)) {
        page.drawText(`• ${v}`.slice(0, 90), {
          x: 50,
          y,
          size: 10,
          font,
          color: rgb(0.7, 0.15, 0.1),
        });
        y -= 14;
      }
    }

    // Simple plan schematic on right
    const planX = 430;
    const planY = 80;
    const planW = 320;
    const planH = 400;
    page.drawRectangle({
      x: planX,
      y: planY,
      width: planW,
      height: planH,
      borderColor: rgb(0.2, 0.25, 0.3),
      borderWidth: 1,
      color: rgb(0.96, 0.97, 0.95),
    });
    drawText('Site plan schematic (true-scale relative)', planX, planY + planH + 12, 10, true);

    const xs = project.elements.map((e) => e.xFt);
    const ys = project.elements.map((e) => e.yFt);
    const maxX = Math.max(...xs.map((x, i) => x + project.elements[i].widthFt), 1);
    const minX = Math.min(...xs, 0);
    const maxY = Math.max(...ys.map((y, i) => y + project.elements[i].depthFt), 1);
    const minY = Math.min(...ys, 0);
    const spanX = maxX - minX || 1;
    const spanY = maxY - minY || 1;
    const scale = Math.min(planW / spanX, planH / spanY) * 0.85;

    for (const el of project.elements) {
      if (el.visible === false) continue;
      const color =
        el.category === 'building'
          ? rgb(0.2, 0.35, 0.55)
          : el.category === 'parking'
            ? rgb(0.45, 0.45, 0.48)
            : el.type === 'flex_plot'
              ? rgb(0.35, 0.55, 0.35)
              : rgb(0.55, 0.5, 0.35);
      const px = planX + 20 + (el.xFt - minX) * scale;
      const py = planY + 20 + (el.yFt - minY) * scale;
      page.drawRectangle({
        x: px,
        y: py,
        width: Math.max(2, el.widthFt * scale),
        height: Math.max(2, el.depthFt * scale),
        color,
        borderWidth: 0,
      });
    }

    drawText(`Generated ${new Date().toISOString()}`, 40, 28, 9);
    drawText(`Project ID: ${project.id}`, width - 260, 28, 9);

    return pdf.save();
  }
}
