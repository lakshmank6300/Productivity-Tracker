import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IHabit extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  name: string;
  frequency: string;
  createdAt: Date;
  updatedAt: Date;
}

const habitSchema = new Schema<IHabit>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    frequency: { type: String, default: 'Daily' },
  },
  { timestamps: true }
);

export const Habit = mongoose.model<IHabit>('Habit', habitSchema);

export interface IHabitCompletion extends Document {
  userId: Types.ObjectId;
  habitId: Types.ObjectId;
  date: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const habitCompletionSchema = new Schema<IHabitCompletion>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    habitId: { type: Schema.Types.ObjectId, ref: 'Habit', required: true, index: true },
    date: { type: String, required: true },
    completed: { type: Boolean, default: true },
  },
  { timestamps: true }
);

habitCompletionSchema.index({ userId: 1, habitId: 1, date: 1 }, { unique: true });

export const HabitCompletion = mongoose.model<IHabitCompletion>(
  'HabitCompletion',
  habitCompletionSchema
);

export interface IReminder extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  title: string;
  date?: string;
  completed: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const reminderSchema = new Schema<IReminder>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    title: { type: String, required: true, trim: true },
    date: { type: String },
    completed: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Reminder = mongoose.model<IReminder>('Reminder', reminderSchema);

export interface IPersonalRule extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  title: string;
  description?: string;
  category: 'Morning' | 'Focus & Work' | 'Health & Fitness' | 'Money' | 'Mindset';
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const personalRuleSchema = new Schema<IPersonalRule>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    title: { type: String, required: true, trim: true },
    description: { type: String },
    category: {
      type: String,
      enum: ['Morning', 'Focus & Work', 'Health & Fitness', 'Money', 'Mindset'],
      default: 'Morning',
    },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PersonalRule = mongoose.model<IPersonalRule>(
  'PersonalRule',
  personalRuleSchema
);
