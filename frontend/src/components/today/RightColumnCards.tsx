import React, { useState } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useApp } from '../../context/AppContext';
import type { EventColor } from '../../types/tracker';
import { formatMonthDay, formatTime12h } from '../../utils/date';
import { Card } from '../ui/Card';
import { CheckCircle } from '../ui/CheckCircle';

const DOT_MAP: Record<EventColor, string> = {
  blue: 'bg-[var(--accent-blue)]',
  purple: 'bg-[var(--accent-purple)]',
  green: 'bg-[var(--accent-green)]',
  orange: 'bg-[var(--accent-orange)]',
  pink: 'bg-[var(--accent-pink)]',
};

export const RightColumnCards: React.FC = () => {
  const {
    state,
    addReminder,
    toggleReminder,
    deleteReminder,
    addHabit,
    toggleHabitDate,
    deleteHabit,
  } = useApp();

  const date = state.selectedDate;
  const [newReminder, setNewReminder] = useState('');
  const [showRemInput, setShowRemInput] = useState(false);

  const [newHabit, setNewHabit] = useState('');
  const [showHabitInput, setShowHabitInput] = useState(false);

  const upcomingEvents = [...state.calendarEvents]
    .filter((ev) => ev.date >= date)
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 4);

  const habitsDoneCount = state.habits.filter((h) => Boolean(h.completedDates[date])).length;

  const handleAddReminder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReminder.trim()) return;
    addReminder(newReminder.trim(), date);
    setNewReminder('');
    setShowRemInput(false);
  };

  const handleAddHabit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHabit.trim()) return;
    addHabit(newHabit.trim());
    setNewHabit('');
    setShowHabitInput(false);
  };

  return (
    <div className="flex flex-col gap-4">
      {/* F. Coming up */}
      <Card padding="sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Coming up</h2>
          <Link
            to="/calendar"
            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            Calendar <ArrowRight size={12} />
          </Link>
        </div>

        {upcomingEvents.length === 0 ? (
          <p className="py-3 text-xs text-[var(--text-muted)]">No upcoming events scheduled.</p>
        ) : (
          <div className="space-y-2.5">
            {upcomingEvents.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-2 rounded-2xl bg-[var(--bg-input)] px-3 py-2"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT_MAP[ev.color]}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                      {ev.title}
                    </p>
                    <p className="text-[11px] text-[var(--text-secondary)]">
                      {formatMonthDay(ev.date)}
                      {ev.time ? ` · ${formatTime12h(ev.time)}` : ''}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* G. Reminders */}
      <Card padding="sm">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Reminders</h2>
          <button
            type="button"
            onClick={() => setShowRemInput((v) => !v)}
            aria-label="Add reminder"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Plus size={14} />
          </button>
        </div>

        {showRemInput && (
          <form onSubmit={handleAddReminder} className="mb-3 flex gap-1.5">
            <input
              type="text"
              value={newReminder}
              onChange={(e) => setNewReminder(e.target.value)}
              placeholder="Add reminder..."
              className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--pill-active-bg)] px-3 py-1.5 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Add
            </button>
          </form>
        )}

        {state.reminders.length === 0 ? (
          <p className="py-2 text-xs text-[var(--text-muted)]">All caught up.</p>
        ) : (
          <div className="space-y-2">
            {state.reminders.map((rem) => (
              <div
                key={rem.id}
                className="group flex items-center justify-between gap-2 rounded-xl py-0.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle
                    size="sm"
                    checked={rem.completed}
                    onChange={() => toggleReminder(rem.id)}
                    label={`Toggle ${rem.title}`}
                  />
                  <span
                    className={`truncate text-xs sm:text-sm ${
                      rem.completed
                        ? 'text-[var(--text-muted)] line-through'
                        : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {rem.title}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteReminder(rem.id)}
                  aria-label={`Delete ${rem.title}`}
                  className="opacity-0 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-rose-500 transition-opacity cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* H. Habits */}
      <Card padding="sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h2 className="text-base font-semibold text-[var(--text-primary)]">Habits</h2>
            <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)] tabular-nums">
              {habitsDoneCount}/{state.habits.length}
            </span>
          </div>
          <button
            type="button"
            onClick={() => setShowHabitInput((v) => !v)}
            aria-label="Add habit"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Plus size={14} />
          </button>
        </div>

        {showHabitInput && (
          <form onSubmit={handleAddHabit} className="mb-3 flex gap-1.5">
            <input
              type="text"
              value={newHabit}
              onChange={(e) => setNewHabit(e.target.value)}
              placeholder="New daily habit..."
              className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              autoFocus
            />
            <button
              type="submit"
              className="rounded-xl bg-[var(--pill-active-bg)] px-3 py-1.5 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Add
            </button>
          </form>
        )}

        <div className="space-y-2">
          {state.habits.map((hab) => {
            const done = Boolean(hab.completedDates[date]);
            return (
              <div
                key={hab.id}
                className="group flex items-center justify-between gap-2 rounded-xl py-0.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle
                    size="sm"
                    checked={done}
                    onChange={() => toggleHabitDate(hab.id, date)}
                    label={`Toggle ${hab.name}`}
                  />
                  <span
                    className={`truncate text-xs sm:text-sm ${
                      done ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {hab.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteHabit(hab.id)}
                  aria-label={`Delete ${hab.name}`}
                  className="opacity-0 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-rose-500 transition-opacity cursor-pointer"
                >
                  <Trash2 size={12} />
                </button>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
};
