import React, { useMemo, useState } from 'react';
import { ArrowRight, Pencil } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DailyScheduleCard } from '../components/today/DailyScheduleCard';
import { RightColumnCards } from '../components/today/RightColumnCards';
import { TrackersCard } from '../components/today/TrackersCard';
import { Card } from '../components/ui/Card';
import { CheckCircle } from '../components/ui/CheckCircle';
import { PebbleStackIllustration } from '../components/ui/PebbleStackIllustration';
import { ProgressBar } from '../components/ui/ProgressBar';
import { WeekDateSelector } from '../components/ui/WeekDateSelector';
import { useApp } from '../context/AppContext';
import { formatMonthDay, formatWeekdayLong, parseISODate } from '../utils/date';
import {
  getScheduledExercisesForDate,
  getScheduledSplitForDate,
} from '../utils/fitnessSchedule';

export const TodayPage: React.FC = () => {
  const {
    state,
    setSelectedDate,
    updateDayMeta,
    toggleWorkTask,
    toggleWorkout,
    toggleSelfCareStepDate,
    toggleScheduledExerciseOnDate,
  } = useApp();

  const date = state.selectedDate;
  const weekday = parseISODate(date).getDay();
  const meta = state.dayMeta[date] ?? { waterGlasses: 0, waterGoal: 8 };
  const dayTitle = meta.title || 'Normal day';

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(dayTitle);

  // Work metrics for selectedDate
  const workForDay = state.workTasks.filter((t) => t.dueDate === date);
  const workDone = workForDay.filter((t) => t.completed).length;
  const workPct = workForDay.length ? Math.round((workDone / workForDay.length) * 100) : 0;

  // Fitness metrics: use logged workouts OR scheduled routine exercises for selectedDate
  const fitnessLoggedForDay = state.workouts.filter(
    (w) => w.date === date && w.status !== 'skipped' && w.status !== 'rescheduled'
  );
  const scheduledSplit = useMemo(
    () => getScheduledSplitForDate(date, state.fitnessSplits),
    [date, state.fitnessSplits]
  );
  const scheduledExercises = useMemo(
    () => getScheduledExercisesForDate(date, state.routineExercises),
    [date, state.routineExercises]
  );

  const dayWorkoutSnapMap = useMemo(() => {
    const map = new Map<string, boolean>();
    fitnessLoggedForDay.forEach((w) => {
      w.exercisesSnapshot?.forEach((sn) => {
        if (sn.completed) map.set(sn.exerciseId, true);
      });
    });
    return map;
  }, [fitnessLoggedForDay]);

  const useRoutineList = fitnessLoggedForDay.length === 0 && scheduledExercises.length > 0;
  const fitnessTotal = useRoutineList ? scheduledExercises.length : fitnessLoggedForDay.length;
  const fitnessDone = useRoutineList
    ? scheduledExercises.filter((ex) => dayWorkoutSnapMap.get(ex.id)).length
    : fitnessLoggedForDay.filter((w) => w.completed).length;
  const fitnessPct = fitnessTotal ? Math.round((fitnessDone / fitnessTotal) * 100) : 0;

  // Day-specific Self-care steps
  const daySelfCareSteps = useMemo(
    () => state.selfCareSteps.filter((s) => s.assignedWeekdays.includes(weekday)),
    [state.selfCareSteps, weekday]
  );
  const selfCareTotal = daySelfCareSteps.length;
  const selfCareDone = daySelfCareSteps.filter((s) =>
    Boolean(s.completedDates[date])
  ).length;
  const selfCarePct = selfCareTotal ? Math.round((selfCareDone / selfCareTotal) * 100) : 0;

  // Overall daily progress
  const totalTasks = workForDay.length + fitnessTotal + selfCareTotal;
  const totalDone = workDone + fitnessDone + selfCareDone;
  const overallPct = totalTasks ? Math.round((totalDone / totalTasks) * 100) : 0;

  const saveDayTitle = (e: React.FormEvent) => {
    e.preventDefault();
    updateDayMeta(date, { title: titleDraft.trim() || 'Normal day' });
    setEditingTitle(false);
  };

  return (
    <div className="space-y-5">
      {/* A. Daily Overview Hero Card */}
      <Card padding="lg">
        <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12">
          <div className="md:col-span-5">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {formatWeekdayLong(date)}
            </h1>
            <div className="mt-1.5 flex items-center gap-2 text-sm text-[var(--text-secondary)]">
              <span>{formatMonthDay(date)}</span>
              <span>·</span>
              {editingTitle ? (
                <form onSubmit={saveDayTitle} className="inline-flex items-center gap-1.5">
                  <input
                    type="text"
                    value={titleDraft}
                    onChange={(e) => setTitleDraft(e.target.value)}
                    onBlur={saveDayTitle}
                    className="rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2 py-0.5 text-xs text-[var(--text-primary)] outline-none"
                    autoFocus
                  />
                </form>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setTitleDraft(dayTitle);
                    setEditingTitle(true);
                  }}
                  className="inline-flex items-center gap-1 rounded-full hover:text-[var(--text-primary)] cursor-pointer"
                  title="Edit day description"
                >
                  <span>{dayTitle}</span>
                  <Pencil size={11} className="opacity-50" />
                </button>
              )}
            </div>
          </div>

          <div className="flex justify-center md:col-span-3">
            <PebbleStackIllustration />
          </div>

          <div className="md:col-span-4 md:pl-4">
            <div className="flex items-baseline justify-between md:justify-end md:gap-4">
              <div className="md:text-right">
                <div className="text-3xl sm:text-4xl font-bold tracking-tight tabular-nums text-[var(--text-primary)]">
                  {overallPct}%
                </div>
                <div className="mt-0.5 text-xs text-[var(--text-secondary)] tabular-nums">
                  {totalDone} / {totalTasks} done
                </div>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-[var(--border-subtle)] pt-3">
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-orange)]" />
                  Work
                </span>
                <span className="font-medium tabular-nums text-[var(--text-primary)]">
                  {workDone}/{workForDay.length}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-green)]" />
                  Fitness
                </span>
                <span className="font-medium tabular-nums text-[var(--text-primary)]">
                  {fitnessDone}/{fitnessTotal}
                </span>
              </div>
              <div className="flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-2 text-[var(--text-secondary)]">
                  <span className="h-2 w-2 rounded-full bg-[var(--accent-pink)]" />
                  Self-care
                </span>
                <span className="font-medium tabular-nums text-[var(--text-primary)]">
                  {selfCareDone}/{selfCareTotal}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* B. Weekly Date Selector */}
      <WeekDateSelector
        selectedDate={date}
        onSelectDate={setSelectedDate}
        getDaySubtitle={(iso) => state.dayMeta[iso]?.title}
      />

      {/* C. Category Progress Cards (Work, Fitness, Self-care) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {/* Work Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Work</h2>
              <span className="text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {workPct}%
              </span>
            </div>
            <ProgressBar value={workPct} color="orange" />

            <div className="mt-4 space-y-2.5">
              {workForDay.length === 0 ? (
                <p className="py-2 text-xs text-[var(--text-muted)]">
                  No work tasks scheduled for this day.
                </p>
              ) : (
                workForDay.slice(0, 4).map((task) => (
                  <div key={task.id} className="flex items-center gap-2.5">
                    <CheckCircle
                      size="sm"
                      accent="orange"
                      checked={task.completed}
                      onChange={() => toggleWorkTask(task.id)}
                      label={`Toggle ${task.title}`}
                    />
                    <span
                      className={`truncate text-xs sm:text-sm ${
                        task.completed
                          ? 'text-[var(--text-muted)] line-through'
                          : 'text-[var(--text-primary)]'
                      }`}
                    >
                      {task.title}
                    </span>
                  </div>
                ))
              )}
              {workForDay.length > 4 && (
                <p className="text-[11px] text-[var(--text-muted)]">
                  +{workForDay.length - 4} more tasks
                </p>
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
            <span className="text-[var(--text-secondary)] tabular-nums">
              {workDone} / {workForDay.length} done
            </span>
            <Link
              to="/work"
              className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] hover:opacity-75"
            >
              Open <ArrowRight size={12} />
            </Link>
          </div>
        </Card>

        {/* Fitness Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Fitness</h2>
              <span className="text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {fitnessPct}%
              </span>
            </div>
            <ProgressBar value={fitnessPct} color="green" />

            <div className="mt-4 space-y-2.5">
              {fitnessTotal === 0 ? (
                <p className="py-2 text-xs text-[var(--text-muted)]">
                  {scheduledSplit?.isRestDay
                    ? 'Rest day — recovery & light mobility.'
                    : 'No workouts scheduled for this day.'}
                </p>
              ) : useRoutineList ? (
                scheduledExercises.slice(0, 4).map((ex) => {
                  const checked = Boolean(dayWorkoutSnapMap.get(ex.id));
                  return (
                    <div key={ex.id} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle
                          size="sm"
                          accent="green"
                          checked={checked}
                          onChange={() =>
                            toggleScheduledExerciseOnDate(
                              date,
                              ex,
                              !checked,
                              scheduledSplit?.muscleGroup || ex.muscleGroup,
                              scheduledSplit?.category || 'Strength'
                            )
                          }
                          label={`Toggle ${ex.name}`}
                        />
                        <span
                          className={`truncate text-xs sm:text-sm ${
                            checked
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {ex.name}
                        </span>
                      </div>
                      <span className="shrink-0 text-[11px] text-[var(--text-muted)] tabular-nums">
                        {ex.sets}×{ex.reps}
                      </span>
                    </div>
                  );
                })
              ) : (
                fitnessLoggedForDay.slice(0, 4).map((w) => (
                  <div key={w.id} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle
                        size="sm"
                        accent="green"
                        checked={w.completed}
                        onChange={() => toggleWorkout(w.id)}
                        label={`Toggle ${w.activity}`}
                      />
                      <span
                        className={`truncate text-xs sm:text-sm ${
                          w.completed
                            ? 'text-[var(--text-muted)] line-through'
                            : 'text-[var(--text-primary)]'
                        }`}
                      >
                        {w.activity}
                      </span>
                    </div>
                    <span className="shrink-0 text-[11px] text-[var(--text-muted)] tabular-nums">
                      {w.durationMinutes}m
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
            <span className="text-[var(--text-secondary)] tabular-nums">
              {fitnessDone} / {fitnessTotal} done
            </span>
            <Link
              to="/fitness"
              className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] hover:opacity-75"
            >
              Open <ArrowRight size={12} />
            </Link>
          </div>
        </Card>

        {/* Self-care Card */}
        <Card className="flex flex-col justify-between">
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">Self-care</h2>
              <span className="text-base font-semibold tabular-nums text-[var(--text-primary)]">
                {selfCarePct}%
              </span>
            </div>
            <ProgressBar value={selfCarePct} color="pink" />

            <div className="mt-4 space-y-2.5">
              {state.selfCareCategories
                .map((cat) => ({
                  cat,
                  steps: daySelfCareSteps.filter((s) => s.categoryId === cat.id),
                }))
                .filter((g) => g.steps.length > 0)
                .slice(0, 4)
                .map(({ cat, steps }) => {
                  const done = steps.filter((s) => Boolean(s.completedDates[date])).length;
                  const allDone = steps.length > 0 && done === steps.length;
                  return (
                    <div key={cat.id} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <CheckCircle
                          size="sm"
                          accent="pink"
                          checked={allDone}
                          onChange={() => {
                            steps.forEach((st) => {
                              const isDone = Boolean(st.completedDates[date]);
                              if (allDone ? isDone : !isDone) {
                                toggleSelfCareStepDate(st.id, date);
                              }
                            });
                          }}
                          label={`Toggle all ${cat.name} steps`}
                        />
                        <span
                          className={`truncate text-xs sm:text-sm ${
                            allDone
                              ? 'text-[var(--text-secondary)]'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {cat.name}
                        </span>
                      </div>
                      <span className="shrink-0 text-xs text-[var(--text-secondary)] tabular-nums">
                        {done}/{steps.length}
                      </span>
                    </div>
                  );
                })}
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3 text-xs">
            <span className="text-[var(--text-secondary)] tabular-nums">
              {selfCareDone} / {selfCareTotal} done
            </span>
            <Link
              to="/self-care"
              className="inline-flex items-center gap-1 font-medium text-[var(--text-primary)] hover:opacity-75"
            >
              Open <ArrowRight size={12} />
            </Link>
          </div>
        </Card>
      </div>

      {/* D, E, F, G, H — Lower 3-column grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <DailyScheduleCard />
        </div>
        <div className="lg:col-span-4">
          <TrackersCard />
        </div>
        <div className="lg:col-span-3">
          <RightColumnCards />
        </div>
      </div>
    </div>
  );
};
