import type { Response } from 'express';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { Notebook } from '../models/Notebook.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

const noteSchema = z.object({
  title: z.string().default('Untitled'),
  contentHtml: z.string().default(''),
  createdDate: z.string().optional(),
  updatedDate: z.string().optional(),
});

export const getNotes = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const notes = await Notebook.find({ userId: req.user!.userId }).sort({
      updatedAt: -1,
    });
    sendSuccess(
      res,
      'Notes retrieved',
      notes.map((n) => ({
        ...serializeDoc(n),
        createdAt: n.createdDate,
        updatedAt: n.updatedDate,
      }))
    );
  }
);

export const createNote = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const data = noteSchema.parse(req.body);
    const today = new Date().toISOString().slice(0, 10);
    const note = await Notebook.create({
      userId: req.user!.userId,
      title: data.title,
      contentHtml: data.contentHtml,
      createdDate: data.createdDate || today,
      updatedDate: data.updatedDate || today,
    });
    sendSuccess(
      res,
      'Note created',
      {
        ...serializeDoc(note),
        createdAt: note.createdDate,
        updatedAt: note.updatedDate,
      },
      201
    );
  }
);

export const updateNote = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = noteSchema.partial().parse(req.body);
    const note = await Notebook.findOneAndUpdate(
      { _id: req.params.id, userId: req.user!.userId },
      {
        $set: {
          ...(patch.title !== undefined ? { title: patch.title } : {}),
          ...(patch.contentHtml !== undefined ? { contentHtml: patch.contentHtml } : {}),
          ...(patch.updatedDate !== undefined ? { updatedDate: patch.updatedDate } : {}),
        },
      },
      { new: true }
    );
    if (!note) {
      throw new AppError('Note not found', 404);
    }
    sendSuccess(res, 'Note updated', {
      ...serializeDoc(note),
      createdAt: note.createdDate,
      updatedAt: note.updatedDate,
    });
  }
);

export const deleteNote = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const deleted = await Notebook.findOneAndDelete({
      _id: req.params.id,
      userId: req.user!.userId,
    });
    if (!deleted) {
      throw new AppError('Note not found', 404);
    }
    sendSuccess(res, 'Note deleted', { id: req.params.id });
  }
);
