import mongoose, { Schema, type Document, type Types } from 'mongoose';
import { BOARD_COLORS } from '../constants/enums.js';

export interface IBoard extends Document {
  _id: Types.ObjectId;
  name: string;
  description: string;
  color: string;
  ownerId: Types.ObjectId;
  position: number;
  createdAt: Date;
  updatedAt: Date;
}

const boardSchema = new Schema<IBoard>(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 400, default: '' },
    color: { type: String, enum: BOARD_COLORS, default: BOARD_COLORS[0] },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    position: { type: Number, required: true, default: 1024 },
  },
  { timestamps: true },
);

boardSchema.index({ ownerId: 1, position: 1 });

export const BoardModel = mongoose.model<IBoard>('Board', boardSchema);
