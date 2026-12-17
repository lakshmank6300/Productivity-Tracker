import type { Response } from 'express';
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
  const rawToken =
    (req.cookies?.refresh_token as string | undefined) ||
    (req.body?.refreshToken as string | undefined);

  if (!rawToken) {
    throw new AppError('Refresh token missing', 401);
  }

  const { user, accessToken, refreshToken, rememberMe } =
    await refreshUserSession(rawToken);
  setAuthCookies(res, accessToken, refreshToken, rememberMe);
  sendSuccess(res, 'Session refreshed', { user, accessToken });
});

export const logout = asyncHandler(async (req, res: Response) => {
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
