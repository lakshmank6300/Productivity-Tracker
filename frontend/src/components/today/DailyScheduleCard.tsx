import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Clock,
  MoreHorizontal,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../../context/AppContext';
import type { ScheduleItem } from '../../types/tracker';
import { formatTime12h, formatWeekdayLong } from '../../utils/date';
import { Card } from '../ui/Card';
import { CheckCircle } from '../ui/CheckCircle';
import { ConfirmDialog, Modal } from '../ui/Modal';

export const DailyScheduleCard: React.FC = () => {
  const {
    state,
    addScheduleItem,
    updateScheduleItem,
    toggleScheduleItem,
    deleteScheduleItem,
    moveScheduleItem,
  } = useApp();

  const date = state.selectedDate;
  const items = state.scheduleItems
    .filter((i) => i.date === date)
    .sort((a, b) => a.time.localeCompare(b.time));

  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<ScheduleItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ScheduleItem | null>(null);

  const [time, setTime] = useState('09:00');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [error, setError] = useState('');

  const openAdd = () => {
    setEditingItem(null);
    setTime('09:00');
    setTitle('');
    setDescription('');
    setError('');
    setModalOpen(true);
  };

  const openEdit = (item: ScheduleItem) => {
    setEditingItem(item);
    setTime(item.time);
    setTitle(item.title);
    setDescription(item.description || '');
    setError('');
    setMenuOpenId(null);
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a schedule item title.');
      return;
    }
    if (editingItem) {
      updateScheduleItem(editingItem.id, {
        time,
        title: title.trim(),
        description: description.trim() || undefined,
      });
    } else {
      addScheduleItem({
        date,
        time,
        title: title.trim(),
        description: description.trim() || undefined,
        completed: false,
      });
    }
    setModalOpen(false);
  };

  const completedCount = items.filter((i) => i.completed).length;

  return (
    <Card className="flex flex-col">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            {formatWeekdayLong(date)} schedule
          </h2>
          <p className="text-xs text-[var(--text-secondary)]">
            {completedCount} of {items.length} blocks completed
          </p>
        </div>
        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
        >
          <Plus size={14} />
          Add
        </button>
      </div>

      {items.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
          <Clock size={22} className="mb-2 text-[var(--text-muted)]" />
          <p className="text-sm font-medium text-[var(--text-secondary)]">
            No schedule blocks yet
          </p>
          <button
            type="button"
            onClick={openAdd}
            className="mt-3 rounded-full bg-[var(--pill-active-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
          >
            Add first block
          </button>
        </div>
      ) : (
        <div className="divide-y divide-[var(--border-subtle)]/60">
          {items.map((item, index) => (
            <div
              key={item.id}
              className="group relative flex items-start gap-3 py-2.5 first:pt-0 last:pb-0"
            >
              <div className="pt-0.5">
                <CheckCircle
                  checked={item.completed}
                  onChange={() => toggleScheduleItem(item.id)}
                  label={`Mark ${item.title} complete`}
                />
              </div>

              <button
                type="button"
                onClick={() => openEdit(item)}
                title="Click to edit time or details"
                className="w-16 shrink-0 pt-0.5 text-left text-xs font-medium text-[var(--text-secondary)] tabular-nums hover:text-[var(--text-primary)] cursor-pointer"
              >
                {formatTime12h(item.time)}
              </button>

              <div className="min-w-0 flex-1">
                <p
                  className={`text-sm font-medium leading-snug ${
                    item.completed
                      ? 'text-[var(--text-muted)] line-through'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {item.title}
                </p>
                {item.description && (
                  <p className="mt-0.5 text-xs text-[var(--text-secondary)] truncate">
                    {item.description}
                  </p>
                )}
              </div>

              <div className="relative shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setMenuOpenId((prev) => (prev === item.id ? null : item.id))
                  }
                  aria-label="More options"
                  className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                >
                  <MoreHorizontal size={15} />
                </button>

                {menuOpenId === item.id && (
                  <div
                    className="absolute right-0 top-8 z-20 w-40 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg"
                    onMouseLeave={() => setMenuOpenId(null)}
                  >
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      <Pencil size={12} /> Edit / Time
                    </button>
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => {
                        moveScheduleItem(item.id, 'up');
                        setMenuOpenId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowUp size={12} /> Move earlier
                    </button>
                    <button
                      type="button"
                      disabled={index === items.length - 1}
                      onClick={() => {
                        moveScheduleItem(item.id, 'down');
                        setMenuOpenId(null);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] disabled:opacity-40 cursor-pointer"
                    >
                      <ArrowDown size={12} /> Move later
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMenuOpenId(null);
                        setDeleteTarget(item);
                      }}
                      className="flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-xs font-medium text-rose-600 hover:bg-rose-500/10 cursor-pointer"
                    >
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? 'Edit schedule block' : 'Add schedule block'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-1">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Time
              </label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
              />
            </div>
            <div className="col-span-2">
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Deep work session"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                autoFocus
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Description (optional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Short note or duration..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
            />
          </div>

          {error && <p className="text-xs text-rose-500">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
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
              {editingItem ? 'Save changes' : 'Add item'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete schedule item"
        message={`Remove "${deleteTarget?.title}" from this day's schedule?`}
        onConfirm={() => deleteTarget && deleteScheduleItem(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </Card>
  );
};
