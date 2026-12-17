import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  FitnessRoutine,
  WorkoutRecord,
  WorkoutSchedule,
} from '../models/Fitness.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const categoryEnum = z.enum(['Strength', 'Cardio', 'Yoga', 'HIIT', 'Sports']);

const splitPatchSchema = z.object({
  muscleGroup: z.string().trim().min(1).optional(),
  category: categoryEnum.optional(),
  isRestDay: z.boolean().optional(),
});

const exerciseSchema = z.object({
  name: z.string().trim().min(1, 'Exercise name is required'),
  muscleGroup: z.string().trim().min(1, 'Muscle group is required'),
  sets: z.number().int().min(1).default(3),
  reps: z.string().trim().min(1).default('10'),
  weight: z.string().optional(),
  restSeconds: z.number().int().min(0).optional(),
  notes: z.string().optional(),
  order: z.number().int().min(1).optional().default(1),
  recurrenceType: z.enum(['daily', 'weekly', 'custom-days']).default('weekly'),
  weekdays: z.array(z.number().int().min(0).max(6)).default([1]),
  intervalWeeks: z.number().int().min(1).default(1),
  intervalDays: z.number().int().min(1).optional(),
  anchorDate: z.string().min(1),
});

const workoutRecordSchema = z.object({
  date: z.string().min(1),
  activity: z.string().trim().min(1),
  muscleGroup: z.string().optional(),
  category: categoryEnum.default('Strength'),
  time: z.string().optional().default('07:30'),
  durationMinutes: z.number().min(0).default(40),
  notes: z.string().optional(),
  completed: z.boolean().default(true),
  status: z.enum(['completed', 'skipped', 'missed', 'rescheduled']).optional(),
  rescheduledFrom: z.string().optional(),
  exercisesSnapshot: z
    .array(
      z.object({
        exerciseId: z.string(),
        name: z.string(),
        muscleGroup: z.string(),
        sets: z.number(),
        reps: z.string(),
        weight: z.string().optional(),
        completed: z.boolean(),
      })
    )
    .optional(),
});

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIso(fromIso);
  const b = parseIso(toIso);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

function getWeekStartIso(iso: string): string {
  const dt = parseIso(iso);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function isDueOnDate(
  ex: {
    recurrenceType: string;
    weekdays: number[];
    intervalWeeks: number;
    intervalDays?: number;
    anchorDate: string;
  },
  dateIso: string
): boolean {
  const weekday = parseIso(dateIso).getDay();
  if (ex.recurrenceType === 'daily') {
    return diffDaysIso(ex.anchorDate || dateIso, dateIso) >= 0;
  }
  if (ex.recurrenceType === 'custom-days') {
    const days = diffDaysIso(ex.anchorDate || dateIso, dateIso);
    const interval = Math.max(1, ex.intervalDays || 1);
    return days >= 0 && days % interval === 0;
  }
  if (!ex.weekdays.includes(weekday)) return false;
  const anchorWeek = getWeekStartIso(ex.anchorDate || dateIso);
  const targetWeek = getWeekStartIso(dateIso);
  const weeksDiff = Math.round(diffDaysIso(anchorWeek, targetWeek) / 7);
  const intervalWeeks = Math.max(1, ex.intervalWeeks || 1);
  return weeksDiff >= 0 && weeksDiff % intervalWeeks === 0;
}

export const getSplits = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const splits = await FitnessRoutine.find({ userId: req.user!.userId }).sort({
      weekday: 1,
    });
    sendSuccess(
      res,
      'Fitness splits retrieved',
      splits.map((s) => serializeDoc(s))
    );
  }
);

export const updateSplit = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const weekday = Number(req.params.weekday);
    if (Number.isNaN(weekday) || weekday < 0 || weekday > 6) {
      throw new AppError('Invalid weekday (0-6)', 400);
    }
    const patch = splitPatchSchema.parse(req.body);
    const split = await FitnessRoutine.findOneAndUpdate(
      { userId: req.user!.userId, weekday },
      { $set: patch, $setOnInsert: { userId: req.user!.userId, weekday } },
      { new: true, upsert: true, runValidators: true }
    );
    sendSuccess(res, 'Fitness split updated', serializeDoc(split));
  }
);

export const getScheduledExercises = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const exercises = await WorkoutSchedule.find({ userId: req.user!.userId }).sort({
      order: 1,
    });
    sendSuccess(
      res,
      'Workout exercises retrieved',
      exercises.map((e) => serializeDoc(e))
    );
  }
);

export const createScheduledExercise = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = exerciseSchema.parse(req.body);
    const ex = await WorkoutSchedule.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Exercise added to routine', serializeDoc(ex), 201);
  }
);

export const updateScheduledExercise = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = exerciseSchema.partial().parse(req.body);
    const ex = await WorkoutSchedule.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!ex) {
      throw new AppError('Exercise not found', 404);
    }
    sendSuccess(res, 'Exercise updated', serializeDoc(ex));
  }
);

export const deleteScheduledExercise = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await WorkoutSchedule.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Exercise not found', 404);
    }
    sendSuccess(res, 'Exercise deleted', { id: req.params.id });
  }
);

export const reorderScheduledExercises = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { orderedIds } = z
      .object({ orderedIds: z.array(z.string()) })
      .parse(req.body);

    await Promise.all(
      orderedIds.map((id, idx) =>
        WorkoutSchedule.updateOne({ _id: id, userId }, { $set: { order: idx + 1 } })
      )
    );
    sendSuccess(res, 'Exercises reordered', { orderedIds });
  }
);

export const getDueWorkoutsForDate = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const date =
      typeof req.query.date === 'string' && req.query.date
        ? req.query.date
        : new Date().toISOString().slice(0, 10);

    const weekday = parseIso(date).getDay();
    const [split, allExercises, record] = await Promise.all([
      FitnessRoutine.findOne({ userId, weekday }),
      WorkoutSchedule.find({ userId }).sort({ order: 1 }),
      WorkoutRecord.findOne({ userId, date }),
    ]);

    const dueExercises = allExercises
      .filter((ex) => isDueOnDate(ex, date))
      .map((ex) => serializeDoc(ex));

    sendSuccess(res, 'Due workouts retrieved', {
      date,
      split: split ? serializeDoc(split) : null,
      dueExercises,
      record: record ? serializeDoc(record) : null,
    });
  }
);

export const getWorkoutRecords = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { month, from, to } = req.query;
    const filter: Record<string, unknown> = { userId };

    if (typeof month === 'string' && month) {
      filter.date = { $regex: `^${month}` };
    } else if (typeof from === 'string' || typeof to === 'string') {
      filter.date = {
        ...(typeof from === 'string' && from ? { $gte: from } : {}),
        ...(typeof to === 'string' && to ? { $lte: to } : {}),
      };
    }

    const records = await WorkoutRecord.find(filter).sort({ date: -1, time: -1 });
    sendSuccess(
      res,
      'Workout records retrieved',
      records.map((r) => serializeDoc(r))
    );
  }
);

export const createWorkoutRecord = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = workoutRecordSchema.parse(req.body);
    const rec = await WorkoutRecord.create({
      ...data,
      status: data.completed ? 'completed' : data.status,
      userId: req.user!.userId,
    });
    sendSuccess(res, 'Workout record saved', serializeDoc(rec), 201);
  }
);

export const updateWorkoutRecord = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = workoutRecordSchema.partial().parse(req.body);
    const rec = await WorkoutRecord.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!rec) {
      throw new AppError('Workout record not found', 404);
    }
    sendSuccess(res, 'Workout record updated', serializeDoc(rec));
  }
);

export const deleteWorkoutRecord = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await WorkoutRecord.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Workout record not found', 404);
    }
    sendSuccess(res, 'Workout record deleted', { id: req.params.id });
  }
);

export const completeExerciseOnDate = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const body = z
      .object({
        date: z.string().min(1),
        exerciseId: z.string().min(1),
        name: z.string().min(1),
        muscleGroup: z.string().min(1),
        sets: z.number(),
        reps: z.string(),
        weight: z.string().optional(),
        completed: z.boolean(),
        muscleGroupLabel: z.string().optional(),
        category: categoryEnum.default('Strength'),
        durationMinutes: z.number().optional().default(40),
      })
      .parse(req.body);

    const existing = await WorkoutRecord.findOne({
      userId,
      date: body.date,
      status: { $ne: 'skipped' },
    });

    const snap = {
      exerciseId: body.exerciseId,
      name: body.name,
      muscleGroup: body.muscleGroup,
      sets: body.sets,
      reps: body.reps,
      weight: body.weight,
      completed: body.completed,
    };

    if (existing) {
      const snaps = existing.exercisesSnapshot || [];
      const has = snaps.some((s) => s.exerciseId === body.exerciseId);
      const nextSnaps = has
        ? snaps.map((s) => (s.exerciseId === body.exerciseId ? snap : s))
        : [...snaps, snap];
      const anyDone = nextSnaps.some((s) => s.completed);
      existing.exercisesSnapshot = nextSnaps;
      existing.completed = anyDone;
      existing.status = anyDone ? 'completed' : existing.status;
      await existing.save();
      sendSuccess(res, 'Exercise completion saved', serializeDoc(existing));
      return;
    }

    if (!body.completed) {
      sendSuccess(res, 'No workout record modified', null);
      return;
    }

    const created = await WorkoutRecord.create({
      userId,
      date: body.date,
      activity: `${body.muscleGroupLabel || body.muscleGroup} Workout`,
      muscleGroup: body.muscleGroupLabel || body.muscleGroup,
      category: body.category,
      time: '07:30',
      durationMinutes: body.durationMinutes,
      completed: true,
      status: 'completed',
      exercisesSnapshot: [snap],
    });
    sendSuccess(res, 'Workout record created', serializeDoc(created), 201);
  }
);

export const skipWorkoutOnDate = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { date, muscleGroup, category } = z
      .object({
        date: z.string().min(1),
        muscleGroup: z.string().default('Workout'),
        category: categoryEnum.default('Strength'),
      })
      .parse(req.body);

    const existing = await WorkoutRecord.findOne({ userId, date });
    if (existing) {
      existing.completed = false;
      existing.status = 'skipped';
      await existing.save();
      sendSuccess(res, 'Workout marked skipped', serializeDoc(existing));
      return;
    }

    const created = await WorkoutRecord.create({
      userId,
      date,
      activity: `${muscleGroup} (Skipped)`,
      muscleGroup,
      category,
      time: '07:30',
      durationMinutes: 0,
      completed: false,
      status: 'skipped',
    });
    sendSuccess(res, 'Workout marked skipped', serializeDoc(created), 201);
  }
);

export const rescheduleWorkoutOnDate = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { fromDate, toDate, muscleGroup, category } = z
      .object({
        fromDate: z.string().min(1),
        toDate: z.string().min(1),
        muscleGroup: z.string().default('Workout'),
        category: categoryEnum.default('Strength'),
      })
      .parse(req.body);

    const existing = await WorkoutRecord.findOne({ userId, date: fromDate });
    if (existing) {
      existing.completed = false;
      existing.status = 'rescheduled';
      await existing.save();
    } else {
      await WorkoutRecord.create({
        userId,
        date: fromDate,
        activity: `${muscleGroup} (Rescheduled)`,
        muscleGroup,
        category,
        time: '07:30',
        durationMinutes: 0,
        completed: false,
        status: 'rescheduled',
      });
    }

    const moved = await WorkoutRecord.create({
      userId,
      date: toDate,
      activity: `${muscleGroup} (Rescheduled)`,
      muscleGroup,
      category,
      time: '07:30',
      durationMinutes: 40,
      notes: `Rescheduled from ${fromDate}`,
      completed: false,
      rescheduledFrom: fromDate,
    });
    sendSuccess(res, 'Workout rescheduled', serializeDoc(moved), 201);
  }
);
