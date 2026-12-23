import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { v4 as uuid } from 'uuid';
import {
  DEFAULT_SITE_PARAMS,
  DEFAULT_TYPOLOGIES,
  GeoPoint,
  GeoPolygon,
  PlanElement,
  ProjectComment,
  ProjectDocument,
  SiteParams,
  UnitTypology,
  DEAL_STATUSES,
  DEFAULT_FINANCE,
  FinanceInputs,
  PlanScheme,
  DealStatus
} from '../common/types';
import { computeMetrics, demoParcelPolygon, polygonCentroid } from '../common/geo';
import { packSitePlan } from '../packing/packing.engine';
import { PROJECT_MODEL, ProjectRecord } from './project.schema';

/** Fields a client may change through PATCH /projects/:id (never orgId/userId/_id). */
export type ProjectPatch = Partial<{
  name: string;
  address: string;
  boundary: GeoPolygon;
  centroid: GeoPoint;
  params: SiteParams;
  typologies: UnitTypology[];
  elements: PlanElement[];
  autoPlan: boolean;
  finance: FinanceInputs;
  schemes: PlanScheme[];
  status: DealStatus;
}>;

/** Saved schemes include whole layouts, so keep the list bounded. */
export const MAX_SCHEMES = 12;

const PATCHABLE_KEYS: Array<keyof ProjectPatch> = [
  'name',
  'address',
  'boundary',
  'centroid',
  'params',
  'typologies',
  'elements',
  'autoPlan',
  'finance',
  'schemes',
  'status',
];

function toDocument(record: ProjectRecord): ProjectDocument {
  const { _id, createdAt, updatedAt, ...rest } = record;
  return {
    ...rest,
    id: _id,
    createdAt: new Date(createdAt).toISOString(),
    updatedAt: new Date(updatedAt).toISOString(),
  };
}

/**
 * Every read and write is filtered by orgId, so a user can only ever touch
 * projects in their own workspace — even if they guess another project's id.
 */
@Injectable()
export class ProjectsService {
  constructor(
    @InjectModel(PROJECT_MODEL) private readonly projects: Model<ProjectRecord>,
  ) {}

  async list(orgId: string, userId?: string): Promise<ProjectDocument[]> {
    const filter = userId ? { orgId, userId } : { orgId };
    const records = await this.projects
      .find(filter)
      // Saved schemes and comments can be large and the list view never shows them
      .select('-schemes -comments')
      .sort({ updatedAt: -1 })
      .lean<ProjectRecord[]>();
    return records.map(toDocument);
  }

  async get(id: string, orgId: string): Promise<ProjectDocument> {
    const record = await this.projects.findOne({ _id: id, orgId }).lean<ProjectRecord>();
    if (!record) throw new NotFoundException('Project not found');
    return toDocument(record);
  }

  async create(input: {
    orgId: string;
    userId: string;
    name: string;
    address?: string;
    boundary?: GeoPolygon;
    centroid?: GeoPoint;
    params?: SiteParams;
    typologies?: UnitTypology[];
    elements?: PlanElement[];
    autoPlan?: boolean;
    finance?: FinanceInputs;
  }): Promise<ProjectDocument> {
    const centroid =
      input.centroid ||
      (input.boundary
        ? polygonCentroid(input.boundary)
        : { lat: 30.2672, lng: -97.7431 });
    const boundary = input.boundary || demoParcelPolygon(centroid);
    const params = { ...DEFAULT_SITE_PARAMS, ...(input.params || {}) };
    const typologies = input.typologies || DEFAULT_TYPOLOGIES.map((t) => ({ ...t }));
    const elements = input.elements || [];
    const created = await this.projects.create({
      _id: uuid(),
      orgId: input.orgId,
      userId: input.userId,
      name: input.name,
      address: input.address,
      boundary,
      centroid,
      params,
      typologies,
      elements,
      autoPlan: input.autoPlan ?? true,
      finance: { ...DEFAULT_FINANCE, ...(input.finance || {}) },
      schemes: [],
      status: 'active',
      metrics: computeMetrics(boundary, centroid, elements, params, typologies),
      comments: [],
    });
    return toDocument(created.toObject());
  }

  /** A fully planned demo parcel for brand-new accounts. */
  async createSample(orgId: string, userId: string): Promise<ProjectDocument> {
    const centroid: GeoPoint = { lat: 30.2672, lng: -97.7431 };
    const boundary = demoParcelPolygon(centroid, 360, 260);
    const params = { ...DEFAULT_SITE_PARAMS };
    const typologies = DEFAULT_TYPOLOGIES.map((t) => ({ ...t }));
    const elements = packSitePlan({ boundary, centroid, params, typologies });
    return this.create({
      orgId,
      userId,
      name: 'Sample — East Austin townhomes',
      address: 'Austin, TX (sample parcel)',
      boundary,
      centroid,
      params,
      typologies,
      elements,
    });
  }

  async update(id: string, orgId: string, patch: ProjectPatch): Promise<ProjectDocument> {
    const existing = await this.get(id, orgId);
    if (patch.status !== undefined && !DEAL_STATUSES.includes(patch.status)) {
      throw new BadRequestException(`status must be one of: ${DEAL_STATUSES.join(', ')}`);
    }
    if (patch.schemes !== undefined && (!Array.isArray(patch.schemes) || patch.schemes.length > MAX_SCHEMES)) {
      throw new BadRequestException(`A plan can keep at most ${MAX_SCHEMES} saved schemes`);
    }

    const $set: Record<string, unknown> = {};
    for (const key of PATCHABLE_KEYS) {
      if (patch[key] !== undefined) $set[key] = patch[key];
    }

    if (patch.elements || patch.params || patch.typologies || patch.boundary) {
      const next = { ...existing, ...$set } as ProjectDocument;
      $set.metrics = computeMetrics(
        next.boundary,
        next.centroid,
        next.elements,
        next.params,
        next.typologies,
      );
    }

    const record = await this.projects
      .findOneAndUpdate({ _id: id, orgId }, { $set }, { new: true })
      .lean<ProjectRecord>();
    if (!record) throw new NotFoundException('Project not found');
    return toDocument(record);
  }

  async remove(id: string, orgId: string): Promise<void> {
    const res = await this.projects.deleteOne({ _id: id, orgId });
    if (res.deletedCount === 0) throw new NotFoundException('Project not found');
  }

  async addComment(
    id: string,
    orgId: string,
    comment: Omit<ProjectComment, 'id' | 'createdAt'>,
  ): Promise<ProjectDocument> {
    const nextComment: ProjectComment = {
      ...comment,
      id: uuid(),
      createdAt: new Date().toISOString(),
    };
    // $push is atomic, so concurrent commenters don't overwrite each other
    const record = await this.projects
      .findOneAndUpdate({ _id: id, orgId }, { $push: { comments: nextComment } }, { new: true })
      .lean<ProjectRecord>();
    if (!record) throw new NotFoundException('Project not found');
    return toDocument(record);
  }
}
