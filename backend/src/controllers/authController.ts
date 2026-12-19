import type { Request, Response } from 'express';
import { env } from '../config/env.js';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { User } from '../models/User.js';
import {
  clearAuthCookies,
  loginUser,
  refreshUserSession,
  registerUser,
  revokeSessionByRefreshToken,
  serializeUser,
  setAuthCookies,
} from '../services/authService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import {
  loginSchema,
  preferencesSchema,
  registerSchema,
} from '../validators/authValidator.js';

/**
 * Defense-in-depth CSRF check for cookie-authenticated endpoints.
 * When a browser sends an Origin or Referer header, it must match an explicitly allowed frontend origin.
 */
function verifyRequestOrigin(req: Request): void {
  const originHeader = req.headers.origin;
  if (originHeader) {
    if (!env.frontendUrls.includes(originHeader.replace(/\/$/, ''))) {
      throw new AppError('Cross-site request rejected', 403);
    }
    return;
  }

  const refererHeader = req.headers.referer;
  if (refererHeader) {
    try {
      const refOrigin = new URL(refererHeader).origin;
      if (!env.frontendUrls.includes(refOrigin)) {
        throw new AppError('Cross-site request rejected', 403);
      }
    } catch {
      throw new AppError('Invalid request origin', 403);
    }
  }
}

export const register = asyncHandler(async (req, res: Response) => {
  const parsed = registerSchema.parse(req.body);
  const { user, accessToken, refreshToken } = await registerUser(
    parsed,
    req.headers['user-agent']
  );
  setAuthCookies(res, accessToken, refreshToken, parsed.rememberMe);
  sendSuccess(res, 'Account created successfully', { user, accessToken }, 201);
});

export const login = asyncHandler(async (req, res: Response) => {
  const parsed = loginSchema.parse(req.body);
  const { user, accessToken, refreshToken } = await loginUser(
    parsed,
    req.headers['user-agent']
  );
  setAuthCookies(res, accessToken, refreshToken, parsed.rememberMe);
  sendSuccess(res, 'Logged in successfully', { user, accessToken });
});

export const refresh = asyncHandler(async (req, res: Response) => {
  verifyRequestOrigin(req);

  const rawToken = req.cookies?.refresh_token as string | undefined;
  if (!rawToken) {
    throw new AppError('Refresh token missing', 401);
  }

  const { user, accessToken, refreshToken, rememberMe } =
    await refreshUserSession(rawToken);
  setAuthCookies(res, accessToken, refreshToken, rememberMe);
  sendSuccess(res, 'Session refreshed', { user, accessToken });
});

export const logout = asyncHandler(async (req, res: Response) => {
  verifyRequestOrigin(req);

  const rawToken = req.cookies?.refresh_token as string | undefined;
  await revokeSessionByRefreshToken(rawToken);
  clearAuthCookies(res);
  sendSuccess(res, 'Logged out successfully', null);
});

export const getMe = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const user = await User.findById(req.user?.userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }
    sendSuccess(res, 'Authenticated user retrieved', {
      user: serializeUser(user),
    });
  }
);

export const updatePreferences = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const patch = preferencesSchema.parse(req.body);
    const user = await User.findByIdAndUpdate(
      req.user?.userId,
      { $set: patch },
      { new: true, runValidators: true }
    );
    if (!user) {
      throw new AppError('User not found', 404);
    }
    sendSuccess(res, 'Preferences updated', { user: serializeUser(user) });
  }
);
