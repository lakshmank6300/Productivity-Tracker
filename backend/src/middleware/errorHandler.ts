import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import { AppError } from '../utils/apiResponse.js';

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({
    success: false,
    message: 'API route not found',
  });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: err.issues[0]?.message || 'Validation failed',
      errors: err.issues.map((i) => ({
        path: i.path.join('.'),
        message: i.message,
      })),
    });
    return;
  }

  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof mongoose.Error.ValidationError) {
    res.status(400).json({
      success: false,
      message: Object.values(err.errors)[0]?.message || 'Validation error',
    });
    return;
  }

  if (err instanceof mongoose.Error.CastError) {
    res.status(400).json({
      success: false,
      message: 'Invalid identifier format',
    });
    return;
  }

  const mongoErr = err as { code?: number; message?: string };
  if (mongoErr?.code === 11000) {
    res.status(409).json({
      success: false,
      message: 'A record with this unique value already exists',
    });
    return;
  }

  console.error('[Server Error]', err);
  res.status(500).json({
    success: false,
    message: env.isProd ? 'Internal server error' : mongoErr?.message || 'Internal server error',
  });
}
