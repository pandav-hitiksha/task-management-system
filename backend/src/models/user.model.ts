import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { TEAM_ROLE_VALUES, TeamRole } from '../constants/enums.js';

export interface IUser extends Document {
  _id: Types.ObjectId;
  name: string;
  email: string;
  passwordHash: string;
  teamRole: TeamRole;
  avatarUrl: string | null;
  avatarPublicId: string | null;
  passwordChangedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
    },
    passwordHash: { type: String, required: true, select: false },
    teamRole: {
      type: Number,
      enum: TEAM_ROLE_VALUES,
      default: TeamRole.FULLSTACK_ENGINEER,
    },
    avatarUrl: { type: String, default: null },
    avatarPublicId: { type: String, default: null, select: false },
    passwordChangedAt: { type: Date, default: null },
  },
  { timestamps: true },
);

export const UserModel = mongoose.model<IUser>('User', userSchema);
