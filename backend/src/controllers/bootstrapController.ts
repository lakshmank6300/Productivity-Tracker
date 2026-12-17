import type { Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import { CalendarEvent } from '../models/CalendarEvent.js';
import { DietPlan, FoodIntake } from '../models/Diet.js';
import { Bill, Expense, Income } from '../models/Finance.js';
import {
  FitnessRoutine,
  WorkoutRecord,
  WorkoutSchedule,
} from '../models/Fitness.js';
import { GroceryItem, GroceryList } from '../models/Grocery.js';
import {
  Habit,
  HabitCompletion,
  PersonalRule,
  Reminder,
} from '../models/LifeTracking.js';
import { Notebook } from '../models/Notebook.js';
import { ScheduleItem } from '../models/ScheduleItem.js';
import {
  SelfCareCategory,
  SelfCareCompletion,
  SelfCareProduct,
  SelfCareRoutine,
} from '../models/SelfCare.js';
import { DailyTracker, DayMeta } from '../models/TrackerAndDayMeta.js';
import { User } from '../models/User.js';
import { serializeUser } from '../services/authService.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { serializeDoc } from '../utils/serializers.js';

export const getBootstrapData = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = req.user!.userId;
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    const [
      workTasks,
      scheduleItems,
      trackers,
      dayMetaDocs,
      reminders,
      habits,
      habitCompletions,
      calendarEvents,
      groceryLists,
      groceryItems,
      dietPlanDocs,
      actualFoodIntake,
      selfCareCategories,
      selfCareRoutines,
      selfCareCompletions,
      selfCareProducts,
      fitnessSplits,
      routineExercises,
      workouts,
      notebookPages,
      expenses,
      bills,
      incomes,
      rules,
    ] = await Promise.all([
      WorkTask.find({ userId }).sort({ createdAt: -1 }),
      ScheduleItem.find({ userId }).sort({ date: 1, time: 1 }),
      DailyTracker.find({ userId }).sort({ createdAt: 1 }),
      DayMeta.find({ userId }),
      Reminder.find({ userId }).sort({ createdAt: -1 }),
      Habit.find({ userId }).sort({ createdAt: 1 }),
      HabitCompletion.find({ userId, completed: true }),
      CalendarEvent.find({ userId }).sort({ date: 1, time: 1 }),
      GroceryList.find({ userId }).sort({ createdAt: -1 }),
      GroceryItem.find({ userId }).sort({ createdAt: 1 }),
      DietPlan.find({ userId }),
      FoodIntake.find({ userId }).sort({ date: -1, timeConsumed: 1 }),
      SelfCareCategory.find({ userId }).sort({ createdAt: 1 }),
      SelfCareRoutine.find({ userId }).sort({ createdAt: 1 }),
      SelfCareCompletion.find({ userId, completed: true }),
      SelfCareProduct.find({ userId }).sort({ createdAt: -1 }),
      FitnessRoutine.find({ userId }).sort({ weekday: 1 }),
      WorkoutSchedule.find({ userId }).sort({ order: 1 }),
      WorkoutRecord.find({ userId }).sort({ date: -1, time: -1 }),
      Notebook.find({ userId }).sort({ updatedAt: -1 }),
      Expense.find({ userId }).sort({ date: -1, createdAt: -1 }),
      Bill.find({ userId }).sort({ dueDate: 1 }),
      Income.find({ userId }).sort({ date: -1 }),
      PersonalRule.find({ userId }).sort({ createdAt: -1 }),
    ]);

    const dayMeta: Record<string, unknown> = {};
    dayMetaDocs.forEach((m) => {
      dayMeta[m.date] = {
        title: m.title,
        waterGlasses: m.waterGlasses,
        waterGoal: m.waterGoal,
        mood: m.mood,
        steps: m.steps,
        selfCareDayTitle: m.selfCareDayTitle,
      };
    });

    const habitCompMap = new Map<string, Record<string, boolean>>();
    habitCompletions.forEach((c) => {
      const hid = c.habitId.toString();
      if (!habitCompMap.has(hid)) habitCompMap.set(hid, {});
      habitCompMap.get(hid)![c.date] = true;
    });

    const itemsByList = new Map<string, ReturnType<typeof serializeDoc>[]>();
    groceryItems.forEach((it) => {
      const lid = it.listId.toString();
      if (!itemsByList.has(lid)) itemsByList.set(lid, []);
      itemsByList.get(lid)!.push({
        ...serializeDoc(it),
        listId: lid,
      });
    });

    const dietPlans: Record<string, unknown> = {};
    dietPlanDocs.forEach((p) => {
      dietPlans[p.date] = {
        breakfast: p.breakfast,
        lunch: p.lunch,
        dinner: p.dinner,
        snacks: p.snacks,
      };
    });

    const scCompMap = new Map<string, Record<string, boolean>>();
    selfCareCompletions.forEach((c) => {
      const rid = c.routineId.toString();
      if (!scCompMap.has(rid)) scCompMap.set(rid, {});
      scCompMap.get(rid)![c.date] = true;
    });

    const todayIso = new Date().toISOString().slice(0, 10);

    sendSuccess(res, 'Bootstrap state retrieved', {
      user: serializeUser(user),
      state: {
        selectedDate: user.selectedDate || todayIso,
        theme: user.theme,
        language: user.language,
        currencySymbol: user.currencySymbol,
        weeklyWorkoutGoal: user.weeklyWorkoutGoal,
        analysisWeights: user.analysisWeights,
        workTasks: workTasks.map((t) => serializeDoc(t)),
        scheduleItems: scheduleItems.map((s) => serializeDoc(s)),
        trackers: trackers.map((tr) => serializeDoc(tr)),
        dayMeta,
        reminders: reminders.map((r) => serializeDoc(r)),
        habits: habits.map((h) => ({
          ...serializeDoc(h),
          completedDates: habitCompMap.get(h._id.toString()) ?? {},
        })),
        calendarEvents: calendarEvents.map((e) => serializeDoc(e)),
        groceryLists: groceryLists.map((l) => ({
          ...serializeDoc(l),
          items: itemsByList.get(l._id.toString()) ?? [],
        })),
        selectedGroceryListId: groceryLists[0]?._id.toString() ?? '',
        dietPlans,
        actualFoodIntake: actualFoodIntake.map((f) => serializeDoc(f)),
        selfCareCategories: selfCareCategories.map((c) => serializeDoc(c)),
        selfCareSteps: selfCareRoutines.map((r) => ({
          ...serializeDoc(r),
          categoryId: r.categoryId.toString(),
          completedDates: scCompMap.get(r._id.toString()) ?? {},
        })),
        selfCareProducts: selfCareProducts.map((p) => serializeDoc(p)),
        fitnessSplits: fitnessSplits.map((f) => serializeDoc(f)),
        routineExercises: routineExercises.map((e) => serializeDoc(e)),
        workouts: workouts.map((w) => serializeDoc(w)),
        notebookPages: notebookPages.map((n) => ({
          ...serializeDoc(n),
          createdAt: n.createdDate,
          updatedAt: n.updatedDate,
        })),
        selectedNotebookPageId: notebookPages[0]?._id.toString() ?? '',
        expenses: expenses.map((e) => serializeDoc(e)),
        bills: bills.map((b) => serializeDoc(b)),
        incomes: incomes.map((i) => serializeDoc(i)),
        rules: rules.map((r) => serializeDoc(r)),
      },
    });
  }
);
import { WorkTask } from '../models/WorkTask.js';
