import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ITaskComment extends Document {
  _id: Types.ObjectId;
  taskId: Types.ObjectId;
  boardId: Types.ObjectId;
  authorId: Types.ObjectId;
  body: string;
  createdAt: Date;
  updatedAt: Date;
}

const taskCommentSchema = new Schema<ITaskComment>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    boardId: { type: Schema.Types.ObjectId, ref: 'Board', required: true, index: true },
    authorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true, maxlength: 1500 },
  },
  { timestamps: true },
);

taskCommentSchema.index({ taskId: 1, createdAt: 1 });

export const TaskCommentModel = mongoose.model<ITaskComment>(
  'TaskComment',
  taskCommentSchema,
);
