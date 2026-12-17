import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { useApp } from '../context/AppContext';
import type { CalendarEvent, EventColor } from '../types/tracker';
import {
  addMonths,
  formatMonthDay,
  formatMonthYear,
  formatTime12h,
  getMonthGrid,
  getTodayISO,
  parseISODate,
} from '../utils/date';

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const EVENT_PILL_STYLES: Record<EventColor, string> = {
  blue: 'bg-[var(--accent-blue-soft)] text-[var(--accent-blue-text)]',
  purple: 'bg-[var(--accent-purple-soft)] text-[var(--accent-purple-text)]',
  green: 'bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]',
  orange: 'bg-[var(--accent-orange-soft)] text-[var(--accent-orange-text)]',
  pink: 'bg-[var(--accent-pink-soft)] text-[var(--accent-pink-text)]',
};

const EVENT_DOT_STYLES: Record<EventColor, string> = {
  blue: 'bg-[var(--accent-blue)]',
  purple: 'bg-[var(--accent-purple)]',
  green: 'bg-[var(--accent-green)]',
  orange: 'bg-[var(--accent-orange)]',
  pink: 'bg-[var(--accent-pink)]',
};

export const CalendarPage: React.FC = () => {
  const { state, setSelectedDate, addCalendarEvent, updateCalendarEvent, deleteCalendarEvent } =
    useApp();

  const [monthCursor, setMonthCursor] = useState(state.selectedDate);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CalendarEvent | null>(null);

  const [title, setTitle] = useState('');
  const [evDate, setEvDate] = useState(state.selectedDate);
  const [evTime, setEvTime] = useState('10:00');
  const [evDesc, setEvDesc] = useState('');
  const [evColor, setEvColor] = useState<EventColor>('blue');
  const [evHighlight, setEvHighlight] = useState(true);
  const [error, setError] = useState('');

  const grid = useMemo(() => getMonthGrid(monthCursor), [monthCursor]);
  const todayIso = getTodayISO();

  const currentMonthPrefix = monthCursor.slice(0, 7); // YYYY-MM
  const monthHighlights = useMemo(
    () =>
      state.calendarEvents
        .filter((e) => e.date.startsWith(currentMonthPrefix))
        .sort((a, b) => a.date.localeCompare(b.date)),
    [state.calendarEvents, currentMonthPrefix]
  );

  const openAdd = (date = state.selectedDate) => {
    setEditingEvent(null);
    setTitle('');
    setEvDate(date);
    setEvTime('10:00');
    setEvDesc('');
    setEvColor('blue');
    setEvHighlight(true);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (ev: CalendarEvent) => {
    setEditingEvent(ev);
    setTitle(ev.title);
    setEvDate(ev.date);
    setEvTime(ev.time || '');
    setEvDesc(ev.description || '');
    setEvColor(ev.color);
    setEvHighlight(Boolean(ev.highlight));
    setError('');
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter an event title.');
      return;
    }
    if (editingEvent) {
      updateCalendarEvent(editingEvent.id, {
        title: title.trim(),
        date: evDate,
        time: evTime || undefined,
        description: evDesc.trim() || undefined,
        color: evColor,
        highlight: evHighlight,
      });
    } else {
      addCalendarEvent({
        title: title.trim(),
        date: evDate,
        time: evTime || undefined,
        description: evDesc.trim() || undefined,
        color: evColor,
        highlight: evHighlight,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Top Bar matching Frame 00:04 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMonthCursor(addMonths(monthCursor, -1))}
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <h1 className="px-2 text-xl sm:text-2xl font-semibold text-[var(--text-primary)]">
            {formatMonthYear(monthCursor)}
          </h1>
          <button
            type="button"
            onClick={() => setMonthCursor(addMonths(monthCursor, 1))}
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>

          <button
            type="button"
            onClick={() => {
              setMonthCursor(todayIso);
              setSelectedDate(todayIso);
            }}
            className="ml-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            Today
          </button>
        </div>

        <button
          type="button"
          onClick={() => openAdd(state.selectedDate)}
          className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--pill-active-text)] hover:opacity-90 cursor-pointer"
        >
          <Plus size={15} />
          Add event
        </button>
      </div>

      {/* Monthly Calendar Card */}
      <Card padding="sm" className="sm:p-5">
        {/* Weekday header */}
        <div className="mb-2 grid grid-cols-7 gap-1.5 sm:gap-2">
          {WEEKDAYS.map((day) => (
            <div
              key={day}
              className="py-1 text-center text-[11px] sm:text-xs font-medium text-[var(--text-secondary)]"
            >
              {day}
            </div>
          ))}
        </div>

        {/* 7x6 Rounded Date Cells */}
        <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
          {grid.map(({ date, inCurrentMonth }) => {
            const dayNum = parseISODate(date).getDate();
            const isSelected = date === state.selectedDate;
            const isToday = date === todayIso;
            const dayEvents = state.calendarEvents.filter((e) => e.date === date);

            return (
              <div
                key={date}
                onClick={() => setSelectedDate(date)}
                onDoubleClick={() => openAdd(date)}
                className={`group min-h-[76px] sm:min-h-[108px] rounded-2xl border p-1.5 sm:p-2 transition-all cursor-pointer ${
                  isSelected
                    ? 'border-[var(--text-primary)] bg-[var(--bg-card-elevated)] ring-1 ring-[var(--text-primary)]'
                    : inCurrentMonth
                    ? 'border-[var(--border-subtle)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]'
                    : 'border-transparent bg-[var(--bg-subtle)]/40 opacity-50'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
                      isToday
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                        : isSelected
                        ? 'font-semibold text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)]'
                    }`}
                  >
                    {dayNum}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedDate(date);
                      openAdd(date);
                    }}
                    aria-label={`Add event on ${date}`}
                    className="opacity-0 group-hover:opacity-100 flex h-5 w-5 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Plus size={12} />
                  </button>
                </div>

                <div className="mt-1 space-y-1">
                  {dayEvents.slice(0, 3).map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        openEdit(ev);
                      }}
                      className={`block w-full truncate rounded-lg px-1.5 py-0.5 text-left text-[10px] sm:text-[11px] font-medium cursor-pointer ${EVENT_PILL_STYLES[ev.color]}`}
                    >
                      {ev.title}
                    </button>
                  ))}
                  {dayEvents.length > 3 && (
                    <div className="px-1 text-[10px] text-[var(--text-muted)]">
                      +{dayEvents.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* This month's highlights */}
      <Card>
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              This month&apos;s highlights
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {monthHighlights.length} event{monthHighlights.length === 1 ? '' : 's'} in{' '}
              {formatMonthYear(monthCursor)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => openAdd(state.selectedDate)}
            className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Plus size={13} /> Add
          </button>
        </div>

        {monthHighlights.length === 0 ? (
          <p className="py-4 text-xs text-[var(--text-muted)]">
            No events scheduled for this month yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {monthHighlights.map((ev) => (
              <div
                key={ev.id}
                className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${EVENT_DOT_STYLES[ev.color]}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                      {ev.title}
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {formatMonthDay(ev.date)}
                      {ev.time ? ` · ${formatTime12h(ev.time)}` : ''}
                    </p>
                    {ev.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-[var(--text-muted)]">
                        {ev.description}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(ev)}
                    aria-label={`Edit ${ev.title}`}
                    className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Pencil size={13} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(ev)}
                    aria-label={`Delete ${ev.title}`}
                    className="rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Event Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingEvent ? 'Edit event' : 'Add calendar event'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Event title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Team meeting at 11am"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Date
              </label>
              <input
                type="date"
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Time (optional)
              </label>
              <input
                type="time"
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Description (optional)
            </label>
            <input
              type="text"
              value={evDesc}
              onChange={(e) => setEvDesc(e.target.value)}
              placeholder="Location or notes..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-[var(--text-secondary)]">
              Color tag
            </label>
            <div className="flex items-center gap-2">
              {(['blue', 'purple', 'green', 'orange', 'pink'] as EventColor[]).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setEvColor(c)}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border cursor-pointer ${
                    evColor === c
                      ? 'border-[var(--text-primary)] ring-2 ring-[var(--text-primary)]/20'
                      : 'border-[var(--border-subtle)]'
                  }`}
                  aria-label={c}
                >
                  <span className={`h-4 w-4 rounded-full ${EVENT_DOT_STYLES[c]}`} />
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex items-center justify-between pt-2">
            {editingEvent ? (
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setDeleteTarget(editingEvent);
                }}
                className="text-xs font-medium text-rose-500 hover:underline cursor-pointer"
              >
                Delete event
              </button>
            ) : (
              <span />
            )}

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
              >
                {editingEvent ? 'Save changes' : 'Add event'}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete event"
        message={`Remove "${deleteTarget?.title}" from your calendar?`}
        onConfirm={() => deleteTarget && deleteCalendarEvent(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
