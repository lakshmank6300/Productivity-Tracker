import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  api,
  refreshSession,
  setAccessToken,
  setAuthExpiredHandler,
  setServerWakingHandler,
} from '../services/api';
import type { AnalysisWeights, LanguageCode, ThemeMode } from '../types/tracker';

export interface AuthUser {
  id: string;
  fullName: string;
  email: string;
  theme: ThemeMode;
  language: LanguageCode;
  currencySymbol: '₹' | '$';
  weeklyWorkoutGoal: number;
  selectedDate: string;
  analysisWeights: AnalysisWeights;
  migratedAt?: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  isServerWaking: boolean;
  sessionError: string | null;
  retrySession: () => Promise<void>;
  login: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  register: (
    fullName: string,
    email: string,
    password: string,
    confirmPassword: string,
    rememberMe: boolean
  ) => Promise<void>;
  logout: () => Promise<void>;
  setUser: React.Dispatch<React.SetStateAction<AuthUser | null>>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isServerWaking, setIsServerWaking] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  useEffect(() => {
    setAuthExpiredHandler(() => {
      setUser(null);
      setAccessToken(null);
      setSessionError(null);
    });
    setServerWakingHandler((waking) => {
      setIsServerWaking(waking);
    });
    return () => {
      setAuthExpiredHandler(null);
      setServerWakingHandler(null);
    };
  }, []);

  const restoreSession = useCallback(async () => {
    setSessionError(null);
    setIsLoading(true);
    try {
      const result = await refreshSession();
      if (result.status === 'ok') {
        const refreshedUser = result.user as AuthUser | null;
        if (refreshedUser) {
          setUser(refreshedUser);
        } else {
          // Fallback if refresh response omitted user
          const meRes = await api.get<{ user: AuthUser }>('/auth/me', true);
          if (meRes?.user) setUser(meRes.user);
        }
        setSessionError(null);
      } else if (result.status === 'unauthenticated') {
        setUser(null);
        setSessionError(null);
      } else {
        // Transient network / Render cold-start error: do NOT claim user is logged out
        setSessionError(result.message);
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Restore session once on startup using HTTP-only refresh cookie
  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  // If initial startup hit a transient cold start, automatically retry once after 4s
  useEffect(() => {
    if (!sessionError || user) return;
    const timer = window.setTimeout(() => {
      void restoreSession();
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [sessionError, user, restoreSession]);

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      setSessionError(null);
      const res = await api.post<{ user: AuthUser; accessToken: string }>(
        '/auth/login',
        { email, password, rememberMe },
        true
      );
      setAccessToken(res.accessToken);
      setUser(res.user);
    },
    []
  );

  const register = useCallback(
    async (
      fullName: string,
      email: string,
      password: string,
      confirmPassword: string,
      rememberMe: boolean
    ) => {
      setSessionError(null);
      const res = await api.post<{ user: AuthUser; accessToken: string }>(
        '/auth/register',
        { fullName, email, password, confirmPassword, rememberMe },
        true
      );
      setAccessToken(res.accessToken);
      setUser(res.user);
    },
    []
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout', undefined, true);
    } finally {
      setAccessToken(null);
      setUser(null);
      setSessionError(null);
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
        isServerWaking,
        sessionError,
        retrySession: restoreSession,
        login,
        register,
        logout,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
