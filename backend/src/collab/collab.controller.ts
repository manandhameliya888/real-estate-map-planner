import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ProjectsService } from '../projects/projects.service';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../auth/jwt-auth.guard';

/**
 * Collaboration + CRM integration surface (stubs with working endpoints).
 */
@Controller('api/v1')
export class CollabController {
  constructor(private readonly projects: ProjectsService) {}

  @Get('health')
  health() {
    return { ok: true, service: 'plotplanner', version: '0.2.0' };
  }

  /** Brokerage CRM: list projects for the caller's workspace */
  @Get('crm/projects')
  @UseGuards(JwtAuthGuard)
  async crmProjects(@CurrentUser() user: AuthUser) {
    const projects = await this.projects.list(user.orgId);
    return {
      orgId: user.orgId,
      projects: projects.map((p) => ({
        id: p.id,
        name: p.name,
        address: p.address,
        unitCount: p.metrics.unitCount,
        parkingRatio: p.metrics.parkingRatio,
        updatedAt: p.updatedAt,
      })),
    };
  }

  @Get('crm/projects/:id')
  @UseGuards(JwtAuthGuard)
  async crmProject(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    const p = await this.projects.get(id, user.orgId);
    return {
      id: p.id,
      name: p.name,
      address: p.address,
      metrics: p.metrics,
      params: p.params,
      unitMix: p.metrics.unitMix,
      dealReady: p.metrics.setbackViolations.length === 0,
    };
  }

  @Post('projects/:id/comments')
  @UseGuards(JwtAuthGuard)
  comment(
    @CurrentUser() user: AuthUser,
    @Param('id') id: string,
    @Body() body: { body: string; elementId?: string },
  ) {
    return this.projects.addComment(id, user.orgId, {
      userId: user.userId,
      userName: user.name,
      body: String(body.body ?? '').slice(0, 2000),
      elementId: body.elementId,
    });
  }

  @Get('white-label/config')
  @UseGuards(JwtAuthGuard)
  whiteLabel(@CurrentUser() user: AuthUser) {
    return {
      orgId: user.orgId,
      brandName: 'PlotPlanner',
      primaryColor: '#0f766e',
      logoUrl: null,
      features: {
        aiLayout: true,
        gisImport: true,
        crmExport: true,
        multiUserComments: true,
      },
    };
  }
}
