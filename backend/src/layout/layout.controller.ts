import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { IsArray, IsObject, IsOptional, IsNumber, IsBoolean } from 'class-validator';
import { LayoutService } from './layout.service';
import { packSitePlan } from '../packing/packing.engine';
import {
  GeoPoint,
  GeoPolygon,
  SiteParams,
  UnitTypology,
} from '../common/types';
import { computeMetrics } from '../common/geo';

class GenerateDto {
  @IsObject()
  boundary: GeoPolygon;

  @IsObject()
  centroid: GeoPoint;

  @IsObject()
  params: SiteParams;

  @IsArray()
  typologies: UnitTypology[];

  @IsOptional()
  @IsNumber()
  targetUnits?: number;

  @IsOptional()
  @IsBoolean()
  useAi?: boolean;
}

@Controller('layout')
@UseGuards(JwtAuthGuard)
export class LayoutController {
  constructor(private readonly layout: LayoutService) {}

  @Post('generate')
  async generate(@Body() body: GenerateDto) {
    const { proposal, source } = await this.layout.proposeLayout(body);
    const elements = packSitePlan({
      boundary: body.boundary,
      centroid: body.centroid,
      params: body.params,
      typologies: body.typologies,
      proposal,
      targetUnits: body.targetUnits,
    });
    const metrics = computeMetrics(
      body.boundary,
      body.centroid,
      elements,
      body.params,
      body.typologies,
    );
    return { elements, metrics, proposal, source };
  }

  @Post('pack')
  pack(@Body() body: GenerateDto) {
    const elements = packSitePlan({
      boundary: body.boundary,
      centroid: body.centroid,
      params: body.params,
      typologies: body.typologies,
      proposal: null,
      targetUnits: body.targetUnits,
    });
    const metrics = computeMetrics(
      body.boundary,
      body.centroid,
      elements,
      body.params,
      body.typologies,
    );
    return { elements, metrics, source: 'deterministic' };
  }
}
