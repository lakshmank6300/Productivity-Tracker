import React from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, Home, Moon, Sun } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { PebbleStackIllustration } from '../components/ui/PebbleStackIllustration';
import { useApp } from '../context/AppContext';
import { useAuth } from '../context/AuthContext';

export const NotFoundPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const { resolvedTheme, setTheme } = useApp();
  const navigate = useNavigate();

  const homePath = isAuthenticated ? '/today' : '/login';
  const homeLabel = isAuthenticated ? 'Back to Today' : 'Go to Sign in';

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-[var(--bg-app)] px-4 py-10 text-center transition-colors">
      <div className="absolute right-4 top-4 sm:right-5 sm:top-5">
        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
          aria-label="Toggle theme"
          className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          {resolvedTheme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <Card padding="lg" className="space-y-4">
          <div className="flex flex-col items-center">
            <PebbleStackIllustration className="h-16 w-28" />
            <span className="mt-2 rounded-full bg-[var(--bg-subtle)] px-3 py-1 text-xs font-semibold tracking-wide text-[var(--text-secondary)] tabular-nums">
              404 · Page not found
            </span>
            <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--text-primary)]">
              We couldn&apos;t find that page
            </h1>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              The route you opened doesn&apos;t exist or may have been moved.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card-elevated)] px-4 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ArrowLeft size={14} />
              Go back
            </button>
            <Link
              to={homePath}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-xs font-medium text-[var(--pill-active-text)] hover:opacity-90"
            >
              <Home size={14} />
              {homeLabel}
            </Link>
          </div>
        </Card>
      </motion.div>
    </div>
  );
};
