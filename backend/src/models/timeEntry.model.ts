import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ITimeEntry extends Document {
  _id: Types.ObjectId;
  taskId: Types.ObjectId;
  boardId: Types.ObjectId;
  userId: Types.ObjectId;
  startedAt: Date;
  endedAt: Date | null;
  durationSeconds: number;
  note: string;
  createdAt: Date;
  updatedAt: Date;
}

const timeEntrySchema = new Schema<ITimeEntry>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startedAt: { type: Date, required: true, default: Date.now },
    endedAt: { type: Date, default: null },
    durationSeconds: { type: Number, required: true, default: 0, min: 0 },
    note: { type: String, trim: true, maxlength: 240, default: '' },
  },
  { timestamps: true },
);

timeEntrySchema.index({ taskId: 1, startedAt: -1 });
timeEntrySchema.index({ boardId: 1, startedAt: -1 });
timeEntrySchema.index({ userId: 1, endedAt: 1 });

export const TimeEntryModel = mongoose.model<ITimeEntry>('TimeEntry', timeEntrySchema);
