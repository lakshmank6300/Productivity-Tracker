import type { Types } from 'mongoose';
import { FitnessRoutine } from '../models/Fitness.js';
import { SelfCareCategory } from '../models/SelfCare.js';

/**
 * Seeds structural defaults (default Self-care categories & 7-day Fitness split)
 * for a newly registered user while keeping their personal records completely isolated.
 */
export async function seedUserDefaults(userId: Types.ObjectId): Promise<void> {
  const existingCats = await SelfCareCategory.countDocuments({ userId });
  if (existingCats === 0) {
    await SelfCareCategory.insertMany([
      { userId, name: 'Morning Skin', accent: 'orange', isDefault: true },
      { userId, name: 'Night Skin', accent: 'purple', isDefault: true },
      { userId, name: 'Hair Care', accent: 'pink', isDefault: true },
    ]);
  }

  const existingSplits = await FitnessRoutine.countDocuments({ userId });
  if (existingSplits === 0) {
    await FitnessRoutine.insertMany([
      { userId, weekday: 1, muscleGroup: 'Chest', category: 'Strength', isRestDay: false },
      { userId, weekday: 2, muscleGroup: 'Back', category: 'Strength', isRestDay: false },
      { userId, weekday: 3, muscleGroup: 'Shoulders', category: 'Strength', isRestDay: false },
      { userId, weekday: 4, muscleGroup: 'Legs', category: 'Strength', isRestDay: false },
      { userId, weekday: 5, muscleGroup: 'Arms', category: 'Strength', isRestDay: false },
      { userId, weekday: 6, muscleGroup: 'Abs / Cardio', category: 'Cardio', isRestDay: false },
      { userId, weekday: 0, muscleGroup: 'Rest', category: 'Yoga', isRestDay: true },
    ]);
  }
}
