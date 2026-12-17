import mongoose, { Schema, type Document, type Types } from 'mongoose';

export interface IFitnessRoutine extends Document {
  userId: Types.ObjectId;
  weekday: number; // 0..6
  muscleGroup: string;
  category: 'Strength' | 'Cardio' | 'Yoga' | 'HIIT' | 'Sports';
  isRestDay: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const fitnessRoutineSchema = new Schema<IFitnessRoutine>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    weekday: { type: Number, required: true, min: 0, max: 6 },
    muscleGroup: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Strength', 'Cardio', 'Yoga', 'HIIT', 'Sports'],
      default: 'Strength',
    },
    isRestDay: { type: Boolean, default: false },
  },
  { timestamps: true }
);

fitnessRoutineSchema.index({ userId: 1, weekday: 1 }, { unique: true });

export const FitnessRoutine = mongoose.model<IFitnessRoutine>(
  'FitnessRoutine',
  fitnessRoutineSchema
);

export interface IWorkoutSchedule extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  weight?: string;
  restSeconds?: number;
  notes?: string;
  order: number;
  recurrenceType: 'daily' | 'weekly' | 'custom-days';
  weekdays: number[];
  intervalWeeks: number;
  intervalDays?: number;
  anchorDate: string;
  createdAt: Date;
  updatedAt: Date;
}

const workoutScheduleSchema = new Schema<IWorkoutSchedule>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    name: { type: String, required: true, trim: true },
    muscleGroup: { type: String, required: true, trim: true },
    sets: { type: Number, default: 3 },
    reps: { type: String, default: '10' },
    weight: { type: String },
    restSeconds: { type: Number },
    notes: { type: String },
    order: { type: Number, default: 1 },
    recurrenceType: {
      type: String,
      enum: ['daily', 'weekly', 'custom-days'],
      default: 'weekly',
    },
    weekdays: { type: [Number], default: [1] },
    intervalWeeks: { type: Number, default: 1, min: 1 },
    intervalDays: { type: Number, min: 1 },
    anchorDate: { type: String, required: true },
  },
  { timestamps: true }
);

workoutScheduleSchema.index({ userId: 1, order: 1 });

export const WorkoutSchedule = mongoose.model<IWorkoutSchedule>(
  'WorkoutSchedule',
  workoutScheduleSchema
);

export interface ICompletedExerciseSnapshot {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  weight?: string;
  completed: boolean;
}

export interface IWorkoutRecord extends Document {
  userId: Types.ObjectId;
  clientId?: string;
  date: string;
  activity: string;
  muscleGroup?: string;
  category: 'Strength' | 'Cardio' | 'Yoga' | 'HIIT' | 'Sports';
  time: string;
  durationMinutes: number;
  notes?: string;
  completed: boolean;
  status?: 'completed' | 'skipped' | 'missed' | 'rescheduled';
  rescheduledFrom?: string;
  exercisesSnapshot?: ICompletedExerciseSnapshot[];
  createdAt: Date;
  updatedAt: Date;
}

const completedExerciseSnapshotSchema = new Schema<ICompletedExerciseSnapshot>(
  {
    exerciseId: { type: String, required: true },
    name: { type: String, required: true },
    muscleGroup: { type: String, required: true },
    sets: { type: Number, required: true },
    reps: { type: String, required: true },
    weight: { type: String },
    completed: { type: Boolean, default: true },
  },
  { _id: false }
);

const workoutRecordSchema = new Schema<IWorkoutRecord>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    clientId: { type: String },
    date: { type: String, required: true },
    activity: { type: String, required: true, trim: true },
    muscleGroup: { type: String },
    category: {
      type: String,
      enum: ['Strength', 'Cardio', 'Yoga', 'HIIT', 'Sports'],
      default: 'Strength',
    },
    time: { type: String, default: '07:30' },
    durationMinutes: { type: Number, default: 40 },
    notes: { type: String },
    completed: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ['completed', 'skipped', 'missed', 'rescheduled'],
    },
    rescheduledFrom: { type: String },
    exercisesSnapshot: { type: [completedExerciseSnapshotSchema], default: [] },
  },
  { timestamps: true }
);

workoutRecordSchema.index({ userId: 1, date: -1 });

export const WorkoutRecord = mongoose.model<IWorkoutRecord>(
  'WorkoutRecord',
  workoutRecordSchema
);
