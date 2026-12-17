import React, { useState } from 'react';
import { Droplet, Minus, Plus, Trash2 } from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { MoodValue } from '../../types/tracker';
import { Card } from '../ui/Card';
import { CheckCircle } from '../ui/CheckCircle';

const MOODS: { value: MoodValue; label: string; emoji: string }[] = [
  { value: 'low', label: 'Low', emoji: '😔' },
  { value: 'okay', label: 'Okay', emoji: '😐' },
  { value: 'good', label: 'Good', emoji: '🙂' },
  { value: 'happy', label: 'Happy', emoji: '😊' },
  { value: 'great', label: 'Great', emoji: '😄' },
];

export const TrackersCard: React.FC = () => {
  const {
    state,
    addTracker,
    toggleTrackerDate,
    deleteTracker,
    setWaterGlasses,
    setMood,
  } = useApp();

  const date = state.selectedDate;
  const meta = state.dayMeta[date] ?? { waterGlasses: 0, waterGoal: 8 };
  const waterGoal = meta.waterGoal || 8;
  const waterCount = meta.waterGlasses || 0;

  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');

  const handleAddTracker = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    addTracker(newName.trim());
    setNewName('');
    setAdding(false);
  };

  return (
    <Card className="flex flex-col justify-between space-y-5">
      {/* Daily tracker items */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">Trackers</h2>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            aria-label="Add tracker"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <Plus size={14} />
          </button>
        </div>

        {adding && (
          <form onSubmit={handleAddTracker} className="mb-3 flex gap-2">
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="New tracker (e.g. Omega 3)"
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

        <div className="space-y-2.5">
          {state.trackers.map((tr) => {
            const done = Boolean(tr.completedDates[date]);
            return (
              <div
                key={tr.id}
                className="group flex items-center justify-between gap-2 rounded-xl py-0.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <CheckCircle
                    checked={done}
                    onChange={() => toggleTrackerDate(tr.id, date)}
                    label={`Toggle ${tr.name}`}
                  />
                  <span
                    className={`truncate text-sm font-medium ${
                      done ? 'text-[var(--text-secondary)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {tr.name}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => deleteTracker(tr.id)}
                  aria-label={`Remove ${tr.name}`}
                  className="opacity-0 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-rose-500 transition-opacity cursor-pointer"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Water tracker */}
      <div className="border-t border-[var(--border-subtle)] pt-4">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-[var(--text-primary)]">Water</h3>
            <p className="text-xs text-[var(--text-secondary)] tabular-nums">
              {waterCount} / {waterGoal} glasses ({(waterCount * 0.25).toFixed(2).replace(/\.00$/, '')}L)
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setWaterGlasses(date, waterCount - 1)}
              aria-label="Decrease water"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Minus size={13} />
            </button>
            <button
              type="button"
              onClick={() => setWaterGlasses(date, waterCount + 1)}
              aria-label="Increase water"
              className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <Plus size={13} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-8 gap-1.5">
          {Array.from({ length: waterGoal }, (_, i) => {
            const filled = i < waterCount;
            return (
              <button
                key={i}
                type="button"
                onClick={() =>
                  setWaterGlasses(date, filled && i === waterCount - 1 ? i : i + 1)
                }
                aria-label={`Set water to ${i + 1} glasses`}
                className={`flex h-9 items-center justify-center rounded-xl border transition-all cursor-pointer ${
                  filled
                    ? 'border-transparent bg-[var(--accent-blue-soft)] text-[var(--accent-blue-text)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-muted)] hover:border-[var(--border-strong)]'
                }`}
              >
                <Droplet
                  size={15}
                  className={filled ? 'fill-current' : ''}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* Mood selector */}
      <div className="border-t border-[var(--border-subtle)] pt-4">
        <div className="mb-3 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">Mood</h3>
          {meta.mood && (
            <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-medium capitalize text-[var(--text-secondary)]">
              {meta.mood}
            </span>
          )}
        </div>
        <div className="grid grid-cols-5 gap-1.5">
          {MOODS.map((m) => {
            const active = meta.mood === m.value;
            return (
              <button
                key={m.value}
                type="button"
                onClick={() => setMood(date, m.value)}
                className={`flex flex-col items-center justify-center rounded-2xl border py-2 px-1 transition-all cursor-pointer ${
                  active
                    ? 'border-transparent bg-[var(--pill-active-bg)] text-[var(--pill-active-text)] shadow-xs'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]'
                }`}
              >
                <span className="text-base leading-none">{m.emoji}</span>
                <span className="mt-1.5 text-[11px] font-medium">{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </Card>
  );
};
