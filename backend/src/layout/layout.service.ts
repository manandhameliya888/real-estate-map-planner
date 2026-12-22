import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Anthropic from '@anthropic-ai/sdk';
import {
  GeoPoint,
  GeoPolygon,
  LayoutProposal,
  SiteParams,
  UnitTypology,
} from '../common/types';
import { boundingBox, insetBounds, polygonToLocalFt } from '../common/geo';

type Effort = 'low' | 'medium' | 'high' | 'xhigh' | 'max';

const rect = {
  xFt: { type: 'number' },
  yFt: { type: 'number' },
  widthFt: { type: 'number' },
  depthFt: { type: 'number' },
};

/** JSON schema the model's answer must match (structured outputs). */
const LAYOUT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['buildingZones', 'parkingZones', 'flexSuggestions', 'notes'],
  properties: {
    buildingZones: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [...Object.keys(rect), 'rotationDeg', 'preferredTypologyIds'],
        properties: {
          ...rect,
          rotationDeg: { type: 'number' },
          preferredTypologyIds: { type: 'array', items: { type: 'string' } },
        },
      },
    },
    parkingZones: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [...Object.keys(rect), 'rotationDeg'],
        properties: { ...rect, rotationDeg: { type: 'number' } },
      },
    },
    flexSuggestions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [...Object.keys(rect), 'suggestedUse', 'reason'],
        properties: {
          ...rect,
          suggestedUse: {
            type: 'string',
            enum: [
              'landscaping',
              'retention',
              'guest_parking',
              'dumpster',
              'custom_unit',
              'manual_review',
            ],
          },
          reason: { type: 'string' },
        },
      },
    },
    notes: { type: 'array', items: { type: 'string' } },
  },
};

@Injectable()
export class LayoutService {
  private readonly logger = new Logger(LayoutService.name);
  private client: Anthropic | null = null;
  private readonly model: string;
  private readonly effort: Effort;

  constructor(private readonly config: ConfigService) {
    const key = this.config.get<string>('ANTHROPIC_API_KEY');
    this.model = this.config.get<string>('ANTHROPIC_MODEL') || 'claude-opus-5-5';
    this.effort = (this.config.get<string>('ANTHROPIC_EFFORT') || 'medium') as Effort;
    if (key) {
      this.client = new Anthropic({ apiKey: key });
      this.logger.log(`AI layout enabled (${this.model})`);
    } else {
      this.logger.log('ANTHROPIC_API_KEY not set — AI layout disabled, using heuristic layouts');
    }
  }

  async proposeLayout(input: {
    boundary: GeoPolygon;
    centroid: GeoPoint;
    params: SiteParams;
    typologies: UnitTypology[];
  }): Promise<{ proposal: LayoutProposal; source: 'claude' | 'heuristic' }> {
    if (this.client) {
      try {
        const proposal = await this.proposeWithClaude(input);
        return { proposal, source: 'claude' };
      } catch (err) {
        this.logger.warn(`Claude layout failed, falling back: ${err}`);
      }
    }
    return { proposal: this.heuristicProposal(input), source: 'heuristic' };
  }

  private heuristicProposal(input: {
    boundary: GeoPolygon;
    centroid: GeoPoint;
    params: SiteParams;
    typologies: UnitTypology[];
  }): LayoutProposal {
    const local = polygonToLocalFt(input.boundary, input.centroid);
    const box = boundingBox(local);
    const buildable = insetBounds(
      box,
      input.params.frontSetbackFt,
      input.params.sideSetbackFt,
      input.params.rearSetbackFt,
    );
    const w = buildable.maxX - buildable.minX;
    const d = buildable.maxY - buildable.minY;
    return {
      buildingZones: [
        {
          xFt: buildable.minX + 6,
          yFt: buildable.minY + d * 0.4,
          widthFt: w - 12,
          depthFt: d * 0.55,
          rotationDeg: 0,
          preferredTypologyIds: input.typologies.map((t) => t.id),
        },
      ],
      parkingZones: [
        {
          xFt: buildable.minX + 6,
          yFt: buildable.minY + 6,
          widthFt: w - 12,
          depthFt: d * 0.32,
          rotationDeg: 0,
        },
      ],
      flexSuggestions: [
        {
          xFt: buildable.maxX - 40,
          yFt: buildable.maxY - 40,
          widthFt: 24,
          depthFt: 24,
          suggestedUse: 'landscaping',
          reason: 'Corner leftover likely too small for another unit',
        },
      ],
      notes: [
        'Heuristic layout: buildings north, parking south, flex at corners',
        'Replace with Claude proposal when ANTHROPIC_API_KEY is set',
      ],
    };
  }

  private async proposeWithClaude(input: {
    boundary: GeoPolygon;
    centroid: GeoPoint;
    params: SiteParams;
    typologies: UnitTypology[];
  }): Promise<LayoutProposal> {
    const local = polygonToLocalFt(input.boundary, input.centroid);
    const box = boundingBox(local);
    const buildable = insetBounds(
      box,
      input.params.frontSetbackFt,
      input.params.sideSetbackFt,
      input.params.rearSetbackFt,
    );

    const msg = await this.client!.beta.messages.create({
      model: this.model,
      max_tokens: 16000,
      output_config: {
        effort: this.effort,
        format: { type: 'json_schema', schema: LAYOUT_SCHEMA },
      },
      // If a safety classifier declines, the API retries on a fallback model in the same call.
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: [{ model: 'claude-opus-4-8' }],
      messages: [
        {
          role: 'user',
          content: `Propose a multifamily site layout in local feet coords.
Buildable envelope: ${JSON.stringify(buildable)}
Site params: ${JSON.stringify(input.params)}
Fixed-size unit typologies (DO NOT resize): ${JSON.stringify(input.typologies)}
Parcel local polygon: ${JSON.stringify(local)}
Place buildings, parking, and suggest flex treatments for leftover irregular areas.
Coordinates are feet relative to site centroid. Stay inside the buildable envelope.`,
        },
      ],
    });

    if (msg.stop_reason === 'refusal') {
      throw new Error(`Claude declined: ${msg.stop_details?.category ?? 'unknown'}`);
    }
    if (msg.stop_reason === 'max_tokens') {
      throw new Error('Claude response truncated at max_tokens');
    }
    const text = msg.content.find((c) => c.type === 'text');
    if (!text || text.type !== 'text') {
      throw new Error('No text response from Claude');
    }
    return JSON.parse(text.text) as LayoutProposal;
  }
}
