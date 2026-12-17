import type { AnalysisWeights, AppState, DietMealSlot } from '../types/tracker';
import {
  addMonths,
  formatMonthDay,
  formatMonthYear,
  formatWeekdayLong,
  getMonthDays,
  getWeekStartISO,
  parseISODate,
} from './date';
import {
  getScheduledExercisesForDate,
  getScheduledSplitForDate,
} from './fitnessSchedule';

export interface CategoryScoreDetail {
  key: keyof AnalysisWeights;
  label: string;
  score: number | null; // null if no data in period
  weight: number;
  effectiveWeight: number;
  hasData: boolean;
  summary: string;
}

export interface MonthlyAnalyticsReport {
  monthPrefix: string; // YYYY-MM
  monthLabel: string;
  cutoffDate: string; // min(last day of month, referenceToday)

  overallScore: number;
  activeWeightTotal: number;
  categories: CategoryScoreDetail[];

  work: {
    totalTasks: number;
    completedTasks: number;
    pendingTasks: number;
    overdueTasks: number;
    completionPct: number;
    dailyCompleted: { day: string; date: string; completed: number; cumulative: number }[];
    donut: { name: string; value: number }[];
    weeklyComparison: { week: string; completed: number; pending: number }[];
  };

  fitness: {
    totalCompleted: number;
    plannedSessions: number;
    missedCount: number;
    totalDurationMin: number;
    completionPct: number;
    weeklyFrequency: { week: string; planned: number; completed: number }[];
    muscleDistribution: { name: string; value: number }[];
    dailyDuration: { day: string; date: string; minutes: number }[];
  };

  diet: {
    daysWithLogs: number;
    totalDaysConsidered: number;
    plannedSlots: number;
    actualMatchedSlots: number;
    totalActualEntries: number;
    adherencePct: number;
    loggingConsistencyPct: number;
    topFoods: { name: string; count: number }[];
    plannedVsActualBar: { slot: string; planned: number; actual: number }[];
    mealDistributionPie: { name: string; value: number }[];
    weeklyConsistency: { week: string; adherencePct: number; loggedEntries: number }[];
    dailyHeatmap: { date: string; value: number; max: number; label: string }[];
  };

  selfCare: {
    totalScheduled: number;
    totalCompleted: number;
    completionPct: number;
    morningPct: number;
    nightPct: number;
    hairPct: number;
    mostConsistentWeekday: string;
    dailyLine: { day: string; date: string; pct: number }[];
    categoryDonut: { name: string; value: number }[];
    weeklyBar: { week: string; pct: number }[];
    dailyHeatmap: { date: string; value: number; max: number; label: string }[];
  };

  money: {
    totalIncome: number;
    totalExpenses: number;
    remainingBalance: number;
    netSavings: number;
    savingsRatePct: number;
    groceryExpenses: number;
    grocerySharePct: number;
    incomeVsExpenseBar: { name: string; income: number; expenses: number }[];
    categoryPie: { name: string; value: number }[];
    dailySpendingLine: { day: string; date: string; amount: number }[];
    savingsTrendArea: { month: string; savings: number; income: number; expenses: number }[];
  };

  habits: {
    totalHabits: number;
    completedChecks: number;
    missedChecks: number;
    consistencyPct: number;
    longestStreak: number;
    currentStreak: number;
    dailyTrend: { day: string; date: string; pct: number }[];
    perHabitBar: { name: string; pct: number; completed: number }[];
    dailyHeatmap: { date: string; value: number; max: number; label: string }[];
  };

  insights: {
    bestCategory: string;
    weakestCategory: string;
    mostProductiveDay: string;
    mostConsistentHabit: string;
    bullets: string[];
    improvements: string[];
  };
}

export function computeMonthlyAnalytics(
  state: AppState,
  monthPrefix: string,
  referenceDateIso: string
): MonthlyAnalyticsReport {
  const days = getMonthDays(monthPrefix);
  const lastMonthDay = days[days.length - 1];
  const firstMonthDay = days[0];

  // Cutoff for "missed / up-to-today" checks within the selected month
  const cutoffDate =
    referenceDateIso < firstMonthDay
      ? firstMonthDay
      : referenceDateIso > lastMonthDay
      ? lastMonthDay
      : referenceDateIso;

  const daysElapsed = days.filter((d) => d <= cutoffDate);

  // Build week buckets for the month (Week 1..5)
  const weekBuckets: { label: string; dates: string[] }[] = [];
  const weekMap = new Map<string, string[]>();
  days.forEach((d) => {
    const ws = getWeekStartISO(d);
    if (!weekMap.has(ws)) weekMap.set(ws, []);
    weekMap.get(ws)!.push(d);
  });
  let wkIdx = 1;
  weekMap.forEach((dates) => {
    weekBuckets.push({ label: `Wk ${wkIdx++}`, dates });
  });

  // ==========================================
  // 1. WORK ANALYTICS
  // ==========================================
  const monthWorkTasks = state.workTasks.filter((t) =>
    t.dueDate.startsWith(monthPrefix)
  );
  const workCompleted = monthWorkTasks.filter((t) => t.completed).length;
  const workPending = monthWorkTasks.filter((t) => !t.completed).length;
  const workOverdue = monthWorkTasks.filter(
    (t) => !t.completed && t.dueDate < cutoffDate
  ).length;
  const workPct = monthWorkTasks.length
    ? Math.round((workCompleted / monthWorkTasks.length) * 100)
    : 0;

  let runningWork = 0;
  const dailyCompleted = days.map((d) => {
    const cnt = monthWorkTasks.filter((t) => t.dueDate === d && t.completed).length;
    runningWork += cnt;
    return {
      day: String(parseISODate(d).getDate()),
      date: d,
      completed: cnt,
      cumulative: runningWork,
    };
  });

  const workWeekly = weekBuckets.map((wb) => {
    const tks = monthWorkTasks.filter((t) => wb.dates.includes(t.dueDate));
    return {
      week: wb.label,
      completed: tks.filter((t) => t.completed).length,
      pending: tks.filter((t) => !t.completed).length,
    };
  });

  // ==========================================
  // 2. FITNESS ANALYTICS (Actual records only)
  // ==========================================
  const monthCompletedWorkouts = state.workouts.filter(
    (w) =>
      w.date.startsWith(monthPrefix) &&
      w.completed &&
      w.status !== 'skipped'
  );
  let fitnessPlanned = 0;
  let fitnessMissed = 0;
  days.forEach((d) => {
    const split = getScheduledSplitForDate(d, state.fitnessSplits);
    const due = getScheduledExercisesForDate(d, state.routineExercises);
    const isTraining = (split && !split.isRestDay) || due.length > 0;
    if (!isTraining) return;
    fitnessPlanned++;
    if (d < cutoffDate) {
      const handled = state.workouts.some(
        (w) =>
          w.date === d &&
          (w.completed || w.status === 'skipped' || w.status === 'rescheduled')
      );
      if (!handled) fitnessMissed++;
    }
  });
  const totalDurationMin = monthCompletedWorkouts.reduce(
    (sum, w) => sum + w.durationMinutes,
    0
  );
  const fitnessPct = fitnessPlanned
    ? Math.min(100, Math.round((monthCompletedWorkouts.length / fitnessPlanned) * 100))
    : monthCompletedWorkouts.length > 0
    ? 100
    : 0;

  const weeklyFrequency = weekBuckets.map((wb) => {
    let planned = 0;
    wb.dates.forEach((d) => {
      const split = getScheduledSplitForDate(d, state.fitnessSplits);
      const due = getScheduledExercisesForDate(d, state.routineExercises);
      if ((split && !split.isRestDay) || due.length > 0) planned++;
    });
    const completed = monthCompletedWorkouts.filter((w) =>
      wb.dates.includes(w.date)
    ).length;
    return { week: wb.label, planned, completed };
  });

  const muscleMap: Record<string, number> = {};
  monthCompletedWorkouts.forEach((w) => {
    const key = w.muscleGroup || w.category;
    muscleMap[key] = (muscleMap[key] || 0) + 1;
  });
  const muscleDistribution = Object.entries(muscleMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const dailyDuration = days.map((d) => ({
    day: String(parseISODate(d).getDate()),
    date: d,
    minutes: monthCompletedWorkouts
      .filter((w) => w.date === d)
      .reduce((s, w) => s + w.durationMinutes, 0),
  }));

  // ==========================================
  // 3. DIET ANALYTICS (Actual intake only!)
  // ==========================================
  const monthIntake = state.actualFoodIntake.filter((e) =>
    e.date.startsWith(monthPrefix)
  );
  const daysWithLogs = new Set(monthIntake.map((e) => e.date)).size;
  const loggingConsistencyPct = daysElapsed.length
    ? Math.round((daysWithLogs / daysElapsed.length) * 100)
    : 0;

  const slots: DietMealSlot[] = ['breakfast', 'lunch', 'dinner', 'snacks'];
  const slotLabels: Record<DietMealSlot, string> = {
    breakfast: 'Breakfast',
    lunch: 'Lunch',
    dinner: 'Dinner',
    snacks: 'Snacks',
  };

  let plannedSlotsTotal = 0;
  let actualMatchedSlots = 0;
  const plannedBySlot: Record<DietMealSlot, number> = {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
    snacks: 0,
  };
  const actualBySlot: Record<DietMealSlot, number> = {
    breakfast: 0,
    lunch: 0,
    dinner: 0,
    snacks: 0,
  };

  days.forEach((d) => {
    const plan = state.dietPlans[d];
    const dayIntake = monthIntake.filter((e) => e.date === d);
    slots.forEach((sl) => {
      const hasPlan = (plan?.[sl]?.length || 0) > 0;
      const hasActual = dayIntake.some((e) => e.mealType === sl);
      if (hasPlan) {
        plannedSlotsTotal++;
        plannedBySlot[sl]++;
        if (hasActual) actualMatchedSlots++;
      }
      if (hasActual) {
        actualBySlot[sl]++;
      }
    });
  });

  const dietAdherencePct = plannedSlotsTotal
    ? Math.round((actualMatchedSlots / plannedSlotsTotal) * 100)
    : daysWithLogs > 0
    ? loggingConsistencyPct
    : 0;

  const foodFreq: Record<string, number> = {};
  monthIntake.forEach((e) => {
    const k = e.foodName.trim();
    if (k) foodFreq[k] = (foodFreq[k] || 0) + 1;
  });
  const topFoods = Object.entries(foodFreq)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  const plannedVsActualBar = slots.map((sl) => ({
    slot: slotLabels[sl],
    planned: plannedBySlot[sl],
    actual: actualBySlot[sl],
  }));

  const mealDistributionPie = slots
    .map((sl) => ({
      name: slotLabels[sl],
      value: monthIntake.filter((e) => e.mealType === sl).length,
    }))
    .filter((x) => x.value > 0);

  const dietWeekly = weekBuckets.map((wb) => {
    let p = 0;
    let matched = 0;
    let logged = 0;
    wb.dates.forEach((d) => {
      const plan = state.dietPlans[d];
      const dayIntake = monthIntake.filter((e) => e.date === d);
      logged += dayIntake.length;
      slots.forEach((sl) => {
        if ((plan?.[sl]?.length || 0) > 0) {
          p++;
          if (dayIntake.some((e) => e.mealType === sl)) matched++;
        }
      });
    });
    return {
      week: wb.label,
      adherencePct: p ? Math.round((matched / p) * 100) : 0,
      loggedEntries: logged,
    };
  });

  const dietHeatmap = days.map((d) => {
    const cnt = monthIntake.filter((e) => e.date === d).length;
    return {
      date: d,
      value: cnt,
      max: 6,
      label: `${formatMonthDay(d)}: ${cnt} food log${cnt === 1 ? '' : 's'}`,
    };
  });

  // ==========================================
  // 4. SELF-CARE ANALYTICS
  // ==========================================
  let scScheduled = 0;
  let scCompleted = 0;
  const weekdayAcc: Record<number, { done: number; total: number }> = {
    0: { done: 0, total: 0 },
    1: { done: 0, total: 0 },
    2: { done: 0, total: 0 },
    3: { done: 0, total: 0 },
    4: { done: 0, total: 0 },
    5: { done: 0, total: 0 },
    6: { done: 0, total: 0 },
  };
  const catDoneMap: Record<string, number> = {};
  const catSchedMap: Record<string, number> = {};

  daysElapsed.forEach((d) => {
    const wd = parseISODate(d).getDay();
    const stepsForWd = state.selfCareSteps.filter((st) =>
      st.assignedWeekdays.includes(wd)
    );
    stepsForWd.forEach((st) => {
      scScheduled++;
      weekdayAcc[wd].total++;
      catSchedMap[st.categoryId] = (catSchedMap[st.categoryId] || 0) + 1;
      if (st.completedDates[d]) {
        scCompleted++;
        weekdayAcc[wd].done++;
        catDoneMap[st.categoryId] = (catDoneMap[st.categoryId] || 0) + 1;
      }
    });
  });

  const scPct = scScheduled ? Math.round((scCompleted / scScheduled) * 100) : 0;

  const getCatConsistency = (matcher: (name: string) => boolean) => {
    const matchingIds = state.selfCareCategories
      .filter((c) => matcher(c.name.toLowerCase()))
      .map((c) => c.id);
    const sched = matchingIds.reduce((s, id) => s + (catSchedMap[id] || 0), 0);
    const done = matchingIds.reduce((s, id) => s + (catDoneMap[id] || 0), 0);
    return sched ? Math.round((done / sched) * 100) : 0;
  };

  let bestWd = -1;
  let bestWdPct = -1;
  Object.entries(weekdayAcc).forEach(([wdStr, { done, total }]) => {
    if (total === 0) return;
    const p = done / total;
    if (p > bestWdPct) {
      bestWdPct = p;
      bestWd = Number(wdStr);
    }
  });
  const mostConsistentWeekday =
    bestWd >= 0
      ? [
          'Sunday',
          'Monday',
          'Tuesday',
          'Wednesday',
          'Thursday',
          'Friday',
          'Saturday',
        ][bestWd]
      : 'N/A';

  const scDailyLine = days.map((d) => {
    const wd = parseISODate(d).getDay();
    const stepsForWd = state.selfCareSteps.filter((st) =>
      st.assignedWeekdays.includes(wd)
    );
    const done = stepsForWd.filter((st) => Boolean(st.completedDates[d])).length;
    const pct = stepsForWd.length ? Math.round((done / stepsForWd.length) * 100) : 0;
    return { day: String(parseISODate(d).getDate()), date: d, pct };
  });

  const scDonut = state.selfCareCategories
    .map((c) => ({ name: c.name, value: catDoneMap[c.id] || 0 }))
    .filter((x) => x.value > 0);

  const scWeeklyBar = weekBuckets.map((wb) => {
    let s = 0;
    let c = 0;
    wb.dates
      .filter((d) => d <= cutoffDate)
      .forEach((d) => {
        const wd = parseISODate(d).getDay();
        const stepsForWd = state.selfCareSteps.filter((st) =>
          st.assignedWeekdays.includes(wd)
        );
        s += stepsForWd.length;
        c += stepsForWd.filter((st) => Boolean(st.completedDates[d])).length;
      });
    return { week: wb.label, pct: s ? Math.round((c / s) * 100) : 0 };
  });

  const scHeatmap = days.map((d) => {
    const wd = parseISODate(d).getDay();
    const stepsForWd = state.selfCareSteps.filter((st) =>
      st.assignedWeekdays.includes(wd)
    );
    const done = stepsForWd.filter((st) => Boolean(st.completedDates[d])).length;
    return {
      date: d,
      value: done,
      max: Math.max(1, stepsForWd.length),
      label: `${formatMonthDay(d)}: ${done}/${stepsForWd.length} steps`,
    };
  });

  // ==========================================
  // 5. FINANCIAL ANALYTICS (Deduplicated)
  // ==========================================
  const monthIncomes = state.incomes.filter((i) => i.date.startsWith(monthPrefix));
  const monthExpenses = state.expenses.filter((e) => e.date.startsWith(monthPrefix));

  const totalIncome = monthIncomes.reduce((s, i) => s + i.amount, 0);
  const totalExpenses = monthExpenses.reduce((s, e) => s + e.amount, 0);
  const remainingBalance = totalIncome - totalExpenses;
  const netSavings = remainingBalance;
  const savingsRatePct =
    totalIncome > 0 ? Math.round((netSavings / totalIncome) * 100) : 0;

  const groceryExpenses = monthExpenses
    .filter((e) => e.category === 'Groceries')
    .reduce((s, e) => s + e.amount, 0);
  const grocerySharePct =
    totalExpenses > 0 ? Math.round((groceryExpenses / totalExpenses) * 100) : 0;

  const expCatMap: Record<string, number> = {};
  monthExpenses.forEach((e) => {
    expCatMap[e.category] = (expCatMap[e.category] || 0) + e.amount;
  });
  const categoryPie = Object.entries(expCatMap)
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const dailySpendingLine = days.map((d) => ({
    day: String(parseISODate(d).getDate()),
    date: d,
    amount: monthExpenses
      .filter((e) => e.date === d)
      .reduce((s, e) => s + e.amount, 0),
  }));

  const savingsTrendArea = Array.from({ length: 6 }, (_, idx) => {
    const offset = idx - 5;
    const mIso = addMonths(`${monthPrefix}-01`, offset).slice(0, 7);
    const inc = state.incomes
      .filter((i) => i.date.startsWith(mIso))
      .reduce((s, i) => s + i.amount, 0);
    const exp = state.expenses
      .filter((e) => e.date.startsWith(mIso))
      .reduce((s, e) => s + e.amount, 0);
    return {
      month: parseISODate(`${mIso}-01`).toLocaleDateString('en-US', {
        month: 'short',
      }),
      income: inc,
      expenses: exp,
      savings: inc - exp,
    };
  });

  // ==========================================
  // 6. PERSONAL HABITS ANALYTICS
  // ==========================================
  const totalHabits = state.habits.length;
  const habitSched = totalHabits * daysElapsed.length;
  let habitCompleted = 0;
  daysElapsed.forEach((d) => {
    state.habits.forEach((h) => {
      if (h.completedDates[d]) habitCompleted++;
    });
  });
  const habitMissed = Math.max(0, habitSched - habitCompleted);
  const habitConsistencyPct = habitSched
    ? Math.round((habitCompleted / habitSched) * 100)
    : 0;

  // Streaks (days where >= 50% of habits were completed)
  let longestStreak = 0;
  let curRun = 0;
  daysElapsed.forEach((d) => {
    const done = state.habits.filter((h) => Boolean(h.completedDates[d])).length;
    const success = totalHabits > 0 && done >= Math.ceil(totalHabits / 2);
    if (success) {
      curRun++;
      if (curRun > longestStreak) longestStreak = curRun;
    } else {
      curRun = 0;
    }
  });
  let currentStreak = 0;
  for (let i = daysElapsed.length - 1; i >= 0; i--) {
    const d = daysElapsed[i];
    const done = state.habits.filter((h) => Boolean(h.completedDates[d])).length;
    if (totalHabits > 0 && done >= Math.ceil(totalHabits / 2)) {
      currentStreak++;
    } else {
      break;
    }
  }

  const habitDailyTrend = days.map((d) => {
    const done = state.habits.filter((h) => Boolean(h.completedDates[d])).length;
    return {
      day: String(parseISODate(d).getDate()),
      date: d,
      pct: totalHabits ? Math.round((done / totalHabits) * 100) : 0,
    };
  });

  const perHabitBar = state.habits.map((h) => {
    const done = daysElapsed.filter((d) => Boolean(h.completedDates[d])).length;
    return {
      name: h.name.length > 18 ? `${h.name.slice(0, 17)}…` : h.name,
      pct: daysElapsed.length ? Math.round((done / daysElapsed.length) * 100) : 0,
      completed: done,
    };
  });

  const habitHeatmap = days.map((d) => {
    const done = state.habits.filter((h) => Boolean(h.completedDates[d])).length;
    return {
      date: d,
      value: done,
      max: Math.max(1, totalHabits),
      label: `${formatMonthDay(d)}: ${done}/${totalHabits} habits`,
    };
  });

  // ==========================================
  // 7. OVERALL PERFORMANCE SCORE (Weighted, missing-data safe)
  // ==========================================
  const w = state.analysisWeights;
  const rawCategories: Omit<CategoryScoreDetail, 'effectiveWeight'>[] = [
    {
      key: 'work',
      label: 'Work productivity',
      hasData: monthWorkTasks.length > 0,
      score: monthWorkTasks.length > 0 ? workPct : null,
      weight: w.work,
      summary: `${workCompleted}/${monthWorkTasks.length} tasks`,
    },
    {
      key: 'fitness',
      label: 'Fitness consistency',
      hasData: fitnessPlanned > 0 || monthCompletedWorkouts.length > 0,
      score:
        fitnessPlanned > 0 || monthCompletedWorkouts.length > 0 ? fitnessPct : null,
      weight: w.fitness,
      summary: `${monthCompletedWorkouts.length}/${fitnessPlanned} sessions`,
    },
    {
      key: 'selfCare',
      label: 'Self-care consistency',
      hasData: scScheduled > 0,
      score: scScheduled > 0 ? scPct : null,
      weight: w.selfCare,
      summary: `${scCompleted}/${scScheduled} steps`,
    },
    {
      key: 'diet',
      label: 'Diet adherence',
      hasData: plannedSlotsTotal > 0 || daysWithLogs > 0,
      score: plannedSlotsTotal > 0 || daysWithLogs > 0 ? dietAdherencePct : null,
      weight: w.diet,
      summary:
        plannedSlotsTotal > 0
          ? `${actualMatchedSlots}/${plannedSlotsTotal} meal slots`
          : `${daysWithLogs} logged days`,
    },
    {
      key: 'habits',
      label: 'Personal habits',
      hasData: habitSched > 0 && habitCompleted > 0,
      score: habitSched > 0 && habitCompleted > 0 ? habitConsistencyPct : null,
      weight: w.habits,
      summary: `${habitCompleted}/${habitSched} check-ins`,
    },
  ];

  const activeWeightTotal = rawCategories.reduce(
    (s, c) => (c.hasData ? s + c.weight : s),
    0
  );

  const categories: CategoryScoreDetail[] = rawCategories.map((c) => ({
    ...c,
    effectiveWeight:
      c.hasData && activeWeightTotal > 0
        ? Math.round((c.weight / activeWeightTotal) * 100)
        : 0,
  }));

  const overallScore =
    activeWeightTotal > 0
      ? Math.round(
          categories.reduce(
            (sum, c) =>
              c.hasData && c.score !== null
                ? sum + (c.score * c.weight) / activeWeightTotal
                : sum,
            0
          )
        )
      : 0;

  // ==========================================
  // 8. MONTHLY PERFORMANCE INSIGHTS
  // ==========================================
  const scoredCats = categories.filter(
    (c): c is CategoryScoreDetail & { score: number } =>
      c.hasData && c.score !== null
  );
  const sortedCats = [...scoredCats].sort((a, b) => b.score - a.score);
  const bestCategory = sortedCats[0]
    ? `${sortedCats[0].label} (${sortedCats[0].score}%)`
    : 'No active records yet';
  const weakestCategory =
    sortedCats.length > 1
      ? `${sortedCats[sortedCats.length - 1].label} (${sortedCats[sortedCats.length - 1].score}%)`
      : sortedCats[0]
      ? `${sortedCats[0].label} (${sortedCats[0].score}%)`
      : 'No active records yet';

  const bestWorkDay = [...dailyCompleted].sort((a, b) => b.completed - a.completed)[0];
  const mostProductiveDay =
    bestWorkDay && bestWorkDay.completed > 0
      ? `${formatWeekdayLong(bestWorkDay.date)}, ${formatMonthDay(bestWorkDay.date)} (${bestWorkDay.completed} tasks)`
      : 'No completed tasks yet';

  const topHabit = [...perHabitBar].sort((a, b) => b.pct - a.pct)[0];
  const mostConsistentHabit =
    topHabit && topHabit.completed > 0
      ? `${topHabit.name} (${topHabit.pct}%)`
      : 'No habit logs yet';

  const bullets: string[] = [];
  if (monthWorkTasks.length > 0) {
    bullets.push(
      `You completed ${workPct}% (${workCompleted} of ${monthWorkTasks.length}) of your work tasks this month.`
    );
  }
  if (fitnessPlanned > 0 || monthCompletedWorkouts.length > 0) {
    bullets.push(
      `You completed ${monthCompletedWorkouts.length} out of ${fitnessPlanned} scheduled workouts (${formatMinutesShort(totalDurationMin)} total training time).`
    );
  }
  if (scScheduled > 0) {
    bullets.push(
      `Your ${mostConsistentWeekday} self-care routine led the month, with ${scPct}% overall routine completion.`
    );
  }
  if (totalExpenses > 0) {
    bullets.push(
      `Your grocery spending accounted for ${grocerySharePct}% of your monthly expenses (${state.currencySymbol}${groceryExpenses.toLocaleString('en-IN')}).`
    );
  }
  if (daysWithLogs > 0) {
    bullets.push(
      `You logged actual food intake on ${daysWithLogs} day${daysWithLogs === 1 ? '' : 's'} with ${dietAdherencePct}% planned-meal adherence.`
    );
  }

  const improvements: string[] = [];
  if (workOverdue > 0) {
    improvements.push(
      `Clear or reschedule ${workOverdue} overdue work task${workOverdue === 1 ? '' : 's'} to lift Work productivity.`
    );
  }
  if (fitnessMissed > 0) {
    improvements.push(
      `${fitnessMissed} scheduled workout day${fitnessMissed === 1 ? '' : 's'} went unlogged — use Reschedule or Skip to keep your split accurate.`
    );
  }
  if (daysElapsed.length > daysWithLogs) {
    improvements.push(
      `Log food intake consistently in "Actually Ate Today" (${daysWithLogs}/${daysElapsed.length} days logged so far).`
    );
  }
  if (totalIncome > 0 && savingsRatePct < 20) {
    improvements.push(
      `Savings rate is ${savingsRatePct}% — review top expense categories to widen net monthly savings.`
    );
  }

  return {
    monthPrefix,
    monthLabel: formatMonthYear(monthPrefix),
    cutoffDate,
    overallScore,
    activeWeightTotal,
    categories,
    work: {
      totalTasks: monthWorkTasks.length,
      completedTasks: workCompleted,
      pendingTasks: workPending,
      overdueTasks: workOverdue,
      completionPct: workPct,
      dailyCompleted,
      donut: [
        { name: 'Completed', value: workCompleted },
        { name: 'Pending', value: workPending },
      ],
      weeklyComparison: workWeekly,
    },
    fitness: {
      totalCompleted: monthCompletedWorkouts.length,
      plannedSessions: fitnessPlanned,
      missedCount: fitnessMissed,
      totalDurationMin,
      completionPct: fitnessPct,
      weeklyFrequency,
      muscleDistribution,
      dailyDuration,
    },
    diet: {
      daysWithLogs,
      totalDaysConsidered: daysElapsed.length,
      plannedSlots: plannedSlotsTotal,
      actualMatchedSlots,
      totalActualEntries: monthIntake.length,
      adherencePct: dietAdherencePct,
      loggingConsistencyPct,
      topFoods,
      plannedVsActualBar,
      mealDistributionPie,
      weeklyConsistency: dietWeekly,
      dailyHeatmap: dietHeatmap,
    },
    selfCare: {
      totalScheduled: scScheduled,
      totalCompleted: scCompleted,
      completionPct: scPct,
      morningPct: getCatConsistency((n) => n.includes('morning')),
      nightPct: getCatConsistency((n) => n.includes('night')),
      hairPct: getCatConsistency((n) => n.includes('hair')),
      mostConsistentWeekday,
      dailyLine: scDailyLine,
      categoryDonut: scDonut,
      weeklyBar: scWeeklyBar,
      dailyHeatmap: scHeatmap,
    },
    money: {
      totalIncome,
      totalExpenses,
      remainingBalance,
      netSavings,
      savingsRatePct,
      groceryExpenses,
      grocerySharePct,
      incomeVsExpenseBar: [
        { name: formatMonthYear(monthPrefix).split(' ')[0], income: totalIncome, expenses: totalExpenses },
      ],
      categoryPie,
      dailySpendingLine,
      savingsTrendArea,
    },
    habits: {
      totalHabits,
      completedChecks: habitCompleted,
      missedChecks: habitMissed,
      consistencyPct: habitConsistencyPct,
      longestStreak,
      currentStreak,
      dailyTrend: habitDailyTrend,
      perHabitBar,
      dailyHeatmap: habitHeatmap,
    },
    insights: {
      bestCategory,
      weakestCategory,
      mostProductiveDay,
      mostConsistentHabit,
      bullets,
      improvements,
    },
  };
}

function formatMinutesShort(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
