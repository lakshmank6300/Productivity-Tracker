import type {
  FitnessDaySplit,
  RoutineExercise,
  WeekdayIndex,
  WorkoutEntry,
} from '../types/tracker';
import { diffDays, getWeekStartISO, parseISODate } from './date';

export const WEEKDAY_NAMES_FULL: Record<WeekdayIndex, string> = {
  1: 'Monday',
  2: 'Tuesday',
  3: 'Wednesday',
  4: 'Thursday',
  5: 'Friday',
  6: 'Saturday',
  0: 'Sunday',
};

export const WEEKDAY_ORDER_MON_FIRST: WeekdayIndex[] = [1, 2, 3, 4, 5, 6, 0];

export function isExerciseDueOnDate(
  exercise: RoutineExercise,
  dateIso: string
): boolean {
  const dt = parseISODate(dateIso);
  const weekday = dt.getDay() as WeekdayIndex;

  if (exercise.recurrenceType === 'daily') {
    const anchor = exercise.anchorDate || dateIso;
    return diffDays(anchor, dateIso) >= 0;
  }

  if (exercise.recurrenceType === 'custom-days') {
    const anchor = exercise.anchorDate || dateIso;
    const days = diffDays(anchor, dateIso);
    const interval = Math.max(1, exercise.intervalDays || 1);
    return days >= 0 && days % interval === 0;
  }

  // 'weekly' (every week, every 2 weeks, every 3 weeks, selected weekdays)
  if (!exercise.weekdays.includes(weekday)) return false;

  const anchorWeek = getWeekStartISO(exercise.anchorDate || dateIso);
  const targetWeek = getWeekStartISO(dateIso);
  const weeksDiff = Math.round(diffDays(anchorWeek, targetWeek) / 7);
  const intervalWeeks = Math.max(1, exercise.intervalWeeks || 1);

  return weeksDiff >= 0 && weeksDiff % intervalWeeks === 0;
}

export function getScheduledSplitForDate(
  dateIso: string,
  splits: FitnessDaySplit[]
): FitnessDaySplit | undefined {
  const weekday = parseISODate(dateIso).getDay() as WeekdayIndex;
  return splits.find((s) => s.weekday === weekday);
}

export function getScheduledExercisesForDate(
  dateIso: string,
  exercises: RoutineExercise[]
): RoutineExercise[] {
  return exercises
    .filter((ex) => isExerciseDueOnDate(ex, dateIso))
    .sort((a, b) => a.order - b.order);
}

export function isDateScheduledTrainingDay(
  dateIso: string,
  splits: FitnessDaySplit[],
  exercises: RoutineExercise[],
  workouts: WorkoutEntry[]
): boolean {
  // Check if rescheduled to this date
  if (workouts.some((w) => w.date === dateIso && w.status !== 'skipped')) {
    return true;
  }
  const split = getScheduledSplitForDate(dateIso, splits);
  const due = getScheduledExercisesForDate(dateIso, exercises);
  if (split?.isRestDay && due.length === 0) return false;
  return due.length > 0 || Boolean(split && !split.isRestDay);
}
