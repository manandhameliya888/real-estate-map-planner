import { Controller, Get, Param, Query } from '@nestjs/common';

export type ZoningPreset = {
  id: string;
  jurisdiction: string;
  district: string;
  frontSetbackFt: number;
  sideSetbackFt: number;
  rearSetbackFt: number;
  maxStories: number;
  maxLotCoveragePct: number;
  maxFar: number;
  parkingStallsPerUnit: number;
  notes: string[];
};

const PRESETS: ZoningPreset[] = [
  {
    id: 'austin-mf2',
    jurisdiction: 'Austin, TX',
    district: 'MF-2',
    frontSetbackFt: 25,
    sideSetbackFt: 5,
    rearSetbackFt: 10,
    maxStories: 2,
    maxLotCoveragePct: 50,
    maxFar: 0.7,
    parkingStallsPerUnit: 1.5,
    notes: ['Multifamily low density', 'Demo preset — verify with city code'],
  },
  {
    id: 'austin-mf3',
    jurisdiction: 'Austin, TX',
    district: 'MF-3',
    frontSetbackFt: 25,
    sideSetbackFt: 5,
    rearSetbackFt: 10,
    maxStories: 3,
    maxLotCoveragePct: 55,
    maxFar: 1.0,
    parkingStallsPerUnit: 1.5,
    notes: ['Multifamily medium density'],
  },
  {
    id: 'austin-mf4',
    jurisdiction: 'Austin, TX',
    district: 'MF-4',
    frontSetbackFt: 25,
    sideSetbackFt: 5,
    rearSetbackFt: 10,
    maxStories: 4,
    maxLotCoveragePct: 60,
    maxFar: 1.2,
    parkingStallsPerUnit: 1.25,
    notes: ['Higher density multifamily'],
  },
  {
    id: 'denver-r-mu-20',
    jurisdiction: 'Denver, CO',
    district: 'R-MU-20',
    frontSetbackFt: 20,
    sideSetbackFt: 7.5,
    rearSetbackFt: 20,
    maxStories: 3,
    maxLotCoveragePct: 60,
    maxFar: 1.5,
    parkingStallsPerUnit: 1.0,
    notes: ['Residential mixed use'],
  },
  {
    id: 'seattle-lr2',
    jurisdiction: 'Seattle, WA',
    district: 'LR2',
    frontSetbackFt: 15,
    sideSetbackFt: 5,
    rearSetbackFt: 15,
    maxStories: 3,
    maxLotCoveragePct: 50,
    maxFar: 1.3,
    parkingStallsPerUnit: 1.0,
    notes: ['Lowrise 2'],
  },
];

@Controller('zoning')
export class ZoningController {
  @Get('presets')
  list(@Query('jurisdiction') jurisdiction?: string) {
    if (!jurisdiction) return PRESETS;
    const q = jurisdiction.toLowerCase();
    return PRESETS.filter((p) => p.jurisdiction.toLowerCase().includes(q));
  }

  @Get('presets/:id')
  get(@Param('id') id: string) {
    return PRESETS.find((p) => p.id === id) || null;
  }
}
