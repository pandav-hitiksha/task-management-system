import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  BOARD_PERMISSION_VALUES,
  BoardPermission,
  BoardRole,
  ROLE_DEFAULT_PERMISSIONS,
} from '../constants/enums.js';

export interface IBoardMember extends Document {
  _id: Types.ObjectId;
  boardId: Types.ObjectId;
  userId: Types.ObjectId;
  role: typeof BoardRole.READ | typeof BoardRole.WRITE;
  permissions: BoardPermission[];
  invitedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const boardMemberSchema = new Schema<IBoardMember>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    // Owner stays immutable on Board.ownerId; collaborators hold READ(1) or WRITE(2) + granular permissions.
    role: {
      type: Number,
      enum: [BoardRole.READ, BoardRole.WRITE],
      default: BoardRole.READ,
      required: true,
    },
    permissions: {
      type: [Number],
      enum: BOARD_PERMISSION_VALUES,
      default: () => [...ROLE_DEFAULT_PERMISSIONS[BoardRole.READ]],
      required: true,
    },
    invitedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

boardMemberSchema.index({ boardId: 1, userId: 1 }, { unique: true });

export const BoardMemberModel = mongoose.model<IBoardMember>(
  'BoardMember',
  boardMemberSchema,
);
