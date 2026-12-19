import React from 'react';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import {
  addDays,
  formatWeekRange,
  formatWeekdayShort,
  getTodayISO,
  getWeekDays,
  parseISODate,
} from '../../utils/date';

interface WeekDateSelectorProps {
  selectedDate: string;
  onSelectDate: (date: string) => void;
  getDaySubtitle?: (date: string) => string | undefined;
  rightSlot?: React.ReactNode;
}

export const WeekDateSelector: React.FC<WeekDateSelectorProps> = ({
  selectedDate,
  onSelectDate,
  getDaySubtitle,
  rightSlot,
}) => {
  const days = getWeekDays(selectedDate);
  const todayIso = getTodayISO();

  return (
    <div className="space-y-3">
      {/* Top week navigation bar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 shadow-xs">
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, -7))}
              aria-label="Previous week"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] tabular-nums">
              {formatWeekRange(selectedDate)}
            </span>
            <button
              type="button"
              onClick={() => onSelectDate(addDays(selectedDate, 7))}
              aria-label="Next week"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>

          <button
            type="button"
            onClick={() => onSelectDate(todayIso)}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs sm:text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            Today
          </button>
        </div>

        {rightSlot && <div>{rightSlot}</div>}
      </div>

      {/* 7-day selector strip */}
      <div className="grid grid-cols-7 gap-1 sm:gap-2.5">
        {days.map((iso) => {
          const isSelected = iso === selectedDate;
          const isToday = iso === todayIso;
          const dayNum = parseISODate(iso).getDate();
          const dayName = formatWeekdayShort(iso);
          const subtitle = getDaySubtitle?.(iso);

          return (
            <button
              key={iso}
              type="button"
              onClick={() => onSelectDate(iso)}
              className={`relative group flex flex-col items-center justify-center rounded-2xl border px-1 py-2 sm:px-3 sm:py-3 text-center cursor-pointer overflow-hidden ${
                isSelected
                  ? 'border-transparent text-[var(--pill-active-text)] shadow-sm'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-card-elevated)]'
              }`}
            >
              {isSelected && (
                <motion.span
                  layoutId="week-selector-active-bg"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-0 rounded-2xl bg-[var(--pill-active-bg)]"
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative z-10 text-[10px] sm:text-xs font-medium ${
                  isSelected
                    ? 'opacity-80'
                    : isToday
                    ? 'text-[var(--accent-green-text)]'
                    : 'text-[var(--text-secondary)]'
                }`}
              >
                {dayName}
              </span>
              <span className="relative z-10 mt-0.5 text-sm sm:text-xl font-semibold tabular-nums leading-tight">
                {dayNum}
              </span>
              {subtitle ? (
                <span
                  className={`relative z-10 mt-0.5 hidden sm:block max-w-full truncate text-[10px] leading-tight ${
                    isSelected ? 'opacity-75' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {subtitle}
                </span>
              ) : (
                <span className="relative z-10 mt-0.5 hidden sm:block text-[10px] opacity-0">
                  -
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
};
