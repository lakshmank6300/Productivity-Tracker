import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAccessToken, setAuthExpiredHandler } from '../services/api';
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

  useEffect(() => {
    setAuthExpiredHandler(() => {
      setUser(null);
      setAccessToken(null);
    });
    return () => setAuthExpiredHandler(null);
  }, []);

  // Check existing session on startup (cookie + refresh rotation handled by api client)
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await api.get<{ user: AuthUser }>('/auth/me');
        if (active && res?.user) {
          setUser(res.user);
        }
      } catch {
        if (active) setUser(null);
      } finally {
        if (active) setIsLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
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
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        isAuthenticated: Boolean(user),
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
