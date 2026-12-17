import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IWorkTask extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: 'high' | 'medium' | 'low';
  category: string;
  dueDate: string;
  durationMinutes?: number;
  isCarriedOver: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const workTaskSchema = new Schema<IWorkTask>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    completed: { type: Boolean, default: false },
    priority: { type: String, enum: ['high', 'medium', 'low'], default: 'medium' },
    category: { type: String, default: 'Design', trim: true },
    dueDate: { type: String, required: true, index: true },
    durationMinutes: { type: Number },
    isCarriedOver: { type: Boolean, default: false },
  },
  { timestamps: true }
);

workTaskSchema.index({ userId: 1, dueDate: 1 });
workTaskSchema.index({ userId: 1, isCarriedOver: 1 });

export const WorkTask = mongoose.model<IWorkTask>('WorkTask', workTaskSchema);
