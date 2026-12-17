import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IScheduleItem extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  date: string;
  time: string;
  title: string;
  description?: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const scheduleItemSchema = new Schema<IScheduleItem>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    date: { type: String, required: true },
    time: { type: String, required: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

scheduleItemSchema.index({ userId: 1, date: 1, time: 1 });

export const ScheduleItem = mongoose.model<IScheduleItem>(
  'ScheduleItem',
  scheduleItemSchema
);
