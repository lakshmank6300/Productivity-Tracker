import React from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { X } from 'lucide-react';
import { Navbar } from '../components/layout/Navbar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export const ProtectedLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const {
    isDataLoading,
    apiError,
    clearApiError,
    migrationMessage,
    clearMigrationMessage,
  } = useApp();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[var(--bg-app)] text-[var(--text-secondary)]">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-4 text-sm font-medium shadow-xs">
          Restoring your session...
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return (
    <div className="min-h-screen bg-[var(--bg-app)] text-[var(--text-primary)] transition-colors">
      <Navbar />
      <main className="mx-auto max-w-[1380px] px-3 py-5 sm:px-6 sm:py-6">
        {migrationMessage && (
          <div className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-green)]/40 bg-[var(--accent-green-soft)] px-4 py-2.5 text-xs font-medium text-[var(--accent-green-text)]">
            <span>{migrationMessage}</span>
            <button
              type="button"
              onClick={clearMigrationMessage}
              aria-label="Dismiss migration notice"
              className="rounded-full p-1 hover:bg-black/5 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {apiError && (
          <div
            role="alert"
            className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs font-medium text-rose-600 dark:text-rose-400"
          >
            <span>{apiError}</span>
            <button
              type="button"
              onClick={clearApiError}
              aria-label="Dismiss error"
              className="rounded-full p-1 hover:bg-rose-500/10 cursor-pointer"
            >
              <X size={14} />
            </button>
          </div>
        )}

        {isDataLoading ? (
          <div className="flex min-h-[320px] items-center justify-center">
            <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-4 text-sm text-[var(--text-secondary)]">
              Loading your tracker...
            </div>
          </div>
        ) : (
          <Outlet />
        )}
      </main>
    </div>
  );
};
