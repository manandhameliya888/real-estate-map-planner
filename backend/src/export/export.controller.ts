import { Controller, Get, Param, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ExportService } from './export.service';
import { ProjectsService } from '../projects/projects.service';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('export')
@UseGuards(JwtAuthGuard)
export class ExportController {
  constructor(
    private readonly exportService: ExportService,
    private readonly projects: ProjectsService,
  ) {}

  @Get(':projectId/pdf')
  async pdf(
    @CurrentUser() user: AuthUser,
    @Param('projectId') projectId: string,
    @Res() res: Response,
  ) {
    const project = await this.projects.get(projectId, user.orgId);
    const bytes = await this.exportService.buildDealSheetPdf(project);
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="plotplanner-${projectId}.pdf"`,
    );
    res.send(Buffer.from(bytes));
  }
}
