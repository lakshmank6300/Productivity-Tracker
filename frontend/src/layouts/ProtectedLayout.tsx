import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Loader2, X } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { Navbar } from '../components/layout/Navbar';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export const ProtectedLayout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();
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
        <div className="animate-fade-up inline-flex items-center gap-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-4 text-sm font-medium shadow-xs">
          <Loader2 size={16} className="animate-spin text-[var(--text-secondary)]" />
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
      <main className="mx-auto max-w-[1380px] px-3 py-4 sm:px-6 sm:py-6">
        <AnimatePresence>
          {migrationMessage && (
            <motion.div
              key="migration-banner"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mb-4 flex items-center justify-between gap-3 rounded-2xl border border-[var(--accent-green)]/40 bg-[var(--accent-green-soft)] px-4 py-2.5 text-xs font-medium text-[var(--accent-green-text)]"
            >
              <span>{migrationMessage}</span>
              <button
                type="button"
                onClick={clearMigrationMessage}
                aria-label="Dismiss migration notice"
                className="rounded-full p-1 hover:bg-black/5 cursor-pointer"
              >
                <X size={14} />
              </button>
            </motion.div>
          )}

          {apiError && (
            <motion.div
              key="api-error-banner"
              role="alert"
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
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
            </motion.div>
          )}
        </AnimatePresence>

        {isDataLoading ? (
          <div className="flex min-h-[320px] items-center justify-center">
            <div className="animate-fade-up inline-flex items-center gap-2.5 rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-4 text-sm text-[var(--text-secondary)] shadow-xs">
              <Loader2 size={16} className="animate-spin text-[var(--text-secondary)]" />
              Loading your tracker...
            </div>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.19, ease: [0.22, 1, 0.36, 1] }}
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        )}
      </main>
    </div>
  );
};
