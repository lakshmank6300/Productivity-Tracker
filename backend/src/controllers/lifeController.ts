import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  Habit,
  HabitCompletion,
  PersonalRule,
  Reminder,
} from '../models/LifeTracking.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const habitSchema = z.object({
  name: z.string().trim().min(1, 'Habit name is required'),
  frequency: z.string().optional().default('Daily'),
});

const reminderSchema = z.object({
  title: z.string().trim().min(1, 'Reminder title is required'),
  date: z.string().optional(),
  completed: z.boolean().optional().default(false),
});

const ruleSchema = z.object({
  title: z.string().trim().min(1, 'Rule title is required'),
  description: z.string().optional(),
  category: z
    .enum(['Morning', 'Focus & Work', 'Health & Fitness', 'Money', 'Mindset'])
    .optional()
    .default('Morning'),
  active: z.boolean().optional().default(true),
});

export const getHabits = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const [habits, completions] = await Promise.all([
      Habit.find({ userId }).sort({ createdAt: 1 }),
      HabitCompletion.find({ userId, completed: true }),
    ]);

    const map = new Map<string, Record<string, boolean>>();
    completions.forEach((c) => {
      const hid = c.habitId.toString();
      if (!map.has(hid)) map.set(hid, {});
      map.get(hid)![c.date] = true;
    });

    sendSuccess(
      res,
      'Habits retrieved',
      habits.map((h) => ({
        ...serializeDoc(h),
        completedDates: map.get(h._id.toString()) ?? {},
      }))
    );
  }
);

export const createHabit = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = habitSchema.parse(req.body);
    const habit = await Habit.create({ ...data, userId: req.user!.userId });
    sendSuccess(
      res,
      'Habit created',
      { ...serializeDoc(habit), completedDates: {} },
      201
    );
  }
);

export const updateHabit = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = habitSchema.partial().parse(req.body);
    const habit = await Habit.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true }
    );
    if (!habit) throw new AppError('Habit not found', 404);
    sendSuccess(res, 'Habit updated', serializeDoc(habit));
  }
);

export const toggleHabit = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { date } = z.object({ date: z.string().min(1) }).parse(req.body);
    const habit = await Habit.findOne({ _id: req.params.id, userId });
    if (!habit) throw new AppError('Habit not found', 404);

    const existing = await HabitCompletion.findOne({
      userId,
      habitId: habit._id,
      date,
    });

    if (existing && existing.completed) {
      existing.completed = false;
      await existing.save();
      sendSuccess(res, 'Habit unmarked', {
        habitId: habit._id.toString(),
        date,
        completed: false,
      });
      return;
    }

    await HabitCompletion.findOneAndUpdate(
      { userId, habitId: habit._id, date },
      { $set: { completed: true }, $setOnInsert: { userId, habitId: habit._id, date } },
      { upsert: true }
    );
    sendSuccess(res, 'Habit completed', {
      habitId: habit._id.toString(),
      date,
      completed: true,
    });
  }
);

export const deleteHabit = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const deleted = await Habit.findOneAndDelete({ _id: req.params.id, userId });
    if (!deleted) throw new AppError('Habit not found', 404);
    await HabitCompletion.deleteMany({ userId, habitId: deleted._id });
    sendSuccess(res, 'Habit deleted', { id: req.params.id });
  }
);

export const getReminders = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const items = await Reminder.find({ userId: req.user!.userId }).sort({
      createdAt: -1,
    });
    sendSuccess(
      res,
      'Reminders retrieved',
      items.map((r) => serializeDoc(r))
    );
  }
);

export const createReminder = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = reminderSchema.parse(req.body);
    const rem = await Reminder.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Reminder created', serializeDoc(rem), 201);
  }
);

export const updateReminder = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = reminderSchema.partial().parse(req.body);
    const rem = await Reminder.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true }
    );
    if (!rem) throw new AppError('Reminder not found', 404);
    sendSuccess(res, 'Reminder updated', serializeDoc(rem));
  }
);

export const deleteReminder = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await Reminder.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) throw new AppError('Reminder not found', 404);
    sendSuccess(res, 'Reminder deleted', { id: req.params.id });
  }
);

export const getRules = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const items = await PersonalRule.find({ userId: req.user!.userId }).sort({
      createdAt: -1,
    });
    sendSuccess(
      res,
      'Rules retrieved',
      items.map((r) => serializeDoc(r))
    );
  }
);

export const createRule = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = ruleSchema.parse(req.body);
    const rule = await PersonalRule.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Rule created', serializeDoc(rule), 201);
  }
);

export const updateRule = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = ruleSchema.partial().parse(req.body);
    const rule = await PersonalRule.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!rule) throw new AppError('Rule not found', 404);
    sendSuccess(res, 'Rule updated', serializeDoc(rule));
  }
);

export const deleteRule = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await PersonalRule.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) throw new AppError('Rule not found', 404);
    sendSuccess(res, 'Rule deleted', { id: req.params.id });
  }
);
