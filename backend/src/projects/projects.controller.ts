import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProjectPatch, ProjectsService } from './projects.service';
import { GeoPoint, GeoPolygon, SiteParams, FinanceInputs, UnitTypology } from '../common/types';
import { AuthUser, CurrentUser, JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('projects')
@UseGuards(JwtAuthGuard)
export class ProjectsController {
  constructor(private readonly projects: ProjectsService) {}

  @Get()
  list(@CurrentUser() user: AuthUser, @Query('mine') mine?: string) {
    return this.projects.list(user.orgId, mine === '1' ? user.userId : undefined);
  }

  @Get(':id')
  get(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.projects.get(id, user.orgId);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Body()
    body: {
      name: string;
      address?: string;
      boundary?: GeoPolygon;
      centroid?: GeoPoint;
      params?: SiteParams;
      typologies?: UnitTypology[];
      finance?: FinanceInputs;
    },
  ) {
    return this.projects.create({
      name: body.name || 'Untitled plan',
      address: body.address,
      boundary: body.boundary,
      centroid: body.centroid,
      params: body.params,
      typologies: body.typologies,
      finance: body.finance,
      orgId: user.orgId,
      userId: user.userId,
    });
  }

  @Patch(':id')
  update(@CurrentUser() user: AuthUser, @Param('id') id: string, @Body() body: ProjectPatch) {
    return this.projects.update(id, user.orgId, body);
  }

  @Delete(':id')
  async remove(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    await this.projects.remove(id, user.orgId);
    return { ok: true };
  }

  @Post(':id/comments')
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
}
