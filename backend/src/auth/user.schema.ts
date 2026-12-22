import { Schema } from 'mongoose';

export const USER_MODEL = 'User';

export type UserRecord = {
  _id: string;
  email: string;
  name: string;
  passwordHash: string;
  /** Personal workspace for now; becomes a shared team org when teams ship. */
  orgId: string;
  plan: 'free';
  createdAt: Date;
  updatedAt: Date;
};

export const UserSchema = new Schema(
  {
    _id: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    passwordHash: { type: String, required: true },
    orgId: { type: String, required: true, index: true },
    plan: { type: String, enum: ['free'], default: 'free' },
  },
  { collection: 'users', timestamps: true, versionKey: false },
);
