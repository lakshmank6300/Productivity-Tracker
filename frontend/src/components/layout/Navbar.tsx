import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  Dumbbell,
  Globe,
  Loader2,
  LogOut,
  Menu,
  Monitor,
  Moon,
  ScrollText,
  ShoppingCart,
  Sparkles,
  Sun,
  User,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { LanguageCode, NavSection, ThemeMode } from '../../types/tracker';
import { getNavLabel } from '../../utils/i18n';
import { PebbleStackIllustration } from '../ui/PebbleStackIllustration';

export const NAV_ITEMS: {
  id: NavSection;
  path: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { id: 'today', path: '/today', icon: Sun },
  { id: 'work', path: '/work', icon: Briefcase },
  { id: 'calendar', path: '/calendar', icon: Calendar },
  { id: 'groceries', path: '/groceries', icon: ShoppingCart },
  { id: 'diet', path: '/diet', icon: Utensils },
  { id: 'self-care', path: '/self-care', icon: Sparkles },
  { id: 'fitness', path: '/fitness', icon: Dumbbell },
  { id: 'notebook', path: '/notebook', icon: BookOpen },
  { id: 'money', path: '/money', icon: Wallet },
  { id: 'rules', path: '/rules', icon: ScrollText },
  { id: 'analysis', path: '/analysis', icon: BarChart3 },
];

export const Navbar: React.FC = () => {
  const { state, syncStatus, setTheme, setLanguage } = useApp();
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const themeRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemeMenuOpen(false);
      }
      if (langRef.current && !langRef.current.contains(e.target as Node)) {
        setLangMenuOpen(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  // Automatically close mobile drawer when route changes
  useEffect(() => {
    setDrawerOpen(false);
  }, [location.pathname]);

  // Escape key & background scroll lock while mobile drawer is open
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  // Close drawer automatically if resized up to full desktop pill nav
  useEffect(() => {
    const mql = window.matchMedia('(min-width: 1280px)');
    const onChange = (e: MediaQueryListEvent) => {
      if (e.matches) setDrawerOpen(false);
    };
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, []);

  const currentNav =
    NAV_ITEMS.find((item) => location.pathname === item.path) ||
    NAV_ITEMS.find((item) => location.pathname.startsWith(`${item.path}/`)) ||
    NAV_ITEMS[0];

  const themeOptions: { value: ThemeMode; label: string; icon: React.ReactNode }[] = [
    { value: 'light', label: 'Light', icon: <Sun size={14} /> },
    { value: 'dark', label: 'Dark', icon: <Moon size={14} /> },
    { value: 'system', label: 'System', icon: <Monitor size={14} /> },
  ];

  const currentThemeIcon =
    state.theme === 'dark' ? (
      <Moon size={15} />
    ) : state.theme === 'system' ? (
      <Monitor size={15} />
    ) : (
      <Sun size={15} />
    );

  const languages: { code: LanguageCode; label: string }[] = [
    { code: 'EN', label: 'English (EN)' },
    { code: 'ES', label: 'Español (ES)' },
    { code: 'FR', label: 'Français (FR)' },
  ];

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    setUserMenuOpen(false);
    setDrawerOpen(false);
    try {
      await logout();
      showToast('Signed out successfully.', 'info');
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  const dropdownMotion = {
    initial: { opacity: 0, y: -6, scale: 0.96 },
    animate: { opacity: 1, y: 0, scale: 1 },
    exit: { opacity: 0, y: -4, scale: 0.96 },
    transition: { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const },
  };

  const CurrentIcon = currentNav.icon;

  return (
    <>
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)]/70 bg-[var(--bg-app)]/90 backdrop-blur-md transition-colors">
        <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-2.5 sm:px-4 sm:py-3 2xl:px-6">
          {/* Left: Hamburger (mobile/tablet < xl) + Back + Desktop Pill Nav (xl+) */}
          <div className="flex min-w-0 flex-1 items-center gap-2">
            {/* Mobile / Tablet Hamburger button */}
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Open navigation menu"
              aria-expanded={drawerOpen}
              aria-controls="mobile-nav-drawer"
              className="flex xl:hidden h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-card-elevated)] cursor-pointer"
            >
              <Menu size={17} />
            </button>

            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              title="Back"
              className="hidden sm:flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-card-elevated)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ArrowLeft size={16} />
            </button>

            {/* Compact mobile/tablet current section indicator */}
            <div className="flex xl:hidden min-w-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] shadow-xs">
              <CurrentIcon size={13} className="shrink-0 text-[var(--text-secondary)]" />
              <span className="truncate">{getNavLabel(state.language, currentNav.id)}</span>
            </div>

            {/* Preserved Desktop 11-pill horizontal navigation (xl+) */}
            <nav
              aria-label="Primary navigation"
              className="no-scrollbar hidden xl:flex min-w-0 items-center gap-0.5 2xl:gap-1 overflow-x-auto rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs"
            >
              {NAV_ITEMS.map(({ id, path, icon: Icon }) => {
                const isActive =
                  location.pathname === path || location.pathname.startsWith(`${path}/`);
                return (
                  <NavLink
                    key={id}
                    to={path}
                    className={`relative inline-flex shrink-0 items-center gap-1 2xl:gap-1.5 rounded-full px-2.5 2xl:px-3 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      isActive
                        ? 'text-[var(--pill-active-text)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="desktop-nav-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 rounded-full bg-[var(--pill-active-bg)] shadow-xs"
                        aria-hidden="true"
                      />
                    )}
                    <Icon size={13} className="relative z-10" />
                    <span className="relative z-10">{getNavLabel(state.language, id)}</span>
                  </NavLink>
                );
              })}
            </nav>
          </div>

          {/* Right: Language, Theme, Sync status, User Menu */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Language Selector */}
            <div className="relative" ref={langRef}>
              <button
                type="button"
                onClick={() => {
                  setLangMenuOpen((v) => !v);
                  setThemeMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                aria-label="Language selector"
                aria-expanded={langMenuOpen}
                className="inline-flex h-9 items-center gap-1 sm:gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 sm:px-3 text-xs font-medium text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-card-elevated)] cursor-pointer"
              >
                <Globe size={13} className="text-[var(--text-secondary)]" />
                <span className="hidden xs:inline sm:inline">{state.language}</span>
              </button>

              <AnimatePresence>
                {langMenuOpen && (
                  <motion.div
                    {...dropdownMotion}
                    className="absolute right-0 mt-2 w-40 origin-top-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg z-40"
                  >
                    {languages.map((l) => (
                      <button
                        key={l.code}
                        type="button"
                        onClick={() => {
                          setLanguage(l.code);
                          setLangMenuOpen(false);
                          showToast(`Language changed to ${l.code}`, 'info');
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <span>{l.label}</span>
                        {state.language === l.code && <Check size={13} />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Theme Selector */}
            <div className="relative" ref={themeRef}>
              <button
                type="button"
                onClick={() => {
                  setThemeMenuOpen((v) => !v);
                  setLangMenuOpen(false);
                  setUserMenuOpen(false);
                }}
                aria-label="Theme selector"
                aria-expanded={themeMenuOpen}
                title={`Theme: ${state.theme}`}
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-card-elevated)] cursor-pointer"
              >
                {currentThemeIcon}
                <span className="hidden md:inline capitalize">{state.theme}</span>
              </button>

              <AnimatePresence>
                {themeMenuOpen && (
                  <motion.div
                    {...dropdownMotion}
                    className="absolute right-0 mt-2 w-36 origin-top-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg z-40"
                  >
                    {themeOptions.map((opt) => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          setTheme(opt.value);
                          setThemeMenuOpen(false);
                        }}
                        className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2">
                          {opt.icon}
                          {opt.label}
                        </span>
                        {state.theme === opt.value && <Check size={13} />}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Sync Status */}
            <div
              className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-secondary)] shadow-xs"
              title="Synced with MongoDB"
            >
              {syncStatus === 'saving' ? (
                <Loader2 size={12} className="animate-spin text-amber-500" />
              ) : (
                <span
                  className={`h-2 w-2 rounded-full ${
                    syncStatus === 'error' ? 'bg-rose-500' : 'bg-[var(--accent-green)]'
                  }`}
                />
              )}
              <span>
                {syncStatus === 'saving'
                  ? 'Saving...'
                  : syncStatus === 'error'
                  ? 'Sync error'
                  : 'In sync'}
              </span>
            </div>

            {/* User Profile & Logout */}
            {user && (
              <div className="relative" ref={userRef}>
                <button
                  type="button"
                  onClick={() => {
                    setUserMenuOpen((v) => !v);
                    setThemeMenuOpen(false);
                    setLangMenuOpen(false);
                  }}
                  aria-label="Account menu"
                  aria-expanded={userMenuOpen}
                  className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-card-elevated)] cursor-pointer"
                >
                  <User size={13} className="text-[var(--text-secondary)]" />
                  <span className="hidden sm:inline max-w-[100px] truncate">
                    {user.fullName.split(' ')[0]}
                  </span>
                </button>

                <AnimatePresence>
                  {userMenuOpen && (
                    <motion.div
                      {...dropdownMotion}
                      className="absolute right-0 mt-2 w-56 origin-top-right rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 shadow-lg z-40"
                    >
                      <div className="border-b border-[var(--border-subtle)] px-2.5 pb-2 mb-1.5">
                        <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                          {user.fullName}
                        </p>
                        <p className="truncate text-[11px] text-[var(--text-secondary)]">
                          {user.email}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={loggingOut}
                        onClick={handleLogout}
                        className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                      >
                        {loggingOut ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <LogOut size={13} />
                        )}
                        Sign out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Responsive Left-Side Navigation Drawer (< xl) */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 xl:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
            {/* Semi-transparent overlay */}
            <motion.div
              key="drawer-overlay"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
            />

            {/* Slide-in Drawer Panel */}
            <motion.aside
              id="mobile-nav-drawer"
              key="drawer-panel"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 390, damping: 36 }}
              className="relative flex h-full w-[min(280px,82vw)] flex-col border-r border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-2xl"
            >
              {/* Drawer Header */}
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] px-4 py-3.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <PebbleStackIllustration className="h-8 w-11 shrink-0" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--text-primary)]">
                      Life Planner
                    </p>
                    <p className="truncate text-[11px] text-[var(--text-secondary)]">
                      Productivity Tracker
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Close navigation menu"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <X size={18} />
                </button>
              </div>

              {/* Scrollable Nav Items */}
              <nav
                aria-label="Mobile navigation"
                className="flex-1 overflow-y-auto px-3 py-3 space-y-1"
              >
                {NAV_ITEMS.map(({ id, path, icon: Icon }) => {
                  const isActive =
                    location.pathname === path || location.pathname.startsWith(`${path}/`);
                  return (
                    <NavLink
                      key={id}
                      to={path}
                      onClick={() => setDrawerOpen(false)}
                      className={`group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] hover:translate-x-0.5'
                      }`}
                    >
                      <Icon size={17} className="shrink-0" />
                      <span className="truncate">{getNavLabel(state.language, id)}</span>
                    </NavLink>
                  );
                })}
              </nav>

              {/* Drawer Footer: Sync + User Info + Sign Out */}
              <div className="border-t border-[var(--border-subtle)] p-3 space-y-2.5">
                <div className="flex items-center justify-between rounded-2xl bg-[var(--bg-subtle)]/70 px-3 py-2 text-xs text-[var(--text-secondary)]">
                  <span className="inline-flex items-center gap-2 font-medium">
                    {syncStatus === 'saving' ? (
                      <Loader2 size={12} className="animate-spin text-amber-500" />
                    ) : (
                      <span
                        className={`h-2 w-2 rounded-full ${
                          syncStatus === 'error' ? 'bg-rose-500' : 'bg-[var(--accent-green)]'
                        }`}
                      />
                    )}
                    {syncStatus === 'saving'
                      ? 'Saving changes...'
                      : syncStatus === 'error'
                      ? 'Sync error'
                      : 'Synced with MongoDB'}
                  </span>
                </div>

                {user && (
                  <div className="flex items-center justify-between gap-2 px-1">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[var(--text-primary)]">
                        {user.fullName}
                      </p>
                      <p className="truncate text-[11px] text-[var(--text-secondary)]">
                        {user.email}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={loggingOut}
                      onClick={handleLogout}
                      aria-label="Sign out"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                    >
                      {loggingOut ? (
                        <Loader2 size={12} className="animate-spin" />
                      ) : (
                        <LogOut size={12} />
                      )}
                      <span>Sign out</span>
                    </button>
                  </div>
                )}
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};
