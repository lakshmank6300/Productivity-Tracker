import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { CalendarEvent } from '../models/CalendarEvent.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const eventSchema = z.object({
  title: z.string().trim().min(1, 'Event title is required'),
  date: z.string().min(1, 'Date is required'),
  time: z.string().optional(),
  description: z.string().optional(),
  color: z
    .enum(['blue', 'purple', 'green', 'orange', 'pink'])
    .optional()
    .default('blue'),
  highlight: z.boolean().optional().default(false),
});

export const getCalendarEvents = asyncHandler(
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

    const events = await CalendarEvent.find(filter).sort({ date: 1, time: 1 });
    sendSuccess(
      res,
      'Calendar events retrieved',
      events.map((e) => serializeDoc(e))
    );
  }
);

export const createCalendarEvent = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = eventSchema.parse(req.body);
    const ev = await CalendarEvent.create({ ...data, userId: req.user!.userId });
    sendSuccess(res, 'Calendar event created', serializeDoc(ev), 201);
  }
);

export const updateCalendarEvent = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = eventSchema.partial().parse(req.body);
    const ev = await CalendarEvent.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      { $set: data },
      { new: true, runValidators: true }
    );
    if (!ev) {
      throw new AppError('Calendar event not found', 404);
    }
    sendSuccess(res, 'Calendar event updated', serializeDoc(ev));
  }
);

export const deleteCalendarEvent = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const ev = await CalendarEvent.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!ev) {
      throw new AppError('Calendar event not found', 404);
    }
    sendSuccess(res, 'Calendar event deleted', { id: req.params.id });
  }
);
