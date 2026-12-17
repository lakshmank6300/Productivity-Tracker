import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import {
  SelfCareCategory,
  SelfCareCompletion,
  SelfCareProduct,
  SelfCareRoutine,
} from '../models/SelfCare.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const categorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required'),
  accent: z
    .enum(['orange', 'purple', 'pink', 'blue', 'green'])
    .optional()
    .default('blue'),
});

const routineSchema = z.object({
  categoryId: z.string().min(1),
  name: z.string().trim().min(1, 'Step name is required'),
  description: z.string().optional(),
  productTag: z.string().optional(),
  assignedWeekdays: z.array(z.number().int().min(0).max(6)).min(1),
});

const productSchema = z.object({
  name: z.string().trim().min(1, 'Product name is required'),
  brand: z.string().optional(),
  category: z.string().trim().min(1),
  notes: z.string().optional(),
  usageCount: z.number().int().min(0).optional().default(0),
  lastUsedDate: z.string().optional(),
  reminder: z.string().optional(),
});

export const getSelfCareCategories = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const cats = await SelfCareCategory.find({ userId: req.user!.userId }).sort({
      createdAt: 1,
    });
    sendSuccess(
      res,
      'Self-care categories retrieved',
      cats.map((c) => serializeDoc(c))
    );
  }
);

export const createSelfCareCategory = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const data = categorySchema.parse(req.body);

    const existing = await SelfCareCategory.findOne({
      userId,
      name: { $regex: `^${data.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });
    if (existing) {
      sendSuccess(res, 'Category already exists', serializeDoc(existing));
      return;
    }

    const cat = await SelfCareCategory.create({
      ...data,
      userId,
      isDefault: false,
    });
    sendSuccess(res, 'Self-care category created', serializeDoc(cat), 201);
  }
);

export const updateSelfCareCategory = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = categorySchema.partial().parse(req.body);
    const cat = await SelfCareCategory.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!cat) {
      throw new AppError('Self-care category not found', 404);
    }
    sendSuccess(res, 'Self-care category updated', serializeDoc(cat));
  }
);

export const deleteSelfCareCategory = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const cat = await SelfCareCategory.findOne({ _id: req.params.id, userId });
    if (!cat) {
      throw new AppError('Self-care category not found', 404);
    }

    const fallback = await SelfCareCategory.findOne({
      userId,
      _id: { $ne: cat._id },
    }).sort({ createdAt: 1 });
    if (!fallback) {
      throw new AppError('Cannot delete the only remaining category', 400);
    }

    await SelfCareRoutine.updateMany(
      { userId, categoryId: cat._id },
      { $set: { categoryId: fallback._id } }
    );
    await SelfCareProduct.updateMany(
      { userId, category: cat.name },
      { $set: { category: fallback.name } }
    );
    await cat.deleteOne();

    sendSuccess(res, 'Self-care category deleted safely', {
      id: req.params.id,
      fallbackCategoryId: fallback._id.toString(),
    });
  }
);

export const getSelfCareRoutines = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const [routines, completions] = await Promise.all([
      SelfCareRoutine.find({ userId }).sort({ createdAt: 1 }),
      SelfCareCompletion.find({ userId, completed: true }),
    ]);

    const compMap = new Map<string, Record<string, boolean>>();
    completions.forEach((c) => {
      const rid = c.routineId.toString();
      if (!compMap.has(rid)) compMap.set(rid, {});
      compMap.get(rid)![c.date] = true;
    });

    const data = routines.map((r) => ({
      ...serializeDoc(r),
      categoryId: r.categoryId.toString(),
      completedDates: compMap.get(r._id.toString()) ?? {},
    }));
    sendSuccess(res, 'Self-care routines retrieved', data);
  }
);

export const createSelfCareRoutine = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const data = routineSchema.parse(req.body);
    const cat = await SelfCareCategory.findOne({ _id: data.categoryId, userId });
    if (!cat) {
      throw new AppError('Self-care category not found', 404);
    }
    const step = await SelfCareRoutine.create({ ...data, userId });
    sendSuccess(
      res,
      'Routine step created',
      {
        ...serializeDoc(step),
        categoryId: step.categoryId.toString(),
        completedDates: {},
      },
      201
    );
  }
);

export const updateSelfCareRoutine = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = routineSchema.partial().parse(req.body);
    const step = await SelfCareRoutine.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!step) {
      throw new AppError('Routine step not found', 404);
    }
    sendSuccess(res, 'Routine step updated', {
      ...serializeDoc(step),
      categoryId: step.categoryId.toString(),
    });
  }
);

export const deleteSelfCareRoutine = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const deleted = await SelfCareRoutine.findOneAndDelete({
      _id: req.params.id,
      userId,
    });
    if (!deleted) {
      throw new AppError('Routine step not found', 404);
    }
    await SelfCareCompletion.deleteMany({ userId, routineId: deleted._id });
    sendSuccess(res, 'Routine step deleted', { id: req.params.id });
  }
);

export const toggleSelfCareCompletion = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { date } = z.object({ date: z.string().min(1) }).parse(req.body);
    const routine = await SelfCareRoutine.findOne({ _id: req.params.id, userId });
    if (!routine) {
      throw new AppError('Routine step not found', 404);
    }

    const existing = await SelfCareCompletion.findOne({
      userId,
      routineId: routine._id,
      date,
    });

    if (existing && existing.completed) {
      existing.completed = false;
      await existing.save();
      sendSuccess(res, 'Routine step marked incomplete', {
        routineId: routine._id.toString(),
        date,
        completed: false,
      });
      return;
    }

    await SelfCareCompletion.findOneAndUpdate(
      { userId, routineId: routine._id, date },
      { $set: { completed: true }, $setOnInsert: { userId, routineId: routine._id, date } },
      { upsert: true, new: true }
    );

    sendSuccess(res, 'Routine step completed', {
      routineId: routine._id.toString(),
      date,
      completed: true,
    });
  }
);

export const copySelfCareDayRoutine = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { fromWeekday, toWeekday } = z
      .object({
        fromWeekday: z.number().int().min(0).max(6),
        toWeekday: z.number().int().min(0).max(6),
      })
      .parse(req.body);

    if (fromWeekday !== toWeekday) {
      const steps = await SelfCareRoutine.find({ userId });
      for (const st of steps) {
        const onSource = st.assignedWeekdays.includes(fromWeekday);
        const hasTarget = st.assignedWeekdays.includes(toWeekday);
        if (onSource && !hasTarget) {
          st.assignedWeekdays.push(toWeekday);
          await st.save();
        } else if (!onSource && hasTarget) {
          st.assignedWeekdays = st.assignedWeekdays.filter((d) => d !== toWeekday);
          await st.save();
        }
      }
    }

    sendSuccess(res, 'Day routine copied', { fromWeekday, toWeekday });
  }
);

export const getSelfCareCompletions = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { from, to } = req.query;
    const filter: Record<string, unknown> = { userId, completed: true };
    if (typeof from === 'string' || typeof to === 'string') {
      filter.date = {
        ...(typeof from === 'string' && from ? { $gte: from } : {}),
        ...(typeof to === 'string' && to ? { $lte: to } : {}),
      };
    }
    const items = await SelfCareCompletion.find(filter).sort({ date: -1 });
    sendSuccess(
      res,
      'Self-care completions retrieved',
      items.map((c) => ({
        id: c._id.toString(),
        routineId: c.routineId.toString(),
        date: c.date,
        completed: c.completed,
      }))
    );
  }
);

export const getSelfCareProducts = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const products = await SelfCareProduct.find({ userId: req.user!.userId }).sort({
      createdAt: -1,
    });
    sendSuccess(
      res,
      'Self-care products retrieved',
      products.map((p) => serializeDoc(p))
    );
  }
);

export const createSelfCareProduct = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = productSchema.parse(req.body);
    const product = await SelfCareProduct.create({
      ...data,
      userId: req.user!.userId,
    });
    sendSuccess(res, 'Product created', serializeDoc(product), 201);
  }
);

export const updateSelfCareProduct = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = productSchema.partial().parse(req.body);
    const product = await SelfCareProduct.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!product) {
      throw new AppError('Product not found', 404);
    }
    sendSuccess(res, 'Product updated', serializeDoc(product));
  }
);

export const deleteSelfCareProduct = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await SelfCareProduct.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Product not found', 404);
    }
    sendSuccess(res, 'Product deleted', { id: req.params.id });
  }
);

export const logProductUse = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const { date } = z.object({ date: z.string().min(1) }).parse(req.body);
    const product = await SelfCareProduct.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $inc: { usageCount: 1 }, $set: { lastUsedDate: date } },
      { new: true }
    );
    if (!product) {
      throw new AppError('Product not found', 404);
    }
    sendSuccess(res, 'Product usage logged', serializeDoc(product));
  }
);
