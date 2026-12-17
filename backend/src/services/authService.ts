import type { CookieOptions, Response } from 'express';
import bcrypt from 'bcryptjs';
import { env } from '../config/env.js';
import { Session } from '../models/Session.js';
import { User, type IUser } from '../models/User.js';
import { AppError } from '../utils/apiResponse.js';
import {
  hashToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} from '../utils/jwt.js';
import { seedUserDefaults } from './defaultUserData.js';

export function serializeUser(user: IUser) {
  return {
    id: user._id.toString(),
    fullName: user.fullName,
    email: user.email,
    theme: user.theme,
    language: user.language,
    currencySymbol: user.currencySymbol,
    weeklyWorkoutGoal: user.weeklyWorkoutGoal,
    selectedDate: user.selectedDate,
    analysisWeights: user.analysisWeights,
    migratedAt: user.migratedAt,
    createdAt: user.createdAt,
  };
}

function getCookieBaseOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.isProd,
    sameSite: env.isProd ? 'none' : 'lax',
  };
}

export function setAuthCookies(
  res: Response,
  accessToken: string,
  refreshToken: string,
  rememberMe: boolean
): void {
  const base = getCookieBaseOptions();

  res.cookie('access_token', accessToken, {
    ...base,
    path: '/',
    maxAge: 15 * 60 * 1000, // 15 minutes
  });

  res.cookie('refresh_token', refreshToken, {
    ...base,
    path: '/api/auth',
    ...(rememberMe ? { maxAge: 30 * 24 * 60 * 60 * 1000 } : {}),
  });
}

export function clearAuthCookies(res: Response): void {
  const base = getCookieBaseOptions();
  res.clearCookie('access_token', { ...base, path: '/' });
  res.clearCookie('refresh_token', { ...base, path: '/api/auth' });
}

async function createSessionTokens(
  user: IUser,
  rememberMe: boolean,
  userAgent?: string
) {
  const ttlMs = rememberMe ? 30 * 24 * 60 * 60 * 1000 : 24 * 60 * 60 * 1000;
  const session = new Session({
    userId: user._id,
    refreshTokenHash: 'pending',
    rememberMe,
    expiresAt: new Date(Date.now() + ttlMs),
    userAgent,
  });

  const refreshToken = signRefreshToken(
    {
      userId: user._id.toString(),
      sessionId: session._id.toString(),
      rememberMe,
    },
    rememberMe
  );

  session.refreshTokenHash = hashToken(refreshToken);
  await session.save();

  const accessToken = signAccessToken({
    userId: user._id.toString(),
    email: user.email,
  });

  return { accessToken, refreshToken };
}

export async function registerUser(
  input: {
    fullName: string;
    email: string;
    password: string;
    rememberMe: boolean;
  },
  userAgent?: string
) {
  const existing = await User.findOne({ email: input.email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(input.password, 12);
  const todayIso = new Date().toISOString().slice(0, 10);

  const user = await User.create({
    fullName: input.fullName,
    email: input.email.toLowerCase(),
    passwordHash,
    selectedDate: todayIso,
  });

  await seedUserDefaults(user._id);
  const tokens = await createSessionTokens(user, input.rememberMe, userAgent);
  return { user: serializeUser(user), ...tokens };
}

export async function loginUser(
  input: { email: string; password: string; rememberMe: boolean },
  userAgent?: string
) {
  const user = await User.findOne({ email: input.email.toLowerCase() });
  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new AppError('Invalid email or password', 401);
  }

  const tokens = await createSessionTokens(user, input.rememberMe, userAgent);
  return { user: serializeUser(user), ...tokens };
}

export async function refreshUserSession(rawRefreshToken: string) {
  let payload;
  try {
    payload = verifyRefreshToken(rawRefreshToken);
  } catch {
    throw new AppError('Refresh token invalid or expired', 401);
  }

  const session = await Session.findById(payload.sessionId);
  if (!session || session.revokedAt || session.expiresAt < new Date()) {
    throw new AppError('Session has expired or was revoked', 401);
  }

  const incomingHash = hashToken(rawRefreshToken);
  if (session.refreshTokenHash !== incomingHash) {
    // Reuse detected — revoke this session immediately
    session.revokedAt = new Date();
    await session.save();
    throw new AppError('Invalid refresh token — session revoked', 401);
  }

  const user = await User.findById(payload.userId);
  if (!user) {
    throw new AppError('User account not found', 401);
  }

  // Rotate refresh token
  const ttlMs = session.rememberMe
    ? 30 * 24 * 60 * 60 * 1000
    : 24 * 60 * 60 * 1000;

  const newRefreshToken = signRefreshToken(
    {
      userId: user._id.toString(),
      sessionId: session._id.toString(),
      rememberMe: session.rememberMe,
    },
    session.rememberMe
  );

  session.refreshTokenHash = hashToken(newRefreshToken);
  session.expiresAt = new Date(Date.now() + ttlMs);
  await session.save();

  const accessToken = signAccessToken({
    userId: user._id.toString(),
    email: user.email,
  });

  return {
    user: serializeUser(user),
    accessToken,
    refreshToken: newRefreshToken,
    rememberMe: session.rememberMe,
  };
}

export async function revokeSessionByRefreshToken(rawRefreshToken?: string) {
  if (!rawRefreshToken) return;
  try {
    const payload = verifyRefreshToken(rawRefreshToken);
    await Session.findByIdAndUpdate(payload.sessionId, {
      revokedAt: new Date(),
    });
  } catch {
    // Token already expired/invalid; clearing cookie is sufficient
  }
}
