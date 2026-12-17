import crypto from 'node:crypto';
import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { DietPlan, FoodIntake } from '../models/Diet.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const slotEnum = z.enum(['breakfast', 'lunch', 'dinner', 'snacks']);

const plannedMealSchema = z.object({
  mealName: z.string().trim().min(1, 'Meal name is required'),
  items: z
    .array(
      z.object({
        id: z.string().optional(),
        name: z.string().trim().min(1),
        quantity: z.string().optional(),
        notes: z.string().optional(),
      })
    )
    .optional()
    .default([]),
  notes: z.string().optional(),
});

const foodIntakeSchema = z.object({
  date: z.string().min(1),
  mealType: slotEnum,
  foodName: z.string().trim().min(1, 'Food name is required'),
  quantity: z.string().optional(),
  timeConsumed: z.string().optional().default('12:00'),
  notes: z.string().optional(),
  calories: z.number().optional(),
  proteinG: z.number().optional(),
  carbsG: z.number().optional(),
  fatsG: z.number().optional(),
});

function addDaysIso(iso: string, days: number): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function getWeekDaysIso(iso: string): string[] {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  const start = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
  return Array.from({ length: 7 }, (_, i) => addDaysIso(start, i));
}

export const getDietPlans = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { from, to } = req.query;
    const filter: Record<string, unknown> = { userId };
    if (typeof from === 'string' || typeof to === 'string') {
      filter.date = {
        ...(typeof from === 'string' && from ? { $gte: from } : {}),
        ...(typeof to === 'string' && to ? { $lte: to } : {}),
      };
    }

    const plans = await DietPlan.find(filter).sort({ date: 1 });
    const map: Record<string, unknown> = {};
    plans.forEach((p) => {
      map[p.date] = {
        breakfast: p.breakfast,
        lunch: p.lunch,
        dinner: p.dinner,
        snacks: p.snacks,
      };
    });
    sendSuccess(res, 'Diet plans retrieved', map);
  }
);

export const addPlannedMeal = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const date = String(req.params.date);
    const slot = slotEnum.parse(req.params.slot);
    const body = plannedMealSchema.parse(req.body);

    const newMeal = {
      id: `pm_${crypto.randomBytes(5).toString('hex')}`,
      mealName: body.mealName,
      items: body.items.map((it) => ({
        ...it,
        id: it.id || `fi_${crypto.randomBytes(4).toString('hex')}`,
      })),
      notes: body.notes,
    };

    const plan = await DietPlan.findOneAndUpdate(
      { userId, date },
      {
        $push: { [slot]: newMeal },
        $setOnInsert: { userId, date },
      },
      { new: true, upsert: true }
    );

    sendSuccess(res, 'Planned meal added', { date, plan: serializeDoc(plan) }, 201);
  }
);

export const updatePlannedMeal = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const date = String(req.params.date);
    const slot = slotEnum.parse(req.params.slot);
    const mealId = String(req.params.mealId);
    const patch = plannedMealSchema.partial().parse(req.body);

    const plan = await DietPlan.findOne({ userId, date });
    if (!plan) {
      throw new AppError('Diet plan not found for date', 404);
    }

    plan[slot] = plan[slot].map((m) =>
      m.id === mealId
        ? {
            ...m,
            ...patch,
            items: patch.items
              ? patch.items.map((it) => ({
                  ...it,
                  id: it.id || `fi_${crypto.randomBytes(4).toString('hex')}`,
                }))
              : m.items,
          }
        : m
    );
    await plan.save();
    sendSuccess(res, 'Planned meal updated', { date, plan: serializeDoc(plan) });
  }
);

export const deletePlannedMeal = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const date = String(req.params.date);
    const slot = slotEnum.parse(req.params.slot);
    const mealId = String(req.params.mealId);

    const plan = await DietPlan.findOneAndUpdate(
      { userId, date },
      { $pull: { [slot]: { id: mealId } } },
      { new: true }
    );
    if (!plan) {
      throw new AppError('Diet plan not found', 404);
    }
    sendSuccess(res, 'Planned meal deleted', { date, plan: serializeDoc(plan) });
  }
);

export const copyLastWeekDiet = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { weekDate, mode, singleDate } = z
      .object({
        weekDate: z.string().min(1),
        mode: z.enum(['week', 'day']),
        singleDate: z.string().optional(),
      })
      .parse(req.body);

    const targets =
      mode === 'day' && singleDate ? [singleDate] : getWeekDaysIso(weekDate);

    const updatedPlans: Record<string, unknown> = {};

    for (const day of targets) {
      const prevDay = addDaysIso(day, -7);
      const prevPlan = await DietPlan.findOne({ userId, date: prevDay });
      if (!prevPlan) continue;

      const cloneList = (arr: typeof prevPlan.breakfast) =>
        arr.map((m) => ({
          id: `pm_${crypto.randomBytes(5).toString('hex')}`,
          mealName: m.mealName,
          notes: m.notes,
          items: m.items.map((fi) => ({
            id: `fi_${crypto.randomBytes(4).toString('hex')}`,
            name: fi.name,
            quantity: fi.quantity,
            notes: fi.notes,
          })),
        }));

      const saved = await DietPlan.findOneAndUpdate(
        { userId, date: day },
        {
          $set: {
            breakfast: cloneList(prevPlan.breakfast),
            lunch: cloneList(prevPlan.lunch),
            dinner: cloneList(prevPlan.dinner),
            snacks: cloneList(prevPlan.snacks),
          },
          $setOnInsert: { userId, date: day },
        },
        { new: true, upsert: true }
      );
      updatedPlans[day] = {
        breakfast: saved.breakfast,
        lunch: saved.lunch,
        dinner: saved.dinner,
        snacks: saved.snacks,
      };
    }

    sendSuccess(res, 'Planned meals copied from last week (actual intake untouched)', updatedPlans);
  }
);

export const getFoodIntake = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { date, from, to } = req.query;
    const filter: Record<string, unknown> = { userId };

    if (typeof date === 'string' && date) {
      filter.date = date;
    } else if (typeof from === 'string' || typeof to === 'string') {
      filter.date = {
        ...(typeof from === 'string' && from ? { $gte: from } : {}),
        ...(typeof to === 'string' && to ? { $lte: to } : {}),
      };
    }

    const logs = await FoodIntake.find(filter).sort({ date: -1, timeConsumed: 1 });
    sendSuccess(
      res,
      'Food intake logs retrieved',
      logs.map((l) => serializeDoc(l))
    );
  }
);

export const addFoodIntake = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = foodIntakeSchema.parse(req.body);
    const entry = await FoodIntake.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Food intake logged', serializeDoc(entry), 201);
  }
);

export const updateFoodIntake = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = foodIntakeSchema.partial().parse(req.body);
    const entry = await FoodIntake.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!entry) {
      throw new AppError('Food intake record not found', 404);
    }
    sendSuccess(res, 'Food intake updated', serializeDoc(entry));
  }
);

export const deleteFoodIntake = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await FoodIntake.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Food intake record not found', 404);
    }
    sendSuccess(res, 'Food intake deleted', { id: req.params.id });
  }
);
