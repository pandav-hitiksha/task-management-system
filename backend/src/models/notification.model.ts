import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  NOTIFICATION_TYPE_VALUES,
  NotificationType,
} from '../constants/enums.js';

export interface INotification extends Document {
  _id: Types.ObjectId;
  recipientId: Types.ObjectId;
  actorId: Types.ObjectId | null;
  type: NotificationType;
  title: string;
  message: string;
  boardId: Types.ObjectId | null;
  taskId: Types.ObjectId | null;
  readAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    recipientId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    actorId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    type: {
      type: Number,
      enum: NOTIFICATION_TYPE_VALUES,
      required: true,
    },
    title: { type: String, required: true, trim: true, maxlength: 140 },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', default: null },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', default: null },
    readAt: { type: Date, default: null },
  },
  { timestamps: true },
);

notificationSchema.index({ recipientId: 1, readAt: 1, createdAt: -1 });

export const NotificationModel = mongoose.model<INotification>(
  'Notification',
  notificationSchema,
);
