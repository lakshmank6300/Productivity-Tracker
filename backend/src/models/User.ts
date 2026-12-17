import mongoose, { Schema, type Document } from 'mongoose';

export interface IUser extends Document {
  fullName: string;
  email: string;
  passwordHash: string;
  theme: 'light' | 'dark' | 'system';
  language: 'EN' | 'ES' | 'FR';
  currencySymbol: '₹' | '$';
  weeklyWorkoutGoal: number;
  selectedDate: string;
  analysisWeights: {
    work: number;
    fitness: number;
    selfCare: number;
    diet: number;
    habits: number;
  };
  migratedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    theme: { type: String, enum: ['light', 'dark', 'system'], default: 'light' },
    language: { type: String, enum: ['EN', 'ES', 'FR'], default: 'EN' },
    currencySymbol: { type: String, enum: ['₹', '$'], default: '₹' },
    weeklyWorkoutGoal: { type: Number, default: 5, min: 1, max: 14 },
    selectedDate: { type: String, default: '' },
    analysisWeights: {
      work: { type: Number, default: 25 },
      fitness: { type: Number, default: 20 },
      selfCare: { type: Number, default: 20 },
      diet: { type: Number, default: 20 },
      habits: { type: Number, default: 15 },
    },
    migratedAt: { type: Date },
  },
  { timestamps: true }
);

export const User = mongoose.model<IUser>('User', userSchema);
