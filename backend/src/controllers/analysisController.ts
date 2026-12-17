import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { DietPlan, FoodIntake } from '../models/Diet.js';
import { Expense } from '../models/Finance.js';
import {
  FitnessRoutine,
  WorkoutRecord,
  WorkoutSchedule,
} from '../models/Fitness.js';
import { Habit, HabitCompletion } from '../models/LifeTracking.js';
import {
  SelfCareCompletion,
  SelfCareRoutine,
} from '../models/SelfCare.js';
import { User } from '../models/User.js';
import { WorkTask } from '../models/WorkTask.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

type AnalysisCategoryOption =
  | 'overall'
  | 'work'
  | 'fitness'
  | 'diet'
  | 'self-care'
  | 'habits'
  | 'finance';

function parseIso(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

function getMonthDaysIso(monthPrefix: string): string[] {
  const [y, m] = monthPrefix.split('-').map(Number);
  const daysInMonth = new Date(y, m, 0).getDate();
  return Array.from({ length: daysInMonth }, (_, i) => {
    const day = String(i + 1).padStart(2, '0');
    return `${monthPrefix}-${day}`;
  });
}

function diffDaysIso(fromIso: string, toIso: string): number {
  const a = parseIso(fromIso);
  const b = parseIso(toIso);
  return Math.round(
    (Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) -
      Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) /
      86400000
  );
}

function getWeekStartIso(iso: string): string {
  const dt = parseIso(iso);
  const day = dt.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

function isExerciseDue(
  ex: {
    recurrenceType: string;
    weekdays: number[];
    intervalWeeks: number;
    intervalDays?: number;
    anchorDate: string;
  },
  dateIso: string
): boolean {
  const wd = parseIso(dateIso).getDay();
  if (ex.recurrenceType === 'daily') {
    return diffDaysIso(ex.anchorDate || dateIso, dateIso) >= 0;
  }
  if (ex.recurrenceType === 'custom-days') {
    const days = diffDaysIso(ex.anchorDate || dateIso, dateIso);
    const interval = Math.max(1, ex.intervalDays || 1);
    return days >= 0 && days % interval === 0;
  }
  if (!ex.weekdays.includes(wd)) return false;
  const weeksDiff = Math.round(
    diffDaysIso(getWeekStartIso(ex.anchorDate || dateIso), getWeekStartIso(dateIso)) / 7
  );
  return weeksDiff >= 0 && weeksDiff % Math.max(1, ex.intervalWeeks || 1) === 0;
}

export const getMonthlyAnalysis = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    const todayIso = new Date().toISOString().slice(0, 10);
    const monthPrefix =
      typeof req.query.month === 'string' && /^\d{4}-\d{2}$/.test(req.query.month)
        ? req.query.month
        : todayIso.slice(0, 7);

    const category = (
      typeof req.query.category === 'string' ? req.query.category : 'overall'
    ) as AnalysisCategoryOption;

    const days = getMonthDaysIso(monthPrefix);
    const firstDay = days[0];
    const lastDay = days[days.length - 1];
    const cutoffDate =
      todayIso < firstDay ? firstDay : todayIso > lastDay ? lastDay : todayIso;

    const [
      workTasks,
      splits,
      exercises,
      workoutRecords,
      dietPlans,
      foodIntakes,
      scRoutines,
      scCompletions,
      habits,
      habitCompletions,
      expenses,
    ] = await Promise.all([
      WorkTask.find({ userId, dueDate: { $regex: `^${monthPrefix}` } }),
      FitnessRoutine.find({ userId }),
      WorkoutSchedule.find({ userId }),
      WorkoutRecord.find({ userId, date: { $regex: `^${monthPrefix}` } }),
      DietPlan.find({ userId, date: { $regex: `^${monthPrefix}` } }),
      FoodIntake.find({ userId, date: { $regex: `^${monthPrefix}` } }),
      SelfCareRoutine.find({ userId }),
      SelfCareCompletion.find({
        userId,
        date: { $regex: `^${monthPrefix}` },
        completed: true,
      }),
      Habit.find({ userId }),
      HabitCompletion.find({
        userId,
        date: { $regex: `^${monthPrefix}` },
        completed: true,
      }),
      Expense.find({ userId, date: { $regex: `^${monthPrefix}` } }),
    ]);

    const dietPlanByDate = new Map(dietPlans.map((p) => [p.date, p]));
    const scCompSet = new Set(
      scCompletions.map((c) => `${c.routineId.toString()}|${c.date}`)
    );
    const habitCompSet = new Set(
      habitCompletions.map((c) => `${c.habitId.toString()}|${c.date}`)
    );

    const slots = ['breakfast', 'lunch', 'dinner', 'snacks'] as const;

    // Monthly totals
    const completedWorkTasks = workTasks.filter((t) => t.completed).length;
    const totalWorkTasks = workTasks.length;

    const completedWorkoutsCount = workoutRecords.filter(
      (w) => w.completed && w.status !== 'skipped'
    ).length;

    let totalPlannedWorkouts = 0;
    let totalScScheduled = 0;
    let totalScCompleted = 0;
    let totalDietPlannedSlots = 0;
    let totalDietActualMatched = 0;
    let totalHabitScheduled = 0;
    let totalHabitCompleted = 0;

    const dailySeries = days.map((d) => {
      const dayNum = Number(d.slice(8, 10));
      const wd = parseIso(d).getDay();
      const label = parseIso(d).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });

      // Work daily %
      const dayWork = workTasks.filter((t) => t.dueDate === d);
      const dayWorkDone = dayWork.filter((t) => t.completed).length;
      const workPct = dayWork.length
        ? Math.round((dayWorkDone / dayWork.length) * 100)
        : null;

      // Fitness daily %
      const split = splits.find((s) => s.weekday === wd);
      const dueEx = exercises.filter((ex) => isExerciseDue(ex, d));
      const isTrainingDay = (split && !split.isRestDay) || dueEx.length > 0;
      if (isTrainingDay) totalPlannedWorkouts++;
      const dayWorkouts = workoutRecords.filter(
        (w) => w.date === d && w.status !== 'skipped'
      );
      const dayCompletedWorkout = dayWorkouts.some((w) => w.completed);
      let fitnessPct: number | null = null;
      if (dueEx.length > 0) {
        const doneIds = new Set<string>();
        dayWorkouts.forEach((w) =>
          w.exercisesSnapshot?.forEach((sn) => {
            if (sn.completed) doneIds.add(sn.exerciseId);
          })
        );
        if (doneIds.size > 0) {
          fitnessPct = Math.round((doneIds.size / dueEx.length) * 100);
        } else if (dayCompletedWorkout) {
          fitnessPct = 100;
        } else if (isTrainingDay && d <= cutoffDate) {
          fitnessPct = 0;
        }
      } else if (isTrainingDay && d <= cutoffDate) {
        fitnessPct = dayCompletedWorkout ? 100 : 0;
      } else if (dayCompletedWorkout) {
        fitnessPct = 100;
      }

      // Diet daily adherence % (actual intake vs planned slots)
      const plan = dietPlanByDate.get(d);
      const dayIntake = foodIntakes.filter((f) => f.date === d);
      let dayPlannedSlots = 0;
      let dayMatchedSlots = 0;
      slots.forEach((sl) => {
        const hasPlan = (plan?.[sl]?.length || 0) > 0;
        const hasActual = dayIntake.some((f) => f.mealType === sl);
        if (hasPlan) {
          dayPlannedSlots++;
          totalDietPlannedSlots++;
          if (hasActual) {
            dayMatchedSlots++;
            totalDietActualMatched++;
          }
        }
      });
      const dietPct =
        dayPlannedSlots > 0
          ? Math.round((dayMatchedSlots / dayPlannedSlots) * 100)
          : dayIntake.length > 0
          ? 100
          : null;

      // Self-care daily %
      const daySteps = scRoutines.filter((r) => r.assignedWeekdays.includes(wd));
      const dayStepsDone = daySteps.filter((r) =>
        scCompSet.has(`${r._id.toString()}|${d}`)
      ).length;
      if (d <= cutoffDate) {
        totalScScheduled += daySteps.length;
        totalScCompleted += dayStepsDone;
      }
      const selfCarePct = daySteps.length
        ? Math.round((dayStepsDone / daySteps.length) * 100)
        : null;

      // Habits daily %
      const dayHabitsDone = habits.filter((h) =>
        habitCompSet.has(`${h._id.toString()}|${d}`)
      ).length;
      if (d <= cutoffDate) {
        totalHabitScheduled += habits.length;
        totalHabitCompleted += dayHabitsDone;
      }
      const habitsPct = habits.length
        ? Math.round((dayHabitsDone / habits.length) * 100)
        : null;

      // Overall daily score across categories that have data on day `d`
      const w = user.analysisWeights;
      const parts: { val: number; weight: number }[] = [];
      if (workPct !== null) parts.push({ val: workPct, weight: w.work });
      if (fitnessPct !== null) parts.push({ val: fitnessPct, weight: w.fitness });
      if (selfCarePct !== null) parts.push({ val: selfCarePct, weight: w.selfCare });
      if (dietPct !== null) parts.push({ val: dietPct, weight: w.diet });
      if (habitsPct !== null && d <= cutoffDate)
        parts.push({ val: habitsPct, weight: w.habits });

      const activeW = parts.reduce((s, p) => s + p.weight, 0);
      const overallPct =
        activeW > 0
          ? Math.round(parts.reduce((s, p) => s + (p.val * p.weight) / activeW, 0))
          : 0;

      // Daily financial spending
      const daySpending = expenses
        .filter((e) => e.date === d)
        .reduce((s, e) => s + e.amount, 0);

      let value = 0;
      if (category === 'work') value = workPct ?? 0;
      else if (category === 'fitness') value = fitnessPct ?? 0;
      else if (category === 'diet') value = dietPct ?? 0;
      else if (category === 'self-care') value = selfCarePct ?? 0;
      else if (category === 'habits') value = habitsPct ?? 0;
      else if (category === 'finance') value = daySpending;
      else value = overallPct;

      return {
        day: String(dayNum),
        date: d,
        label,
        value,
        overallScore: overallPct,
      };
    });

    const workScore = totalWorkTasks
      ? Math.round((completedWorkTasks / totalWorkTasks) * 100)
      : null;
    const fitnessScore = totalPlannedWorkouts
      ? Math.min(100, Math.round((completedWorkoutsCount / totalPlannedWorkouts) * 100))
      : completedWorkoutsCount > 0
      ? 100
      : null;
    const selfCareScore = totalScScheduled
      ? Math.round((totalScCompleted / totalScScheduled) * 100)
      : null;
    const dietDaysLogged = new Set(foodIntakes.map((f) => f.date)).size;
    const dietScore = totalDietPlannedSlots
      ? Math.round((totalDietActualMatched / totalDietPlannedSlots) * 100)
      : dietDaysLogged > 0
      ? Math.round((dietDaysLogged / Math.max(1, days.filter((d) => d <= cutoffDate).length)) * 100)
      : null;
    const habitsScore =
      totalHabitScheduled && totalHabitCompleted > 0
        ? Math.round((totalHabitCompleted / totalHabitScheduled) * 100)
        : null;

    const weights = user.analysisWeights;
    const catScores = [
      { label: 'Work', score: workScore, weight: weights.work },
      { label: 'Fitness', score: fitnessScore, weight: weights.fitness },
      { label: 'Self-care', score: selfCareScore, weight: weights.selfCare },
      { label: 'Diet', score: dietScore, weight: weights.diet },
      { label: 'Habits', score: habitsScore, weight: weights.habits },
    ];
    const activeWeight = catScores.reduce(
      (s, c) => (c.score !== null ? s + c.weight : s),
      0
    );
    const overallProductivityScore =
      activeWeight > 0
        ? Math.round(
            catScores.reduce(
              (s, c) => (c.score !== null ? s + (c.score * c.weight) / activeWeight : s),
              0
            )
          )
        : 0;

    const totalMonthlyExpenses = expenses.reduce((s, e) => s + e.amount, 0);

    // Compact insights (only when real data supports them)
    const insights: string[] = [];
    const activeCats = catScores
      .filter((c): c is { label: string; score: number; weight: number } => c.score !== null)
      .sort((a, b) => b.score - a.score);

    const bestDay = [...dailySeries]
      .filter((d) => d.date <= cutoffDate && d.overallScore > 0)
      .sort((a, b) => b.overallScore - a.overallScore)[0];

    if (bestDay) {
      insights.push(
        `Your most productive day was ${bestDay.label} with a ${bestDay.overallScore}% overall score.`
      );
    }
    if (activeCats[0]) {
      insights.push(
        `Your most consistent category this month is ${activeCats[0].label} (${activeCats[0].score}%).`
      );
    }
    if (totalWorkTasks > 0) {
      insights.push(
        `You completed ${completedWorkTasks} of ${totalWorkTasks} work tasks (${workScore ?? 0}%).`
      );
    }
    if (activeCats.length > 1) {
      const lowest = activeCats[activeCats.length - 1];
      insights.push(
        `Area that needs attention: ${lowest.label} (${lowest.score}%).`
      );
    }

    const monthLabel = parseIso(`${monthPrefix}-01`).toLocaleDateString('en-US', {
      month: 'long',
      year: 'numeric',
    });

    sendSuccess(res, 'Monthly analysis retrieved', {
      monthPrefix,
      monthLabel,
      category,
      unit: category === 'finance' ? 'currency' : 'percent',
      overview: {
        overallScore: overallProductivityScore,
        completedWorkTasks,
        totalWorkTasks,
        completedWorkouts: completedWorkoutsCount,
        plannedWorkouts: totalPlannedWorkouts,
        selfCareCompletionPct: selfCareScore ?? 0,
        dietAdherencePct: dietScore ?? 0,
        totalMonthlyExpenses,
      },
      chartSeries: dailySeries,
      insights,
    });
  }
);
