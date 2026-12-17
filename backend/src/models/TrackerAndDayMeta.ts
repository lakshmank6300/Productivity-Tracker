import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IDailyTracker extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  name: string;
  completedDates: Record<string, boolean>;
  createdAt: Date;
  updatedAt: Date;
}

const dailyTrackerSchema = new Schema<IDailyTracker>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    completedDates: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const DailyTracker = mongoose.model<IDailyTracker>(
  'DailyTracker',
  dailyTrackerSchema
);

export interface IDayMeta extends Document {
  userId: Types.ObjectId;
  date: string;
  title?: string;
  waterGlasses: number;
  waterGoal: number;
  mood?: 'low' | 'okay' | 'good' | 'happy' | 'great';
  steps?: number;
  selfCareDayTitle?: string;
  createdAt: Date;
  updatedAt: Date;
}

const dayMetaSchema = new Schema<IDayMeta>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    date: { type: String, required: true },
    title: { type: String },
    waterGlasses: { type: Number, default: 0 },
    waterGoal: { type: Number, default: 8 },
    mood: { type: String, enum: ['low', 'okay', 'good', 'happy', 'great'] },
    steps: { type: Number, default: 0 },
    selfCareDayTitle: { type: String },
  },
  { timestamps: true }
);

dayMetaSchema.index({ userId: 1, date: 1 }, { unique: true });

export const DayMeta = mongoose.model<IDayMeta>('DayMeta', dayMetaSchema);
