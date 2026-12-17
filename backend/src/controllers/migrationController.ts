import type { Response } from 'express';
import { Types } from 'mongoose';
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
import { WorkTask } from '../models/WorkTask.js';
import { AppError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';

interface LegacyStatePayload {
  theme?: 'light' | 'dark' | 'system';
  language?: 'EN' | 'ES' | 'FR';
  currencySymbol?: '₹' | '$';
  weeklyWorkoutGoal?: number;
  selectedDate?: string;
  analysisWeights?: {
    work: number;
    fitness: number;
    selfCare: number;
    diet: number;
    habits: number;
  };
  workTasks?: Array<{
    id: string;
    title: string;
    description?: string;
    completed: boolean;
    priority: 'high' | 'medium' | 'low';
    category: string;
    dueDate: string;
    durationMinutes?: number;
    isCarriedOver?: boolean;
  }>;
  scheduleItems?: Array<{
    id: string;
    date: string;
    time: string;
    title: string;
    description?: string;
    completed: boolean;
  }>;
  trackers?: Array<{
    id: string;
    name: string;
    completedDates: Record<string, boolean>;
  }>;
  dayMeta?: Record<
    string,
    {
      title?: string;
      waterGlasses: number;
      waterGoal: number;
      mood?: 'low' | 'okay' | 'good' | 'happy' | 'great';
      steps?: number;
      selfCareDayTitle?: string;
    }
  >;
  reminders?: Array<{
    id: string;
    title: string;
    date?: string;
    completed: boolean;
  }>;
  habits?: Array<{
    id: string;
    name: string;
    frequency: string;
    completedDates: Record<string, boolean>;
  }>;
  calendarEvents?: Array<{
    id: string;
    title: string;
    date: string;
    time?: string;
    description?: string;
    color: 'blue' | 'purple' | 'green' | 'orange' | 'pink';
    highlight?: boolean;
  }>;
  groceryLists?: Array<{
    id: string;
    title: string;
    date: string;
    items: Array<{
      id: string;
      name: string;
      quantity: string;
      unit?: string;
      price?: number;
      completed: boolean;
      purchaseDate?: string;
      purchaseId?: string;
    }>;
  }>;
  dietPlans?: Record<
    string,
    {
      breakfast: unknown[];
      lunch: unknown[];
      dinner: unknown[];
      snacks: unknown[];
    }
  >;
  actualFoodIntake?: Array<{
    id: string;
    date: string;
    mealType: 'breakfast' | 'lunch' | 'dinner' | 'snacks';
    foodName: string;
    quantity?: string;
    timeConsumed: string;
    notes?: string;
    calories?: number;
    proteinG?: number;
    carbsG?: number;
    fatsG?: number;
  }>;
  selfCareCategories?: Array<{
    id: string;
    name: string;
    accent: 'orange' | 'purple' | 'pink' | 'blue' | 'green';
    isDefault?: boolean;
  }>;
  selfCareSteps?: Array<{
    id: string;
    categoryId: string;
    name: string;
    description?: string;
    productTag?: string;
    assignedWeekdays: number[];
    completedDates: Record<string, boolean>;
  }>;
  selfCareProducts?: Array<{
    id: string;
    name: string;
    brand?: string;
    category: string;
    notes?: string;
    usageCount: number;
    lastUsedDate?: string;
    reminder?: string;
  }>;
  fitnessSplits?: Array<{
    weekday: number;
    muscleGroup: string;
    category: 'Strength' | 'Cardio' | 'Yoga' | 'HIIT' | 'Sports';
    isRestDay: boolean;
  }>;
  routineExercises?: Array<{
    id: string;
    name: string;
    muscleGroup: string;
    sets: number;
    reps: string;
    weight?: string;
    restSeconds?: number;
    notes?: string;
    order: number;
    recurrenceType: 'daily' | 'weekly' | 'custom-days';
    weekdays: number[];
    intervalWeeks: number;
    intervalDays?: number;
    anchorDate: string;
  }>;
  workouts?: Array<{
    id: string;
    date: string;
    activity: string;
    muscleGroup?: string;
    category: 'Strength' | 'Cardio' | 'Yoga' | 'HIIT' | 'Sports';
    time: string;
    durationMinutes: number;
    notes?: string;
    completed: boolean;
    status?: 'completed' | 'skipped' | 'missed' | 'rescheduled';
    rescheduledFrom?: string;
    exercisesSnapshot?: Array<{
      exerciseId: string;
      name: string;
      muscleGroup: string;
      sets: number;
      reps: string;
      weight?: string;
      completed: boolean;
    }>;
  }>;
  notebookPages?: Array<{
    id: string;
    title: string;
    createdAt: string;
    updatedAt: string;
    contentHtml: string;
  }>;
  expenses?: Array<{
    id: string;
    amount: number;
    description?: string;
    date: string;
    category: string;
    source?: 'manual' | 'grocery';
    purchaseId?: string;
    groceryListId?: string;
    groceryItemId?: string;
  }>;
  bills?: Array<{
    id: string;
    name: string;
    amount: number;
    dueDate: string;
    paid: boolean;
  }>;
  incomes?: Array<{
    id: string;
    source: string;
    amount: number;
    date: string;
  }>;
  rules?: Array<{
    id: string;
    title: string;
    description?: string;
    category: string;
    active: boolean;
  }>;
}

export const importLocalData = asyncHandler(
  async (req: AuthenticatedRequest, res: Response) => {
    const userId = new Types.ObjectId(req.user!.userId);
    const user = await User.findById(userId);
    if (!user) throw new AppError('User not found', 404);

    if (user.migratedAt) {
      sendSuccess(res, 'Legacy data already migrated for this account', {
        alreadyMigrated: true,
        migratedAt: user.migratedAt,
      });
      return;
    }

    const payload = req.body as LegacyStatePayload;
    if (!payload || typeof payload !== 'object') {
      throw new AppError('Invalid migration payload', 400);
    }

    let importedCount = 0;

    // 1. Work tasks (prevent duplicates via clientId)
    for (const t of payload.workTasks ?? []) {
      const exists = await WorkTask.findOne({ userId, clientId: t.id });
      if (!exists) {
        await WorkTask.create({
          userId,
          clientId: t.id,
          title: t.title,
          description: t.description,
          completed: t.completed,
          priority: t.priority,
          category: t.category,
          dueDate: t.dueDate,
          durationMinutes: t.durationMinutes,
          isCarriedOver: Boolean(t.isCarriedOver),
        });
        importedCount++;
      }
    }

    // 2. Schedule items
    for (const s of payload.scheduleItems ?? []) {
      const exists = await ScheduleItem.findOne({ userId, clientId: s.id });
      if (!exists) {
        await ScheduleItem.create({
          userId,
          clientId: s.id,
          date: s.date,
          time: s.time,
          title: s.title,
          description: s.description,
          completed: s.completed,
        });
        importedCount++;
      }
    }

    // 3. Trackers & DayMeta
    for (const tr of payload.trackers ?? []) {
      const exists = await DailyTracker.findOne({ userId, clientId: tr.id });
      if (!exists) {
        await DailyTracker.create({
          userId,
          clientId: tr.id,
          name: tr.name,
          completedDates: tr.completedDates || {},
        });
        importedCount++;
      }
    }
    for (const [date, meta] of Object.entries(payload.dayMeta ?? {})) {
      await DayMeta.findOneAndUpdate(
        { userId, date },
        { $setOnInsert: { userId, date, ...meta } },
        { upsert: true }
      );
    }

    // 4. Reminders & Habits
    for (const r of payload.reminders ?? []) {
      const exists = await Reminder.findOne({ userId, clientId: r.id });
      if (!exists) {
        await Reminder.create({
          userId,
          clientId: r.id,
          title: r.title,
          date: r.date,
          completed: r.completed,
        });
        importedCount++;
      }
    }

    for (const h of payload.habits ?? []) {
      let habitDoc = await Habit.findOne({ userId, clientId: h.id });
      if (!habitDoc) {
        habitDoc = await Habit.create({
          userId,
          clientId: h.id,
          name: h.name,
          frequency: h.frequency,
        });
        importedCount++;
      }
      for (const [date, done] of Object.entries(h.completedDates || {})) {
        if (!done) continue;
        await HabitCompletion.findOneAndUpdate(
          { userId, habitId: habitDoc._id, date },
          { $setOnInsert: { userId, habitId: habitDoc._id, date, completed: true } },
          { upsert: true }
        );
      }
    }

    // 5. Calendar events
    for (const ev of payload.calendarEvents ?? []) {
      const exists = await CalendarEvent.findOne({ userId, clientId: ev.id });
      if (!exists) {
        await CalendarEvent.create({
          userId,
          clientId: ev.id,
          title: ev.title,
          date: ev.date,
          time: ev.time,
          description: ev.description,
          color: ev.color,
          highlight: ev.highlight,
        });
        importedCount++;
      }
    }

    // 6. Groceries (Lists + Items) & Expenses (linked by purchaseId)
    const listIdMap = new Map<string, string>();
    const itemIdMap = new Map<string, string>();

    for (const list of payload.groceryLists ?? []) {
      let listDoc = await GroceryList.findOne({ userId, clientId: list.id });
      if (!listDoc) {
        listDoc = await GroceryList.create({
          userId,
          clientId: list.id,
          title: list.title,
          date: list.date,
        });
        importedCount++;
      }
      listIdMap.set(list.id, listDoc._id.toString());

      for (const it of list.items ?? []) {
        let itemDoc = await GroceryItem.findOne({ userId, clientId: it.id });
        if (!itemDoc) {
          itemDoc = await GroceryItem.create({
            userId,
            listId: listDoc._id,
            clientId: it.id,
            name: it.name,
            quantity: it.quantity,
            unit: it.unit || '',
            price: it.price,
            completed: it.completed,
            purchaseDate: it.purchaseDate,
            purchaseId: it.purchaseId,
          });
          importedCount++;
        }
        itemIdMap.set(it.id, itemDoc._id.toString());
      }
    }

    for (const ex of payload.expenses ?? []) {
      if (ex.purchaseId) {
        const dup = await Expense.findOne({ userId, purchaseId: ex.purchaseId });
        if (dup) continue;
      } else {
        const dup = await Expense.findOne({ userId, clientId: ex.id });
        if (dup) continue;
      }
      await Expense.create({
        userId,
        clientId: ex.id,
        amount: ex.amount,
        description: ex.description,
        date: ex.date,
        category: ex.category,
        source: ex.source || 'manual',
        purchaseId: ex.purchaseId,
        groceryListId: ex.groceryListId
          ? listIdMap.get(ex.groceryListId) || ex.groceryListId
          : undefined,
        groceryItemId: ex.groceryItemId
          ? itemIdMap.get(ex.groceryItemId) || ex.groceryItemId
          : undefined,
      });
      importedCount++;
    }

    for (const b of payload.bills ?? []) {
      const exists = await Bill.findOne({ userId, clientId: b.id });
      if (!exists) {
        await Bill.create({
          userId,
          clientId: b.id,
          name: b.name,
          amount: b.amount,
          dueDate: b.dueDate,
          paid: b.paid,
        });
        importedCount++;
      }
    }

    for (const inc of payload.incomes ?? []) {
      const exists = await Income.findOne({ userId, clientId: inc.id });
      if (!exists) {
        await Income.create({
          userId,
          clientId: inc.id,
          source: inc.source,
          amount: inc.amount,
          date: inc.date,
        });
        importedCount++;
      }
    }

    // 7. Diet (Planned + Actual Intake separated)
    for (const [date, plan] of Object.entries(payload.dietPlans ?? {})) {
      await DietPlan.findOneAndUpdate(
        { userId, date },
        {
          $setOnInsert: {
            userId,
            date,
            breakfast: plan.breakfast || [],
            lunch: plan.lunch || [],
            dinner: plan.dinner || [],
            snacks: plan.snacks || [],
          },
        },
        { upsert: true }
      );
    }

    for (const fi of payload.actualFoodIntake ?? []) {
      const exists = await FoodIntake.findOne({ userId, clientId: fi.id });
      if (!exists) {
        await FoodIntake.create({
          userId,
          clientId: fi.id,
          date: fi.date,
          mealType: fi.mealType,
          foodName: fi.foodName,
          quantity: fi.quantity,
          timeConsumed: fi.timeConsumed,
          notes: fi.notes,
          calories: fi.calories,
          proteinG: fi.proteinG,
          carbsG: fi.carbsG,
          fatsG: fi.fatsG,
        });
        importedCount++;
      }
    }

    // 8. Self-care (Categories -> Routines -> Completions + Products)
    const catIdMap = new Map<string, Types.ObjectId>();
    for (const cat of payload.selfCareCategories ?? []) {
      let catDoc = await SelfCareCategory.findOne({
        userId,
        name: { $regex: `^${cat.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      });
      if (!catDoc) {
        catDoc = await SelfCareCategory.create({
          userId,
          clientId: cat.id,
          name: cat.name,
          accent: cat.accent,
          isDefault: Boolean(cat.isDefault),
        });
        importedCount++;
      }
      catIdMap.set(cat.id, catDoc._id);
    }

    const fallbackCat = await SelfCareCategory.findOne({ userId });

    for (const step of payload.selfCareSteps ?? []) {
      const mappedCatId = catIdMap.get(step.categoryId) || fallbackCat?._id;
      if (!mappedCatId) continue;

      let stepDoc = await SelfCareRoutine.findOne({ userId, clientId: step.id });
      if (!stepDoc) {
        stepDoc = await SelfCareRoutine.create({
          userId,
          categoryId: mappedCatId,
          clientId: step.id,
          name: step.name,
          description: step.description,
          productTag: step.productTag,
          assignedWeekdays: step.assignedWeekdays,
        });
        importedCount++;
      }

      for (const [date, done] of Object.entries(step.completedDates || {})) {
        if (!done) continue;
        await SelfCareCompletion.findOneAndUpdate(
          { userId, routineId: stepDoc._id, date },
          {
            $setOnInsert: {
              userId,
              routineId: stepDoc._id,
              date,
              completed: true,
            },
          },
          { upsert: true }
        );
      }
    }

    for (const p of payload.selfCareProducts ?? []) {
      const exists = await SelfCareProduct.findOne({ userId, clientId: p.id });
      if (!exists) {
        await SelfCareProduct.create({
          userId,
          clientId: p.id,
          name: p.name,
          brand: p.brand,
          category: p.category,
          notes: p.notes,
          usageCount: p.usageCount,
          lastUsedDate: p.lastUsedDate,
          reminder: p.reminder,
        });
        importedCount++;
      }
    }

    // 9. Fitness (Splits, Routine Exercises, Historical Records)
    for (const sp of payload.fitnessSplits ?? []) {
      await FitnessRoutine.findOneAndUpdate(
        { userId, weekday: sp.weekday },
        {
          $set: {
            muscleGroup: sp.muscleGroup,
            category: sp.category,
            isRestDay: sp.isRestDay,
          },
          $setOnInsert: { userId, weekday: sp.weekday },
        },
        { upsert: true }
      );
    }

    const exIdMap = new Map<string, string>();
    for (const ex of payload.routineExercises ?? []) {
      let exDoc = await WorkoutSchedule.findOne({ userId, clientId: ex.id });
      if (!exDoc) {
        exDoc = await WorkoutSchedule.create({
          userId,
          clientId: ex.id,
          name: ex.name,
          muscleGroup: ex.muscleGroup,
          sets: ex.sets,
          reps: ex.reps,
          weight: ex.weight,
          restSeconds: ex.restSeconds,
          notes: ex.notes,
          order: ex.order,
          recurrenceType: ex.recurrenceType,
          weekdays: ex.weekdays,
          intervalWeeks: ex.intervalWeeks,
          intervalDays: ex.intervalDays,
          anchorDate: ex.anchorDate,
        });
        importedCount++;
      }
      exIdMap.set(ex.id, exDoc._id.toString());
    }

    for (const w of payload.workouts ?? []) {
      const exists = await WorkoutRecord.findOne({ userId, clientId: w.id });
      if (!exists) {
        await WorkoutRecord.create({
          userId,
          clientId: w.id,
          date: w.date,
          activity: w.activity,
          muscleGroup: w.muscleGroup,
          category: w.category,
          time: w.time,
          durationMinutes: w.durationMinutes,
          notes: w.notes,
          completed: w.completed,
          status: w.status,
          rescheduledFrom: w.rescheduledFrom,
          exercisesSnapshot: w.exercisesSnapshot?.map((sn) => ({
            ...sn,
            exerciseId: exIdMap.get(sn.exerciseId) || sn.exerciseId,
          })),
        });
        importedCount++;
      }
    }

    // 10. Notebook & Rules
    for (const np of payload.notebookPages ?? []) {
      const exists = await Notebook.findOne({ userId, clientId: np.id });
      if (!exists) {
        await Notebook.create({
          userId,
          clientId: np.id,
          title: np.title,
          contentHtml: np.contentHtml,
          createdDate: np.createdAt,
          updatedDate: np.updatedAt,
        });
        importedCount++;
      }
    }

    for (const rl of payload.rules ?? []) {
      const exists = await PersonalRule.findOne({ userId, clientId: rl.id });
      if (!exists) {
        await PersonalRule.create({
          userId,
          clientId: rl.id,
          title: rl.title,
          description: rl.description,
          category: rl.category,
          active: rl.active,
        });
        importedCount++;
      }
    }

    // Update user preferences & mark migratedAt
    if (payload.theme) user.theme = payload.theme;
    if (payload.language) user.language = payload.language;
    if (payload.currencySymbol) user.currencySymbol = payload.currencySymbol;
    if (payload.weeklyWorkoutGoal) user.weeklyWorkoutGoal = payload.weeklyWorkoutGoal;
    if (payload.selectedDate) user.selectedDate = payload.selectedDate;
    if (payload.analysisWeights) user.analysisWeights = payload.analysisWeights;
    user.migratedAt = new Date();
    await user.save();

    sendSuccess(res, 'LocalStorage data migrated safely to MongoDB', {
      alreadyMigrated: false,
      importedCount,
      migratedAt: user.migratedAt,
    });
  }
);
