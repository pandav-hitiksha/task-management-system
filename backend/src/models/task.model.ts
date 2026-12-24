import mongoose, { Schema, type Document, type Types } from 'mongoose';
import {
  TASK_PRIORITY_VALUES,
  TASK_STATUS_VALUES,
  TaskPriority,
  TaskStatus,
} from '../constants/enums.js';

export interface ITask extends Document {
  _id: Types.ObjectId;
  boardId: Types.ObjectId;
  title: string;
  description: string;
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: Date | null;
  assigneeId: Types.ObjectId | null;
  assigneeIds: Types.ObjectId[];
  position: number;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 160 },
    description: { type: String, trim: true, maxlength: 2000, default: '' },
    priority: {
      type: Number,
      enum: TASK_PRIORITY_VALUES,
      default: TaskPriority.MEDIUM,
      required: true,
    },
    status: {
      type: Number,
      enum: TASK_STATUS_VALUES,
      default: TaskStatus.TODO,
      required: true,
    },
    dueDate: { type: Date, default: null },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
    assigneeIds: { type: [{ type: Schema.Types.ObjectId, ref: 'User' }], default: [] },
    position: { type: Number, required: true, default: 1024 },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

taskSchema.index({ boardId: 1, position: 1 });
taskSchema.index({ boardId: 1, status: 1, dueDate: 1 });
taskSchema.index({ boardId: 1, priority: 1, dueDate: 1 });
// Supports bounded date-range analytics queries without full collection scans.
taskSchema.index({ boardId: 1, createdAt: -1 });
taskSchema.index({ boardId: 1, assigneeId: 1 });
taskSchema.index({ boardId: 1, assigneeIds: 1 });

export const TaskModel = mongoose.model<ITask>('Task', taskSchema);
