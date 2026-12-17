import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { ScheduleItem } from '../models/ScheduleItem.js';
import { DailyTracker, DayMeta } from '../models/TrackerAndDayMeta.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const scheduleSchema = z.object({
  date: z.string().min(1),
  time: z.string().min(1),
  title: z.string().trim().min(1),
  description: z.string().optional(),
  completed: z.boolean().optional().default(false),
});

const dayMetaSchema = z.object({
  title: z.string().optional(),
  waterGlasses: z.number().int().min(0).optional(),
  waterGoal: z.number().int().min(1).optional(),
  mood: z.enum(['low', 'okay', 'good', 'happy', 'great']).optional(),
  steps: z.number().int().min(0).optional(),
  selfCareDayTitle: z.string().optional(),
});

export const getScheduleItems = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { date } = req.query;
    const filter: Record<string, unknown> = { userId };
    if (typeof date === 'string' && date) filter.date = date;

    const items = await ScheduleItem.find(filter).sort({ date: 1, time: 1 });
    sendSuccess(
      res,
      'Schedule items retrieved',
      items.map((i) => serializeDoc(i))
    );
  }
);

export const createScheduleItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = scheduleSchema.parse(req.body);
    const item = await ScheduleItem.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Schedule item created', serializeDoc(item), 201);
  }
);

export const updateScheduleItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = scheduleSchema.partial().parse(req.body);
    const item = await ScheduleItem.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true }
    );
    if (!item) throw new AppError('Schedule item not found', 404);
    sendSuccess(res, 'Schedule item updated', serializeDoc(item));
  }
);

export const deleteScheduleItem = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await ScheduleItem.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) throw new AppError('Schedule item not found', 404);
    sendSuccess(res, 'Schedule item deleted', { id: req.params.id });
  }
);

export const getTrackers = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const items = await DailyTracker.find({ userId: req.user!.userId }).sort({
      createdAt: 1,
    });
    sendSuccess(
      res,
      'Trackers retrieved',
      items.map((t) => serializeDoc(t))
    );
  }
);

export const createTracker = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { name } = z.object({ name: z.string().trim().min(1) }).parse(req.body);
    const tracker = await DailyTracker.create({
      userId: req.user!.userId,
      name,
      completedDates: {},
    });
    sendSuccess(res, 'Tracker created', serializeDoc(tracker), 201);
  }
);

export const toggleTrackerDate = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { date } = z.object({ date: z.string().min(1) }).parse(req.body);
    const tracker = await DailyTracker.findOne({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!tracker) throw new AppError('Tracker not found', 404);

    const nextDates = { ...(tracker.completedDates || {}) };
    nextDates[date] = !nextDates[date];
    tracker.completedDates = nextDates;
    tracker.markModified('completedDates');
    await tracker.save();
    sendSuccess(res, 'Tracker toggled', serializeDoc(tracker));
  }
);

export const deleteTracker = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await DailyTracker.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) throw new AppError('Tracker not found', 404);
    sendSuccess(res, 'Tracker deleted', { id: req.params.id });
  }
);

export const getDayMeta = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const items = await DayMeta.find({ userId: req.user!.userId });
    const map: Record<string, unknown> = {};
    items.forEach((m) => {
      map[m.date] = {
        title: m.title,
        waterGlasses: m.waterGlasses,
        waterGoal: m.waterGoal,
        mood: m.mood,
        steps: m.steps,
        selfCareDayTitle: m.selfCareDayTitle,
      };
    });
    sendSuccess(res, 'Day metadata retrieved', map);
  }
);

export const upsertDayMeta = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const date = String(req.params.date);
    const patch = dayMetaSchema.parse(req.body);

    const meta = await DayMeta.findOneAndUpdate(
      { userId, date },
      {
        $set: patch,
        $setOnInsert: { userId, date },
      },
      { new: true, upsert: true }
    );
    sendSuccess(res, 'Day metadata updated', serializeDoc(meta));
  }
);
