import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { WorkTask } from '../models/WorkTask.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const createTaskSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required'),
  description: z.string().optional(),
  completed: z.boolean().optional().default(false),
  priority: z.enum(['high', 'medium', 'low']).optional().default('medium'),
  category: z.string().optional().default('Design'),
  dueDate: z.string().min(1, 'Due date is required'),
  durationMinutes: z.number().optional(),
  isCarriedOver: z.boolean().optional().default(false),
});

const updateTaskSchema = createTaskSchema.partial();

export const getWorkTasks = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const { date, from, to, carriedOver, page, limit } = req.query;

    const filter: Record<string, unknown> = { userId };
    if (typeof date === 'string' && date) {
      filter.dueDate = date;
    } else if (typeof from === 'string' || typeof to === 'string') {
      filter.dueDate = {
        ...(typeof from === 'string' && from ? { $gte: from } : {}),
        ...(typeof to === 'string' && to ? { $lte: to } : {}),
      };
    }
    if (carriedOver === 'true') {
      filter.isCarriedOver = true;
    }

    const query = WorkTask.find(filter).sort({ createdAt: -1 });
    if (page && limit) {
      const p = Math.max(1, Number(page) || 1);
      const l = Math.min(200, Math.max(1, Number(limit) || 50));
      query.skip((p - 1) * l).limit(l);
    }

    const tasks = await query.exec();
    sendSuccess(
      res,
      'Work tasks retrieved',
      tasks.map((t) => serializeDoc(t))
    );
  }
);

export const createWorkTask = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = createTaskSchema.parse(req.body);
    const task = await WorkTask.create({
      ...data,
      userId: req.user!.userId,
    });
    sendSuccess(res, 'Work task created', serializeDoc(task), 201);
  }
);

export const updateWorkTask = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = updateTaskSchema.parse(req.body);
    const task = await WorkTask.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!task) {
      throw new AppError('Work task not found', 404);
    }
    sendSuccess(res, 'Work task updated', serializeDoc(task));
  }
);

export const toggleWorkTask = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const task = await WorkTask.findOne({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!task) {
      throw new AppError('Work task not found', 404);
    }
    task.completed = !task.completed;
    await task.save();
    sendSuccess(res, 'Work task toggled', serializeDoc(task));
  }
);

export const deleteWorkTask = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await WorkTask.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Work task not found', 404);
    }
    sendSuccess(res, 'Work task deleted', { id: req.params.id });
  }
);
