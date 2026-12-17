import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Footprints,
  Pencil,
  Plus,
  Repeat,
  SkipForward,
  Trash2,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { CheckCircle } from '../components/ui/CheckCircle';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import type {
  ExerciseRecurrenceType,
  RoutineExercise,
  WeekdayIndex,
  WorkoutCategory,
  WorkoutEntry,
} from '../types/tracker';
import {
  addDays,
  formatMonthDay,
  formatMonthYear,
  formatTime12h,
  formatWeekRange,
  formatWeekdayShort,
  getMonthDays,
  getMonthGrid,
  getTodayISO,
  getWeekDays,
  parseISODate,
} from '../utils/date';
import {
  getScheduledExercisesForDate,
  getScheduledSplitForDate,
  WEEKDAY_NAMES_FULL,
  WEEKDAY_ORDER_MON_FIRST,
} from '../utils/fitnessSchedule';

const WORKOUT_CATEGORIES: WorkoutCategory[] = [
  'Strength',
  'Cardio',
  'Yoga',
  'HIIT',
  'Sports',
];

const CAT_COLORS: Record<WorkoutCategory, { bar: string; dot: string }> = {
  Strength: { bar: 'bg-[var(--accent-green)]', dot: 'bg-[var(--accent-green)]' },
  Cardio: { bar: 'bg-[var(--accent-blue)]', dot: 'bg-[var(--accent-blue)]' },
  Yoga: { bar: 'bg-[var(--accent-purple)]', dot: 'bg-[var(--accent-purple)]' },
  HIIT: { bar: 'bg-[var(--accent-orange)]', dot: 'bg-[var(--accent-orange)]' },
  Sports: { bar: 'bg-[var(--accent-pink)]', dot: 'bg-[var(--accent-pink)]' },
};

function formatMinutes(totalMin: number): string {
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export const FitnessPage: React.FC = () => {
  const {
    state,
    setSelectedDate,
    updateFitnessSplit,
    addRoutineExercise,
    updateRoutineExercise,
    deleteRoutineExercise,
    reorderRoutineExercises,
    toggleScheduledExerciseOnDate,
    markWorkoutSkipped,
    rescheduleWorkout,
    addWorkout,
    updateWorkout,
    deleteWorkout,
    toggleWorkout,
    setWeeklyWorkoutGoal,
    updateDayMeta,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'routine'>('overview');
  const date = state.selectedDate;
  const weekDays = useMemo(() => getWeekDays(date), [date]);
  const monthPrefix = date.slice(0, 7);
  const monthDays = useMemo(() => getMonthDays(monthPrefix), [monthPrefix]);

  // Manual workout log modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<WorkoutEntry | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<WorkoutEntry | null>(null);

  const [wDate, setWDate] = useState(date);
  const [wActivity, setWActivity] = useState('');
  const [wMuscleGroup, setWMuscleGroup] = useState('');
  const [wCategory, setWCategory] = useState<WorkoutCategory>('Strength');
  const [wTime, setWTime] = useState('07:30');
  const [wDuration, setWDuration] = useState('40');
  const [wNotes, setWNotes] = useState('');
  const [wCompleted, setWCompleted] = useState(true);

  // Reschedule modal
  const [rescheduleOpen, setRescheduleOpen] = useState(false);
  const [rescheduleTargetDate, setRescheduleTargetDate] = useState(() => addDays(date, 1));

  // Steps editor
  const [editingSteps, setEditingSteps] = useState(false);
  const [stepsDraft, setStepsDraft] = useState(
    String(state.dayMeta[date]?.steps ?? 0)
  );

  // Routine Exercise Add/Edit modal
  const [exModalOpen, setExModalOpen] = useState(false);
  const [editingEx, setEditingEx] = useState<RoutineExercise | null>(null);
  const [deleteExTarget, setDeleteExTarget] = useState<RoutineExercise | null>(null);
  const [exName, setExName] = useState('');
  const [exMuscle, setExMuscle] = useState('Chest');
  const [exSets, setExSets] = useState('3');
  const [exReps, setExReps] = useState('10-12');
  const [exWeight, setExWeight] = useState('');
  const [exRest, setExRest] = useState('90');
  const [exNotes, setExNotes] = useState('');
  const [exRecurrenceType, setExRecurrenceType] =
    useState<ExerciseRecurrenceType>('weekly');
  const [exWeekdays, setExWeekdays] = useState<WeekdayIndex[]>([1]);
  const [exIntervalWeeks, setExIntervalWeeks] = useState('1');
  const [exIntervalDays, setExIntervalDays] = useState('3');
  const [exAnchorDate, setExAnchorDate] = useState('2026-11-30');
  const [routineFilterGroup, setRoutineFilterGroup] = useState<string>('All');

  // Historical workout records (actual completions only)
  const completedWeekWorkouts = useMemo(
    () =>
      state.workouts.filter(
        (w) => weekDays.includes(w.date) && w.completed && w.status !== 'skipped'
      ),
    [state.workouts, weekDays]
  );

  const completedMonthWorkouts = useMemo(
    () =>
      state.workouts.filter(
        (w) =>
          w.date.startsWith(monthPrefix) &&
          w.completed &&
          w.status !== 'skipped'
      ),
    [state.workouts, monthPrefix]
  );

  const monthAllHistory = useMemo(
    () =>
      state.workouts
        .filter((w) => w.date.startsWith(monthPrefix))
        .sort((a, b) => b.date.localeCompare(a.date) || b.time.localeCompare(a.time)),
    [state.workouts, monthPrefix]
  );

  const totalWeekMinutes = completedWeekWorkouts.reduce(
    (sum, w) => sum + w.durationMinutes,
    0
  );
  const totalMonthMinutes = completedMonthWorkouts.reduce(
    (sum, w) => sum + w.durationMinutes,
    0
  );
  const activeDaysCount = new Set(completedWeekWorkouts.map((w) => w.date)).size;
  const weekSteps = weekDays.reduce(
    (sum, d) => sum + (state.dayMeta[d]?.steps ?? 0),
    0
  );

  const weeklyStreak = useMemo(() => {
    let streak = 0;
    let cursor = date;
    for (let i = 0; i < 20; i++) {
      const days = getWeekDays(cursor);
      const hasWorkout = state.workouts.some(
        (w) => w.completed && days.includes(w.date)
      );
      if (!hasWorkout) break;
      streak++;
      cursor = addDays(cursor, -7);
    }
    return streak;
  }, [state.workouts, date]);

  // Monthly planned training days & missed count
  const monthlySplitStats = useMemo(() => {
    let planned = 0;
    let missed = 0;
    const todayCutoff = date;
    monthDays.forEach((d) => {
      const split = getScheduledSplitForDate(d, state.fitnessSplits);
      const due = getScheduledExercisesForDate(d, state.routineExercises);
      const isTraining = (split && !split.isRestDay) || due.length > 0;
      if (!isTraining) return;
      planned++;
      if (d < todayCutoff) {
        const hasCompletedOrHandled = state.workouts.some(
          (w) =>
            w.date === d &&
            (w.completed || w.status === 'skipped' || w.status === 'rescheduled')
        );
        if (!hasCompletedOrHandled) missed++;
      }
    });
    const monthlyPct = planned
      ? Math.round((completedMonthWorkouts.length / planned) * 100)
      : 0;
    return { planned, missed, monthlyPct };
  }, [
    monthDays,
    state.fitnessSplits,
    state.routineExercises,
    state.workouts,
    date,
    completedMonthWorkouts.length,
  ]);

  // Muscle group distribution from actual historical records
  const muscleDistribution = useMemo(() => {
    const map: Record<string, number> = {};
    completedMonthWorkouts.forEach((w) => {
      const label = w.muscleGroup || w.category;
      map[label] = (map[label] || 0) + 1;
    });
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [completedMonthWorkouts]);

  const categoryBreakdown = useMemo(() => {
    const map: Record<WorkoutCategory, number> = {
      Strength: 0,
      Cardio: 0,
      Yoga: 0,
      HIIT: 0,
      Sports: 0,
    };
    completedWeekWorkouts.forEach((w) => {
      map[w.category] += w.durationMinutes;
    });
    return WORKOUT_CATEGORIES.map((cat) => ({
      category: cat,
      minutes: map[cat],
      pct: totalWeekMinutes ? (map[cat] / totalWeekMinutes) * 100 : 0,
    })).filter((c) => c.minutes > 0);
  }, [completedWeekWorkouts, totalWeekMinutes]);

  // Selected day's split & scheduled exercises
  const todaysSplit = useMemo(
    () => getScheduledSplitForDate(date, state.fitnessSplits),
    [date, state.fitnessSplits]
  );
  const todaysScheduledExercises = useMemo(
    () => getScheduledExercisesForDate(date, state.routineExercises),
    [date, state.routineExercises]
  );
  const todaysRecord = useMemo(
    () => state.workouts.find((w) => w.date === date),
    [state.workouts, date]
  );

  const checkedExercisesSet = useMemo(() => {
    const set = new Set<string>();
    state.workouts
      .filter((w) => w.date === date && w.status !== 'skipped')
      .forEach((w) => {
        w.exercisesSnapshot?.forEach((sn) => {
          if (sn.completed) set.add(sn.exerciseId);
        });
      });
    return set;
  }, [state.workouts, date]);

  const todaysExDoneCount = todaysScheduledExercises.filter((ex) =>
    checkedExercisesSet.has(ex.id)
  ).length;
  const todaysExPct = todaysScheduledExercises.length
    ? Math.round((todaysExDoneCount / todaysScheduledExercises.length) * 100)
    : 0;

  // Mini monthly calendar
  const monthGrid = useMemo(() => getMonthGrid(date), [date]);
  const completedDatesSet = useMemo(() => {
    const s = new Set<string>();
    state.workouts.forEach((w) => {
      if (w.completed) s.add(w.date);
    });
    return s;
  }, [state.workouts]);

  const openAddWorkout = (prefillDate = date) => {
    setEditing(null);
    setWDate(prefillDate);
    setWActivity('');
    setWMuscleGroup(todaysSplit?.muscleGroup || 'Strength');
    setWCategory(todaysSplit?.category || 'Strength');
    setWTime('07:30');
    setWDuration('40');
    setWNotes('');
    setWCompleted(true);
    setModalOpen(true);
  };

  const openEditWorkout = (w: WorkoutEntry) => {
    setEditing(w);
    setWDate(w.date);
    setWActivity(w.activity);
    setWMuscleGroup(w.muscleGroup || '');
    setWCategory(w.category);
    setWTime(w.time);
    setWDuration(String(w.durationMinutes));
    setWNotes(w.notes || '');
    setWCompleted(w.completed);
    setModalOpen(true);
  };

  const handleSaveWorkout = (e: React.FormEvent) => {
    e.preventDefault();
    if (!wActivity.trim()) return;
    const duration = Math.max(1, Number(wDuration) || 30);
    if (editing) {
      updateWorkout(editing.id, {
        date: wDate,
        activity: wActivity.trim(),
        muscleGroup: wMuscleGroup.trim() || undefined,
        category: wCategory,
        time: wTime,
        durationMinutes: duration,
        notes: wNotes.trim() || undefined,
        completed: wCompleted,
        status: wCompleted ? 'completed' : undefined,
      });
    } else {
      addWorkout({
        date: wDate,
        activity: wActivity.trim(),
        muscleGroup: wMuscleGroup.trim() || undefined,
        category: wCategory,
        time: wTime,
        durationMinutes: duration,
        notes: wNotes.trim() || undefined,
        completed: wCompleted,
      });
    }
    setModalOpen(false);
  };

  const openAddRoutineExercise = (muscleGroup = 'Chest', defaultWeekday: WeekdayIndex = 1) => {
    setEditingEx(null);
    setExName('');
    setExMuscle(muscleGroup);
    setExSets('3');
    setExReps('10-12');
    setExWeight('');
    setExRest('90');
    setExNotes('');
    setExRecurrenceType('weekly');
    setExWeekdays([defaultWeekday]);
    setExIntervalWeeks('1');
    setExIntervalDays('3');
    setExAnchorDate(date);
    setExModalOpen(true);
  };

  const openEditRoutineExercise = (ex: RoutineExercise) => {
    setEditingEx(ex);
    setExName(ex.name);
    setExMuscle(ex.muscleGroup);
    setExSets(String(ex.sets));
    setExReps(ex.reps);
    setExWeight(ex.weight || '');
    setExRest(ex.restSeconds !== undefined ? String(ex.restSeconds) : '90');
    setExNotes(ex.notes || '');
    setExRecurrenceType(ex.recurrenceType);
    setExWeekdays([...ex.weekdays]);
    setExIntervalWeeks(String(ex.intervalWeeks || 1));
    setExIntervalDays(String(ex.intervalDays || 3));
    setExAnchorDate(ex.anchorDate || date);
    setExModalOpen(true);
  };

  const handleSaveRoutineExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!exName.trim()) return;
    const payload = {
      name: exName.trim(),
      muscleGroup: exMuscle.trim() || 'General',
      sets: Math.max(1, Number(exSets) || 3),
      reps: exReps.trim() || '10',
      weight: exWeight.trim() || undefined,
      restSeconds: exRest ? Number(exRest) : undefined,
      notes: exNotes.trim() || undefined,
      order: editingEx ? editingEx.order : state.routineExercises.length + 1,
      recurrenceType: exRecurrenceType,
      weekdays: exWeekdays.length > 0 ? exWeekdays : [1 as WeekdayIndex],
      intervalWeeks: Math.max(1, Number(exIntervalWeeks) || 1),
      intervalDays: Math.max(1, Number(exIntervalDays) || 1),
      anchorDate: exAnchorDate || date,
    };
    if (editingEx) {
      updateRoutineExercise(editingEx.id, payload);
    } else {
      addRoutineExercise(payload);
    }
    setExModalOpen(false);
  };

  const toggleExWeekday = (wd: WeekdayIndex) => {
    setExWeekdays((prev) =>
      prev.includes(wd)
        ? prev.length > 1
          ? prev.filter((x) => x !== wd)
          : prev
        : [...prev, wd]
    );
  };

  const muscleGroupsList = useMemo(() => {
    const s = new Set<string>();
    state.fitnessSplits.forEach((sp) => {
      if (!sp.isRestDay && sp.muscleGroup) s.add(sp.muscleGroup);
    });
    state.routineExercises.forEach((ex) => s.add(ex.muscleGroup));
    return Array.from(s);
  }, [state.fitnessSplits, state.routineExercises]);

  const sortedExercises = useMemo(() => {
    const list = [...state.routineExercises].sort((a, b) => a.order - b.order);
    return routineFilterGroup === 'All'
      ? list
      : list.filter((e) => e.muscleGroup === routineFilterGroup);
  }, [state.routineExercises, routineFilterGroup]);

  const moveExercise = (exId: string, dir: 'up' | 'down') => {
    const allSorted = [...state.routineExercises].sort((a, b) => a.order - b.order);
    const idx = allSorted.findIndex((e) => e.id === exId);
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= allSorted.length) return;
    const copy = [...allSorted];
    [copy[idx], copy[swapIdx]] = [copy[swapIdx], copy[idx]];
    reorderRoutineExercises(copy.map((e) => e.id));
  };

  return (
    <div className="space-y-5">
      {/* Top Bar: Week Nav + Sub-Tab Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 shadow-xs">
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(date, -7))}
              aria-label="Previous week"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <span className="px-2 text-xs sm:text-sm font-medium tabular-nums text-[var(--text-primary)]">
              {formatWeekRange(date)}
            </span>
            <button
              type="button"
              onClick={() => setSelectedDate(addDays(date, 7))}
              aria-label="Next week"
              className="flex h-7 w-7 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSelectedDate(getTodayISO())}
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            Today
          </button>

          <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setTab('overview')}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'overview'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Today &amp; Log
            </button>
            <button
              type="button"
              onClick={() => setTab('routine')}
              className={`rounded-full px-3.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                tab === 'routine'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Routine &amp; Split
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {tab === 'routine' ? (
            <button
              type="button"
              onClick={() => openAddRoutineExercise()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              <Plus size={15} /> Add exercise
            </button>
          ) : (
            <button
              type="button"
              onClick={() => openAddWorkout(date)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              <Plus size={15} /> Log workout
            </button>
          )}
        </div>
      </div>

      {tab === 'overview' ? (
        <>
          {/* Weekly & Monthly Summary Card */}
          <Card>
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
              <div className="lg:col-span-3 space-y-2">
                <div>
                  <div className="text-xs font-medium text-[var(--text-secondary)]">
                    Workouts this week
                  </div>
                  <div className="mt-1 flex items-baseline gap-2">
                    <span className="text-4xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                      {completedWeekWorkouts.length}
                    </span>
                    <span className="text-xl font-medium text-[var(--text-muted)] tabular-nums">
                      / {state.weeklyWorkoutGoal}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const next =
                          state.weeklyWorkoutGoal >= 7 ? 3 : state.weeklyWorkoutGoal + 1;
                        setWeeklyWorkoutGoal(next);
                      }}
                      className="ml-1 rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      Goal
                    </button>
                  </div>
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Month: <strong className="text-[var(--text-primary)]">{completedMonthWorkouts.length}</strong>/{monthlySplitStats.planned} sessions ({monthlySplitStats.monthlyPct}%) · Missed: {monthlySplitStats.missed}
                </div>
              </div>

              <div className="lg:col-span-9 space-y-4">
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">
                      Total time (wk / mo)
                    </div>
                    <div className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {formatMinutes(totalWeekMinutes)}{' '}
                      <span className="text-xs font-normal text-[var(--text-secondary)]">
                        / {formatMinutes(totalMonthMinutes)}
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                    <div className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                      <Flame size={12} className="text-[var(--accent-orange-text)]" />
                      Weekly streak
                    </div>
                    <div className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {weeklyStreak} {weeklyStreak === 1 ? 'week' : 'weeks'}
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                    <div className="text-[11px] text-[var(--text-secondary)]">Active days</div>
                    <div className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                      {activeDaysCount} / 7
                    </div>
                  </div>
                  <div className="rounded-2xl bg-[var(--bg-input)] p-3">
                    <div className="flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                      <span className="inline-flex items-center gap-1">
                        <Footprints size={12} /> Steps (week)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setStepsDraft(String(state.dayMeta[date]?.steps ?? 0));
                          setEditingSteps((v) => !v);
                        }}
                        className="text-[10px] underline hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        Log
                      </button>
                    </div>
                    {editingSteps ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          updateDayMeta(date, {
                            steps: Math.max(0, Number(stepsDraft) || 0),
                          });
                          setEditingSteps(false);
                        }}
                        className="mt-1 flex gap-1"
                      >
                        <input
                          type="number"
                          value={stepsDraft}
                          onChange={(e) => setStepsDraft(e.target.value)}
                          className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-0.5 text-xs text-[var(--text-primary)] outline-none"
                          autoFocus
                        />
                        <button
                          type="submit"
                          className="rounded-lg bg-[var(--pill-active-bg)] px-2 py-0.5 text-[10px] font-medium text-[var(--pill-active-text)] cursor-pointer"
                        >
                          OK
                        </button>
                      </form>
                    ) : (
                      <div className="mt-0.5 text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                        {weekSteps.toLocaleString()}
                      </div>
                    )}
                  </div>
                </div>

                {/* Segmented category bar + Muscle distribution */}
                <div>
                  <div className="flex h-3 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
                    {categoryBreakdown.map((seg) => (
                      <div
                        key={seg.category}
                        className={`h-full ${CAT_COLORS[seg.category].bar} transition-all duration-300`}
                        style={{ width: `${seg.pct}%` }}
                      />
                    ))}
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-4">
                      {categoryBreakdown.map((seg) => (
                        <span
                          key={seg.category}
                          className="inline-flex items-center gap-1.5 text-[var(--text-secondary)]"
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${CAT_COLORS[seg.category].dot}`}
                          />
                          <span className="font-medium text-[var(--text-primary)]">
                            {seg.category}
                          </span>
                          <span className="tabular-nums">{formatMinutes(seg.minutes)}</span>
                        </span>
                      ))}
                    </div>
                    {muscleDistribution.length > 0 && (
                      <span className="text-[11px] text-[var(--text-muted)]">
                        Top split:{' '}
                        {muscleDistribution
                          .slice(0, 3)
                          .map(([mg, cnt]) => `${mg} (${cnt})`)
                          .join(' · ')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </Card>

          {/* Main Grid: Scheduled Workout for Selected Date + History + Calendar */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Left: Scheduled Routine for Selected Date + Historical Workout Log */}
            <div className="space-y-4 lg:col-span-8">
              {/* Auto-scheduled workout card */}
              <Card>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="text-base font-semibold text-[var(--text-primary)]">
                        {formatWeekdayShort(date)}, {formatMonthDay(date)} —{' '}
                        {todaysSplit?.isRestDay
                          ? 'Rest Day'
                          : todaysSplit?.muscleGroup || 'Workout'}
                      </h2>
                      {todaysRecord?.status === 'skipped' && (
                        <span className="rounded-full bg-[var(--accent-orange-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-orange-text)]">
                          Skipped
                        </span>
                      )}
                      {todaysRecord?.status === 'rescheduled' && (
                        <span className="rounded-full bg-[var(--accent-blue-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-blue-text)]">
                          Rescheduled
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Auto-scheduled from your recurring split &amp; interval rules
                    </p>
                  </div>

                  {todaysSplit && !todaysSplit.isRestDay && (
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                        {todaysExPct}%
                      </span>
                      <button
                        type="button"
                        onClick={() => markWorkoutSkipped(date, todaysSplit)}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <SkipForward size={12} /> Skip
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setRescheduleTargetDate(addDays(date, 1));
                          setRescheduleOpen(true);
                        }}
                        className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1 text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <CalendarClock size={12} /> Reschedule
                      </button>
                    </div>
                  )}
                </div>

                {todaysScheduledExercises.length > 0 && (
                  <ProgressBar value={todaysExPct} color="green" className="mb-4" />
                )}

                {todaysSplit?.isRestDay && todaysScheduledExercises.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-6 text-center">
                    <p className="text-sm font-medium text-[var(--text-secondary)]">
                      Rest &amp; Recovery Day
                    </p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">
                      Enjoy active recovery, walking, or light stretching.
                    </p>
                  </div>
                ) : todaysScheduledExercises.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-6 text-center">
                    <p className="text-sm text-[var(--text-secondary)]">
                      No recurring exercises scheduled for this date.
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('routine')}
                      className="mt-2 rounded-full bg-[var(--pill-active-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
                    >
                      Configure weekly split
                    </button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {todaysScheduledExercises.map((ex) => {
                      const checked = checkedExercisesSet.has(ex.id);
                      return (
                        <div
                          key={ex.id}
                          className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--bg-input)] px-3.5 py-2.5"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <CheckCircle
                              accent="green"
                              checked={checked}
                              onChange={() =>
                                toggleScheduledExerciseOnDate(
                                  date,
                                  ex,
                                  !checked,
                                  todaysSplit?.muscleGroup || ex.muscleGroup,
                                  todaysSplit?.category || 'Strength'
                                )
                              }
                              label={`Complete ${ex.name}`}
                            />
                            <div className="min-w-0">
                              <p
                                className={`truncate text-sm font-medium ${
                                  checked
                                    ? 'text-[var(--text-muted)] line-through'
                                    : 'text-[var(--text-primary)]'
                                }`}
                              >
                                {ex.name}
                              </p>
                              <p className="text-xs text-[var(--text-secondary)]">
                                {ex.sets} sets × {ex.reps} reps
                                {ex.weight ? ` · ${ex.weight}` : ''}
                                {ex.restSeconds ? ` · ${ex.restSeconds}s rest` : ''}
                                {ex.intervalWeeks > 1 ? ` · Every ${ex.intervalWeeks} wks` : ''}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-[var(--bg-card)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                            {ex.muscleGroup}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </Card>

              {/* Historical Workout Log Table */}
              <Card>
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-[var(--text-primary)]">
                      Workout history ({formatMonthYear(date)})
                    </h2>
                    <p className="text-xs text-[var(--text-secondary)]">
                      Historical records are preserved even if you edit future routines
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => openAddWorkout(date)}
                    className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                  >
                    <Plus size={13} /> Add entry
                  </button>
                </div>

                {monthAllHistory.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-8 text-center">
                    <p className="text-sm text-[var(--text-secondary)]">
                      No workout history recorded for this month yet.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[580px] text-left text-sm">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-[11px] font-medium uppercase tracking-wider text-[var(--text-muted)]">
                          <th className="pb-2.5 pr-3">Status</th>
                          <th className="pb-2.5 pr-3">Date</th>
                          <th className="pb-2.5 pr-3">Workout / Muscle</th>
                          <th className="pb-2.5 pr-3">Exercises</th>
                          <th className="pb-2.5 pr-3">Duration</th>
                          <th className="pb-2.5 pr-3">Notes</th>
                          <th className="pb-2.5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)]/60">
                        {monthAllHistory.map((w) => {
                          const snapDone =
                            w.exercisesSnapshot?.filter((e) => e.completed).length || 0;
                          const setsDone =
                            w.exercisesSnapshot
                              ?.filter((e) => e.completed)
                              .reduce((sum, e) => sum + e.sets, 0) || 0;

                          return (
                            <tr key={w.id} className="group">
                              <td className="py-3 pr-3">
                                <CheckCircle
                                  size="sm"
                                  accent="green"
                                  checked={w.completed}
                                  onChange={() => toggleWorkout(w.id)}
                                  label={`Toggle ${w.activity}`}
                                />
                              </td>
                              <td className="py-3 pr-3 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                                {formatWeekdayShort(w.date)}, {formatMonthDay(w.date)}
                              </td>
                              <td className="py-3 pr-3">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`h-2 w-2 shrink-0 rounded-full ${CAT_COLORS[w.category].dot}`}
                                  />
                                  <div>
                                    <span className="font-medium text-[var(--text-primary)]">
                                      {w.activity}
                                    </span>
                                    {w.muscleGroup && (
                                      <span className="block text-[11px] text-[var(--text-secondary)]">
                                        {w.muscleGroup} · {formatTime12h(w.time)}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="py-3 pr-3 text-xs text-[var(--text-secondary)]">
                                {snapDone > 0
                                  ? `${snapDone} ex · ${setsDone} sets`
                                  : w.status === 'skipped'
                                  ? 'Skipped'
                                  : w.status === 'rescheduled'
                                  ? 'Rescheduled'
                                  : 'Session'}
                              </td>
                              <td className="py-3 pr-3 text-xs tabular-nums text-[var(--text-primary)] whitespace-nowrap">
                                {w.durationMinutes} min
                              </td>
                              <td className="py-3 pr-3 text-xs text-[var(--text-secondary)] max-w-[150px] truncate">
                                {w.notes || '—'}
                              </td>
                              <td className="py-3 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => openEditWorkout(w)}
                                  aria-label={`Edit ${w.activity}`}
                                  className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  <Pencil size={13} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteTarget(w)}
                                  aria-label={`Delete ${w.activity}`}
                                  className="ml-1 rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </Card>
            </div>

            {/* Right: Training Days Mini Calendar + Split Quick Preview */}
            <div className="space-y-4 lg:col-span-4">
              <Card padding="sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Training days
                  </h2>
                  <span className="text-xs font-medium text-[var(--text-secondary)]">
                    {formatMonthYear(date)}
                  </span>
                </div>

                <div className="mb-1.5 grid grid-cols-7 gap-1 text-center text-[10px] font-medium text-[var(--text-muted)]">
                  {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, idx) => (
                    <div key={idx}>{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {monthGrid.map(({ date: cellDate, inCurrentMonth }) => {
                    const trained = completedDatesSet.has(cellDate);
                    const selected = cellDate === date;
                    const dayNum = parseISODate(cellDate).getDate();

                    return (
                      <button
                        key={cellDate}
                        type="button"
                        onClick={() => setSelectedDate(cellDate)}
                        className={`flex h-8 items-center justify-center rounded-full text-xs font-medium tabular-nums transition-all cursor-pointer ${
                          !inCurrentMonth
                            ? 'opacity-25 text-[var(--text-muted)]'
                            : trained
                            ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                            : selected
                            ? 'border border-[var(--text-primary)] text-[var(--text-primary)]'
                            : 'text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)]'
                        }`}
                      >
                        {dayNum}
                      </button>
                    );
                  })}
                </div>
              </Card>

              <Card padding="sm">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-base font-semibold text-[var(--text-primary)]">
                    Weekly split
                  </h2>
                  <button
                    type="button"
                    onClick={() => setTab('routine')}
                    className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                  >
                    Customize
                  </button>
                </div>
                <div className="space-y-1.5">
                  {WEEKDAY_ORDER_MON_FIRST.map((wd) => {
                    const sp = state.fitnessSplits.find((s) => s.weekday === wd);
                    const isCurrentWd = parseISODate(date).getDay() === wd;
                    return (
                      <div
                        key={wd}
                        className={`flex items-center justify-between rounded-xl px-3 py-1.5 text-xs ${
                          isCurrentWd
                            ? 'bg-[var(--bg-subtle)] font-semibold text-[var(--text-primary)]'
                            : 'bg-[var(--bg-input)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <span>{WEEKDAY_NAMES_FULL[wd]}</span>
                        <span>{sp?.isRestDay ? 'Rest' : sp?.muscleGroup}</span>
                      </div>
                    );
                  })}
                </div>
              </Card>
            </div>
          </div>
        </>
      ) : (
        /* Tab 2: Recurring Weekly Muscle Split & Exercises */
        <div className="space-y-5">
          {/* Weekly Muscle Group Split Editor */}
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Weekly muscle group split
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Customize each weekday’s focus or rest day — workouts automatically schedule each week.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
              {WEEKDAY_ORDER_MON_FIRST.map((wd) => {
                const split = state.fitnessSplits.find((s) => s.weekday === wd);
                if (!split) return null;
                return (
                  <div
                    key={wd}
                    className="flex flex-col justify-between rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 space-y-2.5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[var(--text-primary)]">
                        {WEEKDAY_NAMES_FULL[wd]}
                      </span>
                      <label className="inline-flex items-center gap-1 text-[10px] text-[var(--text-secondary)] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={split.isRestDay}
                          onChange={(e) =>
                            updateFitnessSplit(wd, {
                              isRestDay: e.target.checked,
                              muscleGroup: e.target.checked
                                ? 'Rest'
                                : split.muscleGroup === 'Rest'
                                ? 'Workout'
                                : split.muscleGroup,
                            })
                          }
                          className="h-3.5 w-3.5 rounded accent-[var(--text-primary)]"
                        />
                        Rest
                      </label>
                    </div>

                    <input
                      type="text"
                      value={split.muscleGroup}
                      disabled={split.isRestDay}
                      onChange={(e) =>
                        updateFitnessSplit(wd, { muscleGroup: e.target.value })
                      }
                      placeholder="Muscle group"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-medium text-[var(--text-primary)] outline-none disabled:opacity-50"
                    />

                    <select
                      value={split.category}
                      disabled={split.isRestDay}
                      onChange={(e) =>
                        updateFitnessSplit(wd, {
                          category: e.target.value as WorkoutCategory,
                        })
                      }
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 py-1 text-[11px] text-[var(--text-secondary)] outline-none disabled:opacity-50"
                    >
                      {WORKOUT_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>

                    {!split.isRestDay && (
                      <button
                        type="button"
                        onClick={() => openAddRoutineExercise(split.muscleGroup, wd)}
                        className="w-full rounded-xl border border-dashed border-[var(--border-strong)] py-1 text-[11px] font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        + Add exercise
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          {/* Exercises Under Each Muscle Group + Recurrence Rules */}
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Routine exercises &amp; alternate-week rules
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Support every day, weekly, alternate-week (every 2 weeks), or custom intervals anchored to a start date.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {['All', ...muscleGroupsList].map((mg) => (
                  <button
                    key={mg}
                    type="button"
                    onClick={() => setRoutineFilterGroup(mg)}
                    className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                      routineFilterGroup === mg
                        ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                        : 'bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {mg}
                  </button>
                ))}
              </div>
            </div>

            {sortedExercises.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
                <Dumbbell size={24} className="mx-auto mb-2 text-[var(--text-muted)]" />
                <p className="text-sm text-[var(--text-secondary)]">
                  No exercises in this filter yet.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {sortedExercises.map((ex, idx) => {
                  const recLabel =
                    ex.recurrenceType === 'daily'
                      ? 'Every day'
                      : ex.recurrenceType === 'custom-days'
                      ? `Every ${ex.intervalDays || 1} days (from ${formatMonthDay(ex.anchorDate)})`
                      : `${ex.intervalWeeks > 1 ? `Every ${ex.intervalWeeks} weeks` : 'Weekly'} · ${ex.weekdays
                          .map((w) => WEEKDAY_NAMES_FULL[w].slice(0, 3))
                          .join(', ')}`;

                  return (
                    <div
                      key={ex.id}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-3"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[var(--accent-green-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-green-text)]">
                            {ex.muscleGroup}
                          </span>
                          <span className="text-sm font-semibold text-[var(--text-primary)]">
                            {ex.name}
                          </span>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-[var(--text-secondary)]">
                          <span>
                            {ex.sets} sets × {ex.reps} reps
                          </span>
                          {ex.weight && <span>Weight: {ex.weight}</span>}
                          {ex.restSeconds ? <span>Rest: {ex.restSeconds}s</span> : null}
                          <span className="inline-flex items-center gap-1 text-[var(--text-primary)]">
                            <Repeat size={11} /> {recLabel}
                          </span>
                        </div>
                        {ex.notes && (
                          <p className="mt-0.5 text-[11px] text-[var(--text-muted)]">
                            {ex.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveExercise(ex.id, 'up')}
                          aria-label="Move exercise up"
                          className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowUp size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === sortedExercises.length - 1}
                          onClick={() => moveExercise(ex.id, 'down')}
                          aria-label="Move exercise down"
                          className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                        >
                          <ArrowDown size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditRoutineExercise(ex)}
                          aria-label={`Edit ${ex.name}`}
                          className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteExTarget(ex)}
                          aria-label={`Delete ${ex.name}`}
                          className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Reschedule Modal */}
      <Modal
        open={rescheduleOpen}
        onClose={() => setRescheduleOpen(false)}
        title="Reschedule workout"
        maxWidth="max-w-sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (todaysSplit && rescheduleTargetDate) {
              rescheduleWorkout(date, rescheduleTargetDate, todaysSplit);
              setRescheduleOpen(false);
            }
          }}
          className="space-y-4"
        >
          <p className="text-xs text-[var(--text-secondary)]">
            Move <strong>{todaysSplit?.muscleGroup}</strong> from{' '}
            {formatMonthDay(date)} to another date:
          </p>
          <input
            type="date"
            value={rescheduleTargetDate}
            onChange={(e) => setRescheduleTargetDate(e.target.value)}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRescheduleOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Reschedule
            </button>
          </div>
        </form>
      </Modal>

      {/* Add/Edit Routine Exercise Modal */}
      <Modal
        open={exModalOpen}
        onClose={() => setExModalOpen(false)}
        title={editingEx ? 'Edit routine exercise' : 'Add routine exercise'}
      >
        <form onSubmit={handleSaveRoutineExercise} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Exercise name
              </label>
              <input
                type="text"
                value={exName}
                onChange={(e) => setExName(e.target.value)}
                placeholder="e.g. Bench Press"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Muscle group
              </label>
              <input
                type="text"
                value={exMuscle}
                onChange={(e) => setExMuscle(e.target.value)}
                placeholder="e.g. Chest"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Sets
              </label>
              <input
                type="number"
                min={1}
                value={exSets}
                onChange={(e) => setExSets(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Reps
              </label>
              <input
                type="text"
                value={exReps}
                onChange={(e) => setExReps(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Weight
              </label>
              <input
                type="text"
                value={exWeight}
                onChange={(e) => setExWeight(e.target.value)}
                placeholder="60 kg"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Rest (sec)
              </label>
              <input
                type="number"
                min={0}
                value={exRest}
                onChange={(e) => setExRest(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Schedule rule
                </label>
                <select
                  value={exRecurrenceType}
                  onChange={(e) =>
                    setExRecurrenceType(e.target.value as ExerciseRecurrenceType)
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                >
                  <option value="weekly">Selected weekdays / weekly interval</option>
                  <option value="daily">Every day</option>
                  <option value="custom-days">Custom day interval</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Anchor start date
                </label>
                <input
                  type="date"
                  value={exAnchorDate}
                  onChange={(e) => setExAnchorDate(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>

            {exRecurrenceType === 'weekly' && (
              <>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAY_ORDER_MON_FIRST.map((wd) => {
                    const active = exWeekdays.includes(wd);
                    return (
                      <button
                        key={wd}
                        type="button"
                        onClick={() => toggleExWeekday(wd)}
                        className={`rounded-lg border py-1 text-[11px] font-medium cursor-pointer ${
                          active
                            ? 'border-transparent bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]'
                        }`}
                      >
                        {WEEKDAY_NAMES_FULL[wd].slice(0, 3)}
                      </button>
                    );
                  })}
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Repeat every N weeks (1 = every week, 2 = alternate weeks)
                  </label>
                  <select
                    value={exIntervalWeeks}
                    onChange={(e) => setExIntervalWeeks(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                  >
                    <option value="1">Every week</option>
                    <option value="2">Every 2 weeks (Alternate weeks)</option>
                    <option value="3">Every 3 weeks</option>
                    <option value="4">Every 4 weeks</option>
                  </select>
                </div>
              </>
            )}

            {exRecurrenceType === 'custom-days' && (
              <div>
                <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                  Repeat every N days
                </label>
                <input
                  type="number"
                  min={1}
                  value={exIntervalDays}
                  onChange={(e) => setExIntervalDays(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
                />
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Notes (optional)
            </label>
            <input
              type="text"
              value={exNotes}
              onChange={(e) => setExNotes(e.target.value)}
              placeholder="Form cues or tempo..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => setExModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              {editingEx ? 'Save exercise' : 'Add exercise'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Manual Workout Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit workout record' : 'Log workout'}
      >
        <form onSubmit={handleSaveWorkout} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Activity
              </label>
              <input
                type="text"
                value={wActivity}
                onChange={(e) => setWActivity(e.target.value)}
                placeholder="e.g. Chest Day"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Muscle group
              </label>
              <input
                type="text"
                value={wMuscleGroup}
                onChange={(e) => setWMuscleGroup(e.target.value)}
                placeholder="e.g. Chest"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <select
                value={wCategory}
                onChange={(e) => setWCategory(e.target.value as WorkoutCategory)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              >
                {WORKOUT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Date
              </label>
              <input
                type="date"
                value={wDate}
                onChange={(e) => setWDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Time
              </label>
              <input
                type="time"
                value={wTime}
                onChange={(e) => setWTime(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                value={wDuration}
                onChange={(e) => setWDuration(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Notes (optional)
            </label>
            <input
              type="text"
              value={wNotes}
              onChange={(e) => setWNotes(e.target.value)}
              placeholder="Pace, weights, or how it felt..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={wCompleted}
              onChange={(e) => setWCompleted(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--text-primary)]"
            />
            Completed
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              {editing ? 'Save workout' : 'Add workout'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete workout record"
        message={`Remove "${deleteTarget?.activity}" from workout history?`}
        onConfirm={() => deleteTarget && deleteWorkout(deleteTarget.id)}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteExTarget)}
        title="Delete routine exercise"
        message={`Remove "${deleteExTarget?.name}" from your recurring routine? Past workout history records will remain intact.`}
        onConfirm={() => deleteExTarget && deleteRoutineExercise(deleteExTarget.id)}
        onCancel={() => setDeleteExTarget(null)}
      />
    </div>
  );
};
