import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { CheckCircle } from '../components/ui/CheckCircle';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import type { Priority, WorkTask } from '../types/tracker';
import {
  addDays,
  formatFullDayHeader,
  formatMonthDay,
  formatWeekRange,
  formatWeekdayShort,
  getTodayISO,
  getWeekDays,
} from '../utils/date';

const WORK_CATEGORIES = ['Design', 'Engineering', 'Planning', 'Admin', 'Meetings'];

const PRIORITY_STYLES: Record<Priority, { dot: string; label: string; badge: string }> = {
  high: {
    dot: 'bg-rose-500',
    label: 'High',
    badge: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
  },
  medium: {
    dot: 'bg-amber-400',
    label: 'Medium',
    badge: 'bg-amber-500/12 text-amber-700 dark:text-amber-300',
  },
  low: {
    dot: 'bg-emerald-500',
    label: 'Low',
    badge: 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  },
};

export const WorkPage: React.FC = () => {
  const { state, setSelectedDate, addWorkTask, updateWorkTask, toggleWorkTask, deleteWorkTask } =
    useApp();

  const [viewMode, setViewMode] = useState<'day' | 'week'>('day');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'completed'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');

  // Inline quick-add form
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('medium');
  const [quickCategory, setQuickCategory] = useState('Design');
  const [quickDueDate, setQuickDueDate] = useState(state.selectedDate);
  const [quickError, setQuickError] = useState('');

  // Edit modal
  const [editTarget, setEditTarget] = useState<WorkTask | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [editPriority, setEditPriority] = useState<Priority>('medium');
  const [editCategory, setEditCategory] = useState('Design');
  const [editDate, setEditDate] = useState(state.selectedDate);
  const [editCompleted, setEditCompleted] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<WorkTask | null>(null);

  // Add Carried Over modal
  const [carriedModalOpen, setCarriedModalOpen] = useState(false);
  const [carriedTitle, setCarriedTitle] = useState('');
  const [carriedDesc, setCarriedDesc] = useState('');
  const [carriedPriority, setCarriedPriority] = useState<Priority>('medium');
  const [carriedCategory, setCarriedCategory] = useState('Design');
  const [carriedDueDate, setCarriedDueDate] = useState(() => addDays(state.selectedDate, -1));
  const [carriedCompleted, setCarriedCompleted] = useState(false);
  const [carriedError, setCarriedError] = useState('');

  const date = state.selectedDate;
  const weekDays = useMemo(() => getWeekDays(date), [date]);

  const tasksForDay = useMemo(
    () => state.workTasks.filter((t) => t.dueDate === date),
    [state.workTasks, date]
  );

  const tasksForWeek = useMemo(
    () => state.workTasks.filter((t) => weekDays.includes(t.dueDate)),
    [state.workTasks, weekDays]
  );

  const carriedOverTasks = useMemo(
    () =>
      state.workTasks.filter(
        (t) => t.isCarriedOver || (!t.completed && t.dueDate < date)
      ),
    [state.workTasks, date]
  );

  const next7DaysTasks = useMemo(() => {
    const endDate = addDays(date, 7);
    return state.workTasks
      .filter((t) => t.dueDate > date && t.dueDate <= endDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  }, [state.workTasks, date]);

  const activeScopeTasks = viewMode === 'day' ? tasksForDay : tasksForWeek;
  const filteredTasks = useMemo(() => {
    return activeScopeTasks.filter((t) => {
      if (statusFilter === 'pending' && t.completed) return false;
      if (statusFilter === 'completed' && !t.completed) return false;
      if (categoryFilter !== 'All' && t.category !== categoryFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        if (
          !t.title.toLowerCase().includes(q) &&
          !(t.description || '').toLowerCase().includes(q) &&
          !t.category.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [activeScopeTasks, statusFilter, categoryFilter, search]);

  const scopeDone = activeScopeTasks.filter((t) => t.completed).length;
  const scopePct = activeScopeTasks.length
    ? Math.round((scopeDone / activeScopeTasks.length) * 100)
    : 0;

  // Overall all-tasks summary
  const allDone = state.workTasks.filter((t) => t.completed).length;
  const allPct = state.workTasks.length
    ? Math.round((allDone / state.workTasks.length) * 100)
    : 0;

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickTitle.trim()) {
      setQuickError('Enter a task title first.');
      return;
    }
    addWorkTask({
      title: quickTitle.trim(),
      completed: false,
      priority: quickPriority,
      category: quickCategory,
      dueDate: quickDueDate || date,
    });
    setQuickTitle('');
    setQuickError('');
  };

  const openEdit = (t: WorkTask) => {
    setEditTarget(t);
    setEditTitle(t.title);
    setEditDesc(t.description || '');
    setEditPriority(t.priority);
    setEditCategory(t.category);
    setEditDate(t.dueDate);
    setEditCompleted(t.completed);
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget || !editTitle.trim()) return;
    updateWorkTask(editTarget.id, {
      title: editTitle.trim(),
      description: editDesc.trim() || undefined,
      priority: editPriority,
      category: editCategory,
      dueDate: editDate,
      completed: editCompleted,
    });
    setEditTarget(null);
  };

  const openAddCarriedOver = () => {
    setCarriedTitle('');
    setCarriedDesc('');
    setCarriedPriority('medium');
    setCarriedCategory('Design');
    setCarriedDueDate(addDays(date, -1));
    setCarriedCompleted(false);
    setCarriedError('');
    setCarriedModalOpen(true);
  };

  const handleSaveCarriedOver = (e: React.FormEvent) => {
    e.preventDefault();
    if (!carriedTitle.trim()) {
      setCarriedError('Please enter a task title.');
      return;
    }
    addWorkTask({
      title: carriedTitle.trim(),
      description: carriedDesc.trim() || undefined,
      completed: carriedCompleted,
      priority: carriedPriority,
      category: carriedCategory,
      dueDate: carriedDueDate || addDays(date, -1),
      isCarriedOver: true,
    });
    setCarriedModalOpen(false);
  };

  return (
    <div className="space-y-5">
      {/* Top controls matching Frame 00:03 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Day / Week segmented toggle */}
          <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setViewMode('day')}
              className={`rounded-full px-3.5 py-1 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                viewMode === 'day'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Day
            </button>
            <button
              type="button"
              onClick={() => setViewMode('week')}
              className={`rounded-full px-3.5 py-1 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                viewMode === 'week'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Week
            </button>
          </div>

          {/* Date switcher */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setSelectedDate(addDays(date, viewMode === 'day' ? -1 : -7))
              }
              aria-label="Previous"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <h1 className="px-2 text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
              {viewMode === 'day'
                ? formatFullDayHeader(date)
                : formatWeekRange(date)}
            </h1>
            <button
              type="button"
              onClick={() =>
                setSelectedDate(addDays(date, viewMode === 'day' ? 1 : 7))
              }
              aria-label="Next"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
            <button
              type="button"
              onClick={() => {
                const today = getTodayISO();
                setSelectedDate(today);
                setQuickDueDate(today);
              }}
              className="ml-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Today
            </button>
          </div>
        </div>

        {/* Overall summary pill */}
        <div className="flex items-center gap-3 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-1.5 text-xs">
          <span className="text-[var(--text-secondary)]">Overall Work</span>
          <span className="font-semibold tabular-nums text-[var(--text-primary)]">
            {allDone}/{state.workTasks.length} ({allPct}%)
          </span>
        </div>
      </div>

      {/* Weekly summary strip when Week view is active */}
      {viewMode === 'week' && (
        <Card>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Weekly work summary
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                {scopeDone} completed · {tasksForWeek.length - scopeDone} pending across{' '}
                {formatWeekRange(date)}
              </p>
            </div>
            <span className="text-xl font-bold tabular-nums text-[var(--text-primary)]">
              {scopePct}%
            </span>
          </div>
          <ProgressBar value={scopePct} color="orange" height="md" />
          <div className="mt-4 grid grid-cols-7 gap-2">
            {weekDays.map((d) => {
              const dtTasks = state.workTasks.filter((t) => t.dueDate === d);
              const dtDone = dtTasks.filter((t) => t.completed).length;
              const pct = dtTasks.length ? Math.round((dtDone / dtTasks.length) * 100) : 0;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    setViewMode('day');
                  }}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-2.5 text-left hover:border-[var(--border-strong)] cursor-pointer"
                >
                  <div className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {formatWeekdayShort(d)}
                  </div>
                  <div className="mt-0.5 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                    {dtDone}/{dtTasks.length}
                  </div>
                  <ProgressBar value={pct} color="orange" className="mt-2" />
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {/* Main 2-column layout matching Frame 00:03 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Left Main Card: Today's agenda */}
        <div className="lg:col-span-8">
          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                {viewMode === 'day' ? "Today's agenda" : 'Weekly tasks'}
              </h2>
              <span className="text-xs font-medium text-[var(--text-secondary)] tabular-nums">
                {scopeDone}/{activeScopeTasks.length} done ({scopePct}%)
              </span>
            </div>
            <ProgressBar value={scopePct} color="orange" className="mb-5" />

            {/* Add task box */}
            <form
              onSubmit={handleQuickAdd}
              className="mb-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5 space-y-3"
            >
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => {
                  setQuickTitle(e.target.value);
                  if (quickError) setQuickError('');
                }}
                placeholder="Add a task..."
                className="w-full bg-transparent text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none"
              />

              <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Priority pills */}
                <div className="flex items-center gap-1.5">
                  {(['high', 'medium', 'low'] as Priority[]).map((p) => {
                    const active = quickPriority === p;
                    return (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setQuickPriority(p)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[var(--text-primary)] bg-[var(--bg-card)] text-[var(--text-primary)]'
                            : 'border-[var(--border-subtle)] bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        <span className={`h-2 w-2 rounded-full ${PRIORITY_STYLES[p].dot}`} />
                        {PRIORITY_STYLES[p].label}
                      </button>
                    );
                  })}
                </div>

                {/* Category & Due date */}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={quickCategory}
                    onChange={(e) => setQuickCategory(e.target.value)}
                    aria-label="Task category"
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-medium text-[var(--text-primary)] outline-none"
                  >
                    {WORK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                  <input
                    type="date"
                    value={quickDueDate}
                    onChange={(e) => setQuickDueDate(e.target.value)}
                    aria-label="Due date"
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>

              {quickError && <p className="text-xs text-rose-500">{quickError}</p>}

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] py-2 text-xs sm:text-sm font-medium text-[var(--pill-active-text)] hover:opacity-90 transition-opacity cursor-pointer"
              >
                <Plus size={15} />
                Add task
              </button>
            </form>

            {/* Search & Filters */}
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div className="relative flex-1 min-w-[180px]">
                <Search
                  size={14}
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)]"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search tasks..."
                  className="w-full rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)]"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(['all', 'pending', 'completed'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded-full px-3 py-1 text-xs font-medium capitalize cursor-pointer ${
                      statusFilter === st
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                        : 'bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {st}
                  </button>
                ))}
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  aria-label="Filter by category"
                  className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs text-[var(--text-primary)] outline-none"
                >
                  <option value="All">All categories</option>
                  {WORK_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Task List */}
            {filteredTasks.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
                <p className="text-sm text-[var(--text-secondary)]">
                  Nothing planned yet — add a task above.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]/60">
                {filteredTasks.map((task) => (
                  <div
                    key={task.id}
                    className="group flex items-start justify-between gap-3 py-3 first:pt-1 last:pb-1"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="pt-0.5">
                        <CheckCircle
                          accent="orange"
                          checked={task.completed}
                          onChange={() => toggleWorkTask(task.id)}
                          label={`Toggle ${task.title}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-medium ${
                            task.completed
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {task.title}
                        </p>
                        {task.description && (
                          <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                            {task.description}
                          </p>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              PRIORITY_STYLES[task.priority].badge
                            }`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                PRIORITY_STYLES[task.priority].dot
                              }`}
                            />
                            {PRIORITY_STYLES[task.priority].label}
                          </span>
                          <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[11px] text-[var(--text-secondary)]">
                            {task.category}
                          </span>
                          <span className="text-[11px] text-[var(--text-muted)]">
                            {formatMonthDay(task.dueDate)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1 opacity-70 group-hover:opacity-100">
                      <button
                        type="button"
                        onClick={() => openEdit(task)}
                        aria-label={`Edit ${task.title}`}
                        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(task)}
                        aria-label={`Delete ${task.title}`}
                        className="rounded-full p-1.5 text-[var(--text-secondary)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Right column: Carried over & Next 7 days */}
        <div className="space-y-4 lg:col-span-4">
          <Card padding="sm">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Carried over
                </h2>
                <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                  {carriedOverTasks.length}
                </span>
              </div>
              <button
                type="button"
                onClick={openAddCarriedOver}
                aria-label="Add carried over task"
                title="Add carried over task"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <Plus size={14} />
              </button>
            </div>

            {carriedOverTasks.length === 0 ? (
              <p className="py-3 text-xs text-[var(--text-muted)]">
                No carried-over tasks — click + to add one.
              </p>
            ) : (
              <div className="space-y-2.5">
                {carriedOverTasks.map((t) => (
                  <div
                    key={t.id}
                    className="group flex items-start justify-between gap-2 rounded-2xl bg-[var(--bg-input)] p-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="pt-0.5">
                        <CheckCircle
                          size="sm"
                          accent="orange"
                          checked={t.completed}
                          onChange={() => toggleWorkTask(t.id)}
                          label={`Toggle ${t.title}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs sm:text-sm font-medium ${
                            t.completed
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {t.title}
                        </p>
                        {t.description && (
                          <p className="truncate text-[11px] text-[var(--text-secondary)]">
                            {t.description}
                          </p>
                        )}
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                          <span
                            className={`inline-block h-1.5 w-1.5 rounded-full ${
                              PRIORITY_STYLES[t.priority].dot
                            }`}
                          />
                          <span>Due {formatMonthDay(t.dueDate)}</span>
                          <span>·</span>
                          <span>{t.category}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateWorkTask(t.id, { dueDate: date, isCarriedOver: false })
                        }
                        className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                      >
                        Today
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        aria-label={`Edit carried over ${t.title}`}
                        className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(t)}
                        aria-label={`Delete carried over ${t.title}`}
                        className="rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          <Card padding="sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Next 7 days
              </h2>
              <span className="rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-xs font-medium text-[var(--text-secondary)]">
                {next7DaysTasks.length}
              </span>
            </div>

            {next7DaysTasks.length === 0 ? (
              <p className="py-3 text-xs text-[var(--text-muted)]">
                No upcoming tasks in the next 7 days.
              </p>
            ) : (
              <div className="space-y-2.5">
                {next7DaysTasks.map((t) => (
                  <div
                    key={t.id}
                    className="flex items-start justify-between gap-2 rounded-2xl bg-[var(--bg-input)] p-2.5"
                  >
                    <div className="flex items-start gap-2.5 min-w-0">
                      <div className="pt-0.5">
                        <CheckCircle
                          size="sm"
                          accent="orange"
                          checked={t.completed}
                          onChange={() => toggleWorkTask(t.id)}
                          label={`Toggle ${t.title}`}
                        />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={`truncate text-xs sm:text-sm font-medium ${
                            t.completed
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {t.title}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {formatMonthDay(t.dueDate)} · {t.category}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
                        PRIORITY_STYLES[t.priority].dot
                      }`}
                    />
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Edit task modal */}
      <Modal
        open={Boolean(editTarget)}
        onClose={() => setEditTarget(null)}
        title="Edit work task"
      >
        <form onSubmit={handleSaveEdit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Title
            </label>
            <input
              type="text"
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              required
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Notes (optional)
            </label>
            <input
              type="text"
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Priority
              </label>
              <select
                value={editPriority}
                onChange={(e) => setEditPriority(e.target.value as Priority)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <select
                value={editCategory}
                onChange={(e) => setEditCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              >
                {WORK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Due date
              </label>
              <input
                type="date"
                value={editDate}
                onChange={(e) => setEditDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={editCompleted}
              onChange={(e) => setEditCompleted(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--text-primary)]"
            />
            Completed
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditTarget(null)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Save task
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Carried Over Task Modal */}
      <Modal
        open={carriedModalOpen}
        onClose={() => setCarriedModalOpen(false)}
        title="Add carried-over task"
      >
        <form onSubmit={handleSaveCarriedOver} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Task title
            </label>
            <input
              type="text"
              value={carriedTitle}
              onChange={(e) => {
                setCarriedTitle(e.target.value);
                if (carriedError) setCarriedError('');
              }}
              placeholder="e.g. Follow up on pending proposal"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Description (optional)
            </label>
            <input
              type="text"
              value={carriedDesc}
              onChange={(e) => setCarriedDesc(e.target.value)}
              placeholder="Context or next step..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Priority
              </label>
              <select
                value={carriedPriority}
                onChange={(e) => setCarriedPriority(e.target.value as Priority)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <select
                value={carriedCategory}
                onChange={(e) => setCarriedCategory(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              >
                {WORK_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Due date
              </label>
              <input
                type="date"
                value={carriedDueDate}
                onChange={(e) => setCarriedDueDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={carriedCompleted}
              onChange={(e) => setCarriedCompleted(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--text-primary)]"
            />
            Mark as completed
          </label>

          {carriedError && <p className="text-xs text-rose-500">{carriedError}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCarriedModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Add carried-over task
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete task"
        message={`Delete "${deleteTarget?.title}"?`}
        onConfirm={() => deleteTarget && deleteWorkTask(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
