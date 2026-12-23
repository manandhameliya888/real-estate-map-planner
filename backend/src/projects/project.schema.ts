import { Schema } from 'mongoose';
import { ProjectDocument } from '../common/types';

export const PROJECT_MODEL = 'Project';

/** Shape stored in MongoDB: the API's `id` is the document `_id`; timestamps are Dates. */
export type ProjectRecord = Omit<ProjectDocument, 'id' | 'createdAt' | 'updatedAt'> & {
  _id: string;
  createdAt: Date;
  updatedAt: Date;
};

// Untyped on purpose: Mongoose's strict generics reject arrays of Mixed. The service
// injects Model<ProjectRecord>, so queries are still typed.
export const ProjectSchema = new Schema(
  {
    _id: { type: String, required: true },
    orgId: { type: String, required: true },
    userId: { type: String, required: true },
    name: { type: String, required: true },
    address: { type: String },
    // GeoJSON polygon, [lng, lat] rings
    boundary: {
      type: { type: String, enum: ['Polygon'], required: true },
      coordinates: { type: [[[Number]]], required: true },
    },
    centroid: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    // Nested editor data is stored as-is; its shape is defined in common/types.ts
    params: { type: Schema.Types.Mixed, required: true },
    typologies: { type: [Schema.Types.Mixed], default: [] },
    elements: { type: [Schema.Types.Mixed], default: [] },
    metrics: { type: Schema.Types.Mixed, required: true },
    autoPlan: { type: Boolean },
    finance: { type: Schema.Types.Mixed },
    schemes: { type: [Schema.Types.Mixed], default: [] },
    status: { type: String, enum: ['active', 'paused', 'won', 'lost', 'completed'], default: 'active' },
    comments: { type: [Schema.Types.Mixed], default: [] },
  },
  {
    collection: 'projects',
    timestamps: true, // createdAt / updatedAt maintained by Mongoose
    versionKey: false,
    minimize: false, // keep empty objects such as metrics.unitMix = {}
  },
);

ProjectSchema.index({ orgId: 1, userId: 1, updatedAt: -1 });
