import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Check,
  Dumbbell,
  Globe,
  LogOut,
  Monitor,
  Moon,
  ScrollText,
  ShoppingCart,
  Sparkles,
  Sun,
  User,
  Utensils,
  Wallet,
} from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import { useAuth } from '../../context/AuthContext';
import type { LanguageCode, NavSection, ThemeMode } from '../../types/tracker';
import { getNavLabel } from '../../utils/i18n';

const NAV_ITEMS: {
  id: NavSection;
  path: string;
  icon: React.ComponentType<{ size?: number }>;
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
  const navigate = useNavigate();

  const [themeMenuOpen, setThemeMenuOpen] = useState(false);
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const themeRef = useRef<HTMLDivElement>(null);
  const langRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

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
    setUserMenuOpen(false);
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)]/70 bg-[var(--bg-app)]/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1440px] items-center justify-between gap-2 px-3 py-3 lg:px-4 2xl:px-6">
        {/* Left: Back + Main Navigation */}
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="Go back"
            title="Back"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] shadow-xs hover:bg-[var(--bg-card-elevated)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
          >
            <ArrowLeft size={16} />
          </button>

          <nav
            aria-label="Primary navigation"
            className="no-scrollbar flex min-w-0 items-center gap-0.5 2xl:gap-1 overflow-x-auto rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs"
          >
            {NAV_ITEMS.map(({ id, path, icon: Icon }) => (
              <NavLink
                key={id}
                to={path}
                className={({ isActive }) =>
                  `inline-flex shrink-0 items-center gap-1 2xl:gap-1.5 rounded-full px-2.5 2xl:px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
                    isActive
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                      : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]/70 hover:text-[var(--text-primary)]'
                  }`
                }
              >
                <Icon size={13} />
                <span>{getNavLabel(state.language, id)}</span>
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Right: Language, Theme, Sync status, User Menu */}
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {/* Language Selector */}
          <div className="relative" ref={langRef}>
            <button
              type="button"
              onClick={() => setLangMenuOpen((v) => !v)}
              aria-label="Language selector"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-card-elevated)] transition-colors cursor-pointer"
            >
              <Globe size={13} className="text-[var(--text-secondary)]" />
              <span>{state.language}</span>
            </button>

            {langMenuOpen && (
              <div className="absolute right-0 mt-2 w-40 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg z-40">
                {languages.map((l) => (
                  <button
                    key={l.code}
                    type="button"
                    onClick={() => {
                      setLanguage(l.code);
                      setLangMenuOpen(false);
                    }}
                    className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <span>{l.label}</span>
                    {state.language === l.code && <Check size={13} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Theme Selector */}
          <div className="relative" ref={themeRef}>
            <button
              type="button"
              onClick={() => setThemeMenuOpen((v) => !v)}
              aria-label="Theme selector"
              title={`Theme: ${state.theme}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-card-elevated)] transition-colors cursor-pointer"
            >
              {currentThemeIcon}
              <span className="hidden md:inline capitalize">{state.theme}</span>
            </button>

            {themeMenuOpen && (
              <div className="absolute right-0 mt-2 w-36 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg z-40">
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
              </div>
            )}
          </div>

          {/* Sync Status */}
          <div
            className="hidden lg:inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-secondary)] shadow-xs"
            title="Synced with MongoDB"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                syncStatus === 'saving'
                  ? 'bg-amber-400 animate-pulse'
                  : syncStatus === 'error'
                  ? 'bg-rose-500'
                  : 'bg-[var(--accent-green)]'
              }`}
            />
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
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-label="Account menu"
                className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 sm:px-3 text-xs font-medium text-[var(--text-primary)] shadow-xs hover:bg-[var(--bg-card-elevated)] transition-colors cursor-pointer"
              >
                <User size={13} className="text-[var(--text-secondary)]" />
                <span className="hidden sm:inline max-w-[100px] truncate">
                  {user.fullName.split(' ')[0]}
                </span>
              </button>

              {userMenuOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 shadow-lg z-40">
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
                    onClick={handleLogout}
                    className="flex w-full items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                  >
                    <LogOut size={13} />
                    Sign out
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
