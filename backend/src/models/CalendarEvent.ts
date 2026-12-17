import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface ICalendarEvent extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  title: string;
  date: string;
  time?: string;
  description?: string;
  color: 'blue' | 'purple' | 'green' | 'orange' | 'pink';
  highlight?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const calendarEventSchema = new Schema<ICalendarEvent>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    title: { type: String, required: true, trim: true },
    date: { type: String, required: true },
    time: { type: String },
    description: { type: String, trim: true },
    color: {
      type: String,
      enum: ['blue', 'purple', 'green', 'orange', 'pink'],
      default: 'blue',
    },
    highlight: { type: Boolean, default: false },
  },
  { timestamps: true }
);

calendarEventSchema.index({ userId: 1, date: 1 });

export const CalendarEvent = mongoose.model<ICalendarEvent>(
  'CalendarEvent',
  calendarEventSchema
);
