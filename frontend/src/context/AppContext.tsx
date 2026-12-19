import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { api, ApiError } from '../services/api';
import type {
  ActualFoodIntakeEntry,
  AnalysisWeights,
  AppState,
  BillEntry,
  CalendarEvent,
  DayMeta,
  DietMealSlot,
  ExpenseEntry,
  FitnessDaySplit,
  GroceryItem,
  GroceryList,
  HabitItem,
  IncomeEntry,
  LanguageCode,
  MoodValue,
  NotebookPage,
  PlannedMeal,
  ReminderItem,
  RoutineExercise,
  RuleEntry,
  ScheduleItem,
  SelfCareAccent,
  SelfCareCategory,
  SelfCareProduct,
  SelfCareStep,
  ThemeMode,
  WeekdayIndex,
  WorkTask,
  WorkoutEntry,
} from '../types/tracker';
import { getTodayISO } from '../utils/date';
import { useAuth, type AuthUser } from './AuthContext';
import { useToast } from './ToastContext';

const UI_PREFS_KEY = 'life_planner_ui_prefs';
const LEGACY_STORAGE_KEY = 'life_planner_state_v1';

interface UiPrefs {
  theme: ThemeMode;
  language: LanguageCode;
}

function loadUiPrefs(): UiPrefs {
  try {
    const raw = localStorage.getItem(UI_PREFS_KEY);
    if (!raw) return { theme: 'light', language: 'EN' };
    const parsed = JSON.parse(raw) as Partial<UiPrefs>;
    return {
      theme: parsed.theme || 'light',
      language: parsed.language || 'EN',
    };
  } catch {
    return { theme: 'light', language: 'EN' };
  }
}

function createEmptyState(prefs: UiPrefs): AppState {
  return {
    version: 2,
    selectedDate: getTodayISO(),
    theme: prefs.theme,
    language: prefs.language,
    currencySymbol: '₹',
    workTasks: [],
    scheduleItems: [],
    trackers: [],
    dayMeta: {},
    reminders: [],
    habits: [],
    calendarEvents: [],
    groceryLists: [],
    selectedGroceryListId: '',
    dietPlans: {},
    actualFoodIntake: [],
    selfCareCategories: [],
    selfCareSteps: [],
    selfCareProducts: [],
    fitnessSplits: [],
    routineExercises: [],
    workouts: [],
    weeklyWorkoutGoal: 5,
    notebookPages: [],
    selectedNotebookPageId: '',
    expenses: [],
    bills: [],
    incomes: [],
    rules: [],
    analysisWeights: { work: 25, fitness: 20, selfCare: 20, diet: 20, habits: 15 },
  };
}

interface AppContextValue {
  state: AppState;
  isDataLoading: boolean;
  syncStatus: 'in-sync' | 'saving' | 'error';
  apiError: string | null;
  clearApiError: () => void;
  migrationMessage: string | null;
  clearMigrationMessage: () => void;
  resolvedTheme: 'light' | 'dark';

  setSelectedDate: (date: string) => void;
  setTheme: (theme: ThemeMode) => void;
  setLanguage: (lang: LanguageCode) => void;
  setCurrencySymbol: (symbol: '₹' | '$') => void;

  // Work
  addWorkTask: (task: Omit<WorkTask, 'id'>) => Promise<void>;
  updateWorkTask: (id: string, patch: Partial<WorkTask>) => Promise<void>;
  toggleWorkTask: (id: string) => Promise<void>;
  deleteWorkTask: (id: string) => Promise<void>;

  // Schedule
  addScheduleItem: (item: Omit<ScheduleItem, 'id'>) => Promise<void>;
  updateScheduleItem: (id: string, patch: Partial<ScheduleItem>) => Promise<void>;
  toggleScheduleItem: (id: string) => Promise<void>;
  deleteScheduleItem: (id: string) => Promise<void>;
  moveScheduleItem: (id: string, direction: 'up' | 'down') => Promise<void>;

  // Trackers & DayMeta
  addTracker: (name: string) => Promise<void>;
  toggleTrackerDate: (id: string, date: string) => Promise<void>;
  deleteTracker: (id: string) => Promise<void>;
  updateDayMeta: (date: string, patch: Partial<DayMeta>) => Promise<void>;
  setWaterGlasses: (date: string, count: number) => Promise<void>;
  setMood: (date: string, mood: MoodValue) => Promise<void>;

  // Reminders & Habits
  addReminder: (title: string, date?: string) => Promise<void>;
  toggleReminder: (id: string) => Promise<void>;
  deleteReminder: (id: string) => Promise<void>;
  addHabit: (name: string, frequency?: string) => Promise<void>;
  toggleHabitDate: (id: string, date: string) => Promise<void>;
  deleteHabit: (id: string) => Promise<void>;

  // Calendar
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id'>) => Promise<void>;
  updateCalendarEvent: (id: string, patch: Partial<CalendarEvent>) => Promise<void>;
  deleteCalendarEvent: (id: string) => Promise<void>;

  // Groceries + Money Purchase Integration
  selectGroceryList: (id: string) => void;
  addGroceryList: (title: string, date: string) => Promise<void>;
  deleteGroceryList: (id: string) => Promise<void>;
  addGroceryItem: (listId: string, name: string, quantity: string, unit?: string) => Promise<void>;
  purchaseGroceryItem: (
    listId: string,
    itemId: string,
    price: number,
    purchaseDate: string
  ) => Promise<void>;
  updateGroceryItemDetails: (
    listId: string,
    itemId: string,
    patch: {
      name?: string;
      quantity?: string;
      unit?: string;
      price?: number;
      purchaseDate?: string;
    }
  ) => Promise<void>;
  revertGroceryItemToPending: (
    listId: string,
    itemId: string,
    removeLinkedExpense: boolean
  ) => Promise<void>;
  deleteGroceryItem: (
    listId: string,
    itemId: string,
    deleteLinkedExpense?: boolean
  ) => Promise<void>;

  // Diet (Planned vs Actual)
  addPlannedMeal: (
    date: string,
    slot: DietMealSlot,
    meal: Omit<PlannedMeal, 'id'>
  ) => Promise<void>;
  updatePlannedMeal: (
    date: string,
    slot: DietMealSlot,
    mealId: string,
    patch: Partial<PlannedMeal>
  ) => Promise<void>;
  deletePlannedMeal: (
    date: string,
    slot: DietMealSlot,
    mealId: string
  ) => Promise<void>;
  copyLastWeekDiet: (
    weekDate: string,
    mode: 'week' | 'day',
    singleDate?: string
  ) => Promise<void>;
  addActualFoodIntake: (entry: Omit<ActualFoodIntakeEntry, 'id'>) => Promise<void>;
  updateActualFoodIntake: (
    id: string,
    patch: Partial<ActualFoodIntakeEntry>
  ) => Promise<void>;
  deleteActualFoodIntake: (id: string) => Promise<void>;

  // Self-care
  addSelfCareCategory: (name: string, accent?: SelfCareAccent) => Promise<SelfCareCategory>;
  renameSelfCareCategory: (id: string, name: string) => Promise<void>;
  deleteSelfCareCategory: (id: string, fallbackCategoryId?: string) => Promise<void>;
  addSelfCareStep: (step: Omit<SelfCareStep, 'id' | 'completedDates'>) => Promise<void>;
  updateSelfCareStep: (id: string, patch: Partial<SelfCareStep>) => Promise<void>;
  deleteSelfCareStep: (id: string) => Promise<void>;
  toggleSelfCareStepDate: (id: string, date: string) => Promise<void>;
  copySelfCareDayRoutine: (fromWeekday: number, toWeekday: number) => Promise<void>;
  addSelfCareProduct: (product: Omit<SelfCareProduct, 'id'>) => Promise<void>;
  updateSelfCareProduct: (id: string, patch: Partial<SelfCareProduct>) => Promise<void>;
  deleteSelfCareProduct: (id: string) => Promise<void>;
  logProductUsed: (id: string, date: string) => Promise<void>;

  // Fitness
  updateFitnessSplit: (
    weekday: WeekdayIndex,
    patch: Partial<FitnessDaySplit>
  ) => Promise<void>;
  addRoutineExercise: (exercise: Omit<RoutineExercise, 'id'>) => Promise<void>;
  updateRoutineExercise: (id: string, patch: Partial<RoutineExercise>) => Promise<void>;
  deleteRoutineExercise: (id: string) => Promise<void>;
  reorderRoutineExercises: (orderedIds: string[]) => Promise<void>;
  toggleScheduledExerciseOnDate: (
    date: string,
    exercise: RoutineExercise,
    completed: boolean,
    muscleGroupLabel: string,
    category: WorkoutEntry['category'],
    durationMinutes?: number
  ) => Promise<void>;
  markWorkoutSkipped: (date: string, split: FitnessDaySplit) => Promise<void>;
  rescheduleWorkout: (
    fromDate: string,
    toDate: string,
    split: FitnessDaySplit
  ) => Promise<void>;
  addWorkout: (workout: Omit<WorkoutEntry, 'id'>) => Promise<void>;
  updateWorkout: (id: string, patch: Partial<WorkoutEntry>) => Promise<void>;
  deleteWorkout: (id: string) => Promise<void>;
  toggleWorkout: (id: string) => Promise<void>;
  setWeeklyWorkoutGoal: (goal: number) => Promise<void>;

  // Notebook
  selectNotebookPage: (id: string) => void;
  addNotebookPage: (title?: string) => Promise<string>;
  updateNotebookPage: (id: string, patch: Partial<NotebookPage>) => Promise<void>;
  deleteNotebookPage: (id: string) => Promise<void>;

  // Money
  addExpense: (expense: Omit<ExpenseEntry, 'id'>) => Promise<void>;
  updateExpense: (id: string, patch: Partial<ExpenseEntry>) => Promise<void>;
  deleteExpense: (id: string) => Promise<void>;
  addBill: (bill: Omit<BillEntry, 'id'>) => Promise<void>;
  updateBill: (id: string, patch: Partial<BillEntry>) => Promise<void>;
  deleteBill: (id: string) => Promise<void>;
  toggleBillPaid: (id: string) => Promise<void>;
  addIncome: (income: Omit<IncomeEntry, 'id'>) => Promise<void>;
  updateIncome: (id: string, patch: Partial<IncomeEntry>) => Promise<void>;
  deleteIncome: (id: string) => Promise<void>;

  // Rules
  addRule: (rule: Omit<RuleEntry, 'id'>) => Promise<void>;
  updateRule: (id: string, patch: Partial<RuleEntry>) => Promise<void>;
  deleteRule: (id: string) => Promise<void>;
  toggleRuleActive: (id: string) => Promise<void>;

  // Analysis
  setAnalysisWeights: (weights: AnalysisWeights) => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, isAuthenticated, setUser } = useAuth();
  const { showToast } = useToast();
  const initialPrefs = useMemo(() => loadUiPrefs(), []);

  const [state, setState] = useState<AppState>(() => createEmptyState(initialPrefs));
  const [isDataLoading, setIsDataLoading] = useState(false);
  const [syncStatus, setSyncStatus] = useState<'in-sync' | 'saving' | 'error'>('in-sync');
  const [apiError, setApiError] = useState<string | null>(null);
  const [migrationMessage, setMigrationMessage] = useState<string | null>(null);

  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const noteSaveTimers = useRef<Record<string, number>>({});

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme: 'light' | 'dark' =
    state.theme === 'system' ? (systemDark ? 'dark' : 'light') : state.theme;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [resolvedTheme]);

  // Persist non-sensitive UI preferences (theme & language) only
  useEffect(() => {
    try {
      localStorage.setItem(
        UI_PREFS_KEY,
        JSON.stringify({ theme: state.theme, language: state.language })
      );
    } catch {
      // ignore
    }
  }, [state.theme, state.language]);

  // Load user's MongoDB state on login + perform one-time safe localStorage migration if applicable
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setState(createEmptyState(loadUiPrefs()));
      return;
    }

    let cancelled = false;
    (async () => {
      setIsDataLoading(true);
      try {
        // Check for legacy localStorage data if account has not been migrated yet
        const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (legacyRaw && !user.migratedAt) {
          try {
            const legacyParsed = JSON.parse(legacyRaw);
            const migRes = await api.post<{
              alreadyMigrated: boolean;
              importedCount?: number;
            }>('/migration/import', legacyParsed);
            if (!migRes.alreadyMigrated) {
              // Verify via bootstrap before clearing legacy storage
              const verifyBoot = await api.get<{ user: AuthUser; state: AppState }>(
                '/bootstrap'
              );
              if (verifyBoot?.state) {
                localStorage.removeItem(LEGACY_STORAGE_KEY);
                if (!cancelled) {
                  setUser(verifyBoot.user);
                  setState((prev) => ({ ...prev, ...verifyBoot.state }));
                  if ((migRes.importedCount ?? 0) > 0) {
                    setMigrationMessage(
                      `Safely migrated ${migRes.importedCount} existing local records to your account.`
                    );
                  }
                }
                return;
              }
            }
          } catch {
            // Keep legacy localStorage intact if migration failed so no data is ever lost
          }
        }

        const boot = await api.get<{ user: AuthUser; state: AppState }>('/bootstrap');
        if (!cancelled && boot?.state) {
          setUser(boot.user);
          setState((prev) => ({
            ...prev,
            ...boot.state,
            selectedDate: boot.state.selectedDate || getTodayISO(),
          }));
        }
      } catch (err) {
        if (!cancelled) {
          setApiError(
            err instanceof ApiError
              ? err.message
              : 'Failed to load your data from the server.'
          );
        }
      } finally {
        if (!cancelled) setIsDataLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, user?.id]);

  const runMutation = useCallback(async <T,>(fn: () => Promise<T>): Promise<T> => {
    setSyncStatus('saving');
    setApiError(null);
    try {
      const result = await fn();
      setSyncStatus('in-sync');
      return result;
    } catch (err) {
      setSyncStatus('error');
      const msg =
        err instanceof ApiError ? err.message : 'Unable to save changes to server.';
      setApiError(msg);
      showToast(msg, 'error');
      throw err;
    }
  }, [showToast]);

  const value = useMemo<AppContextValue>(() => {
    const update = (updater: (prev: AppState) => AppState) => setState(updater);

    return {
      state,
      isDataLoading,
      syncStatus,
      apiError,
      clearApiError: () => setApiError(null),
      migrationMessage,
      clearMigrationMessage: () => setMigrationMessage(null),
      resolvedTheme,

      setSelectedDate: (selectedDate) => {
        update((s) => ({ ...s, selectedDate }));
        if (isAuthenticated) {
          void api.patch('/auth/preferences', { selectedDate }).catch(() => undefined);
        }
      },
      setTheme: (theme) => {
        update((s) => ({ ...s, theme }));
        if (isAuthenticated) {
          void api.patch('/auth/preferences', { theme }).catch(() => undefined);
        }
      },
      setLanguage: (language) => {
        update((s) => ({ ...s, language }));
        if (isAuthenticated) {
          void api.patch('/auth/preferences', { language }).catch(() => undefined);
        }
      },
      setCurrencySymbol: (currencySymbol) => {
        update((s) => ({ ...s, currencySymbol }));
        if (isAuthenticated) {
          void runMutation(() =>
            api.patch('/auth/preferences', { currencySymbol })
          );
        }
      },

      // Work
      addWorkTask: async (task) => {
        const created = await runMutation(() => api.post<WorkTask>('/work', task));
        update((s) => ({ ...s, workTasks: [created, ...s.workTasks] }));
      },
      updateWorkTask: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<WorkTask>(`/work/${id}`, patch)
        );
        update((s) => ({
          ...s,
          workTasks: s.workTasks.map((t) => (t.id === id ? updated : t)),
        }));
      },
      toggleWorkTask: async (id) => {
        const updated = await runMutation(() =>
          api.patch<WorkTask>(`/work/${id}/toggle`)
        );
        update((s) => ({
          ...s,
          workTasks: s.workTasks.map((t) => (t.id === id ? updated : t)),
        }));
      },
      deleteWorkTask: async (id) => {
        await runMutation(() => api.delete(`/work/${id}`));
        update((s) => ({
          ...s,
          workTasks: s.workTasks.filter((t) => t.id !== id),
        }));
      },

      // Schedule
      addScheduleItem: async (item) => {
        const created = await runMutation(() =>
          api.post<ScheduleItem>('/today/schedule', item)
        );
        update((s) => ({
          ...s,
          scheduleItems: [...s.scheduleItems, created].sort((a, b) =>
            a.time.localeCompare(b.time)
          ),
        }));
      },
      updateScheduleItem: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<ScheduleItem>(`/today/schedule/${id}`, patch)
        );
        update((s) => ({
          ...s,
          scheduleItems: s.scheduleItems
            .map((it) => (it.id === id ? updated : it))
            .sort((a, b) => a.time.localeCompare(b.time)),
        }));
      },
      toggleScheduleItem: async (id) => {
        const target = state.scheduleItems.find((i) => i.id === id);
        if (!target) return;
        const updated = await runMutation(() =>
          api.patch<ScheduleItem>(`/today/schedule/${id}`, {
            completed: !target.completed,
          })
        );
        update((s) => ({
          ...s,
          scheduleItems: s.scheduleItems.map((it) => (it.id === id ? updated : it)),
        }));
      },
      deleteScheduleItem: async (id) => {
        await runMutation(() => api.delete(`/today/schedule/${id}`));
        update((s) => ({
          ...s,
          scheduleItems: s.scheduleItems.filter((it) => it.id !== id),
        }));
      },
      moveScheduleItem: async (id, direction) => {
        const target = state.scheduleItems.find((i) => i.id === id);
        if (!target) return;
        const dayItems = state.scheduleItems
          .filter((i) => i.date === target.date)
          .sort((a, b) => a.time.localeCompare(b.time));
        const idx = dayItems.findIndex((i) => i.id === id);
        const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
        if (swapIdx < 0 || swapIdx >= dayItems.length) return;
        const swapItem = dayItems[swapIdx];

        const [updA, updB] = await runMutation(() =>
          Promise.all([
            api.patch<ScheduleItem>(`/today/schedule/${target.id}`, {
              time: swapItem.time,
            }),
            api.patch<ScheduleItem>(`/today/schedule/${swapItem.id}`, {
              time: target.time,
            }),
          ])
        );

        update((s) => ({
          ...s,
          scheduleItems: s.scheduleItems
            .map((it) => (it.id === updA.id ? updA : it.id === updB.id ? updB : it))
            .sort((a, b) => a.time.localeCompare(b.time)),
        }));
      },

      // Trackers & DayMeta
      addTracker: async (name) => {
        const created = await runMutation(() =>
          api.post<{ id: string; name: string; completedDates: Record<string, boolean> }>(
            '/today/trackers',
            { name }
          )
        );
        update((s) => ({ ...s, trackers: [...s.trackers, created] }));
      },
      toggleTrackerDate: async (id, date) => {
        const updated = await runMutation(() =>
          api.post<{ id: string; name: string; completedDates: Record<string, boolean> }>(
            `/today/trackers/${id}/toggle`,
            { date }
          )
        );
        update((s) => ({
          ...s,
          trackers: s.trackers.map((tr) => (tr.id === id ? updated : tr)),
        }));
      },
      deleteTracker: async (id) => {
        await runMutation(() => api.delete(`/today/trackers/${id}`));
        update((s) => ({
          ...s,
          trackers: s.trackers.filter((tr) => tr.id !== id),
        }));
      },
      updateDayMeta: async (date, patch) => {
        const saved = await runMutation(() =>
          api.put<DayMeta>(`/today/day-meta/${date}`, patch)
        );
        update((s) => ({
          ...s,
          dayMeta: {
            ...s.dayMeta,
            [date]: {
              ...(s.dayMeta[date] ?? { waterGlasses: 0, waterGoal: 8 }),
              ...saved,
            },
          },
        }));
      },
      setWaterGlasses: async (date, count) => {
        const current = state.dayMeta[date] ?? { waterGlasses: 0, waterGoal: 8 };
        const clamped = Math.max(0, Math.min(current.waterGoal || 8, count));
        const saved = await runMutation(() =>
          api.put<DayMeta>(`/today/day-meta/${date}`, { waterGlasses: clamped })
        );
        update((s) => ({
          ...s,
          dayMeta: {
            ...s.dayMeta,
            [date]: { ...current, ...saved },
          },
        }));
      },
      setMood: async (date, mood) => {
        const current = state.dayMeta[date] ?? { waterGlasses: 0, waterGoal: 8 };
        const saved = await runMutation(() =>
          api.put<DayMeta>(`/today/day-meta/${date}`, { mood })
        );
        update((s) => ({
          ...s,
          dayMeta: {
            ...s.dayMeta,
            [date]: { ...current, ...saved },
          },
        }));
      },

      // Reminders & Habits
      addReminder: async (title, date) => {
        const created = await runMutation(() =>
          api.post<ReminderItem>('/reminders', { title, date })
        );
        update((s) => ({ ...s, reminders: [created, ...s.reminders] }));
      },
      toggleReminder: async (id) => {
        const target = state.reminders.find((r) => r.id === id);
        if (!target) return;
        const updated = await runMutation(() =>
          api.patch<ReminderItem>(`/reminders/${id}`, {
            completed: !target.completed,
          })
        );
        update((s) => ({
          ...s,
          reminders: s.reminders.map((r) => (r.id === id ? updated : r)),
        }));
      },
      deleteReminder: async (id) => {
        await runMutation(() => api.delete(`/reminders/${id}`));
        update((s) => ({
          ...s,
          reminders: s.reminders.filter((r) => r.id !== id),
        }));
      },
      addHabit: async (name, frequency = 'Daily') => {
        const created = await runMutation(() =>
          api.post<HabitItem>('/habits', { name, frequency })
        );
        update((s) => ({ ...s, habits: [...s.habits, created] }));
      },
      toggleHabitDate: async (id, date) => {
        const res = await runMutation(() =>
          api.post<{ habitId: string; date: string; completed: boolean }>(
            `/habits/${id}/toggle`,
            { date }
          )
        );
        update((s) => ({
          ...s,
          habits: s.habits.map((h) =>
            h.id === id
              ? {
                  ...h,
                  completedDates: { ...h.completedDates, [date]: res.completed },
                }
              : h
          ),
        }));
      },
      deleteHabit: async (id) => {
        await runMutation(() => api.delete(`/habits/${id}`));
        update((s) => ({
          ...s,
          habits: s.habits.filter((h) => h.id !== id),
        }));
      },

      // Calendar
      addCalendarEvent: async (ev) => {
        const created = await runMutation(() =>
          api.post<CalendarEvent>('/calendar', ev)
        );
        update((s) => ({ ...s, calendarEvents: [...s.calendarEvents, created] }));
      },
      updateCalendarEvent: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<CalendarEvent>(`/calendar/${id}`, patch)
        );
        update((s) => ({
          ...s,
          calendarEvents: s.calendarEvents.map((e) => (e.id === id ? updated : e)),
        }));
      },
      deleteCalendarEvent: async (id) => {
        await runMutation(() => api.delete(`/calendar/${id}`));
        update((s) => ({
          ...s,
          calendarEvents: s.calendarEvents.filter((e) => e.id !== id),
        }));
      },

      // Groceries + Money Integration
      selectGroceryList: (selectedGroceryListId) =>
        update((s) => ({ ...s, selectedGroceryListId })),
      addGroceryList: async (title, date) => {
        const created = await runMutation(() =>
          api.post<GroceryList>('/groceries/lists', { title, date })
        );
        update((s) => ({
          ...s,
          groceryLists: [created, ...s.groceryLists],
          selectedGroceryListId: created.id,
        }));
      },
      deleteGroceryList: async (id) => {
        await runMutation(() => api.delete(`/groceries/lists/${id}`));
        update((s) => {
          const remaining = s.groceryLists.filter((l) => l.id !== id);
          const nextSelected =
            s.selectedGroceryListId === id
              ? remaining[0]?.id ?? ''
              : s.selectedGroceryListId;
          return {
            ...s,
            groceryLists: remaining,
            selectedGroceryListId: nextSelected,
          };
        });
      },
      addGroceryItem: async (listId, name, quantity, unit = '') => {
        const created = await runMutation(() =>
          api.post<GroceryItem>(`/groceries/lists/${listId}/items`, {
            name,
            quantity: quantity || '1',
            unit,
          })
        );
        update((s) => ({
          ...s,
          groceryLists: s.groceryLists.map((l) =>
            l.id === listId ? { ...l, items: [...l.items, created] } : l
          ),
        }));
      },
      purchaseGroceryItem: async (listId, itemId, price, purchaseDate) => {
        const res = await runMutation(() =>
          api.post<{ item: GroceryItem; expense: ExpenseEntry }>(
            `/groceries/lists/${listId}/items/${itemId}/purchase`,
            { price, purchaseDate }
          )
        );
        update((s) => {
          const hasExpense = s.expenses.some((e) => e.id === res.expense.id);
          return {
            ...s,
            groceryLists: s.groceryLists.map((l) =>
              l.id === listId
                ? {
                    ...l,
                    items: l.items.map((it) => (it.id === itemId ? res.item : it)),
                  }
                : l
            ),
            expenses: hasExpense
              ? s.expenses.map((e) => (e.id === res.expense.id ? res.expense : e))
              : [res.expense, ...s.expenses],
          };
        });
      },
      updateGroceryItemDetails: async (listId, itemId, patch) => {
        const res = await runMutation(() =>
          api.patch<{ item: GroceryItem; expense: ExpenseEntry | null }>(
            `/groceries/lists/${listId}/items/${itemId}`,
            patch
          )
        );
        update((s) => ({
          ...s,
          groceryLists: s.groceryLists.map((l) =>
            l.id === listId
              ? {
                  ...l,
                  items: l.items.map((it) => (it.id === itemId ? res.item : it)),
                }
              : l
          ),
          expenses: res.expense
            ? s.expenses.some((e) => e.id === res.expense!.id)
              ? s.expenses.map((e) => (e.id === res.expense!.id ? res.expense! : e))
              : [res.expense, ...s.expenses]
            : s.expenses,
        }));
      },
      revertGroceryItemToPending: async (listId, itemId, removeLinkedExpense) => {
        const res = await runMutation(() =>
          api.post<{ item: GroceryItem; removedPurchaseId: string | null }>(
            `/groceries/lists/${listId}/items/${itemId}/revert`,
            { removeLinkedExpense }
          )
        );
        update((s) => ({
          ...s,
          groceryLists: s.groceryLists.map((l) =>
            l.id === listId
              ? {
                  ...l,
                  items: l.items.map((it) => (it.id === itemId ? res.item : it)),
                }
              : l
          ),
          expenses: res.removedPurchaseId
            ? s.expenses.filter((e) => e.purchaseId !== res.removedPurchaseId)
            : s.expenses,
        }));
      },
      deleteGroceryItem: async (listId, itemId, deleteLinkedExpense = false) => {
        const res = await runMutation(() =>
          api.delete(
            `/groceries/lists/${listId}/items/${itemId}?deleteLinkedExpense=${String(
              deleteLinkedExpense
            )}`
          )
        ) as { deletedExpensePurchaseId?: string | null };
        update((s) => ({
          ...s,
          groceryLists: s.groceryLists.map((l) =>
            l.id === listId
              ? { ...l, items: l.items.filter((it) => it.id !== itemId) }
              : l
          ),
          expenses: res?.deletedExpensePurchaseId
            ? s.expenses.filter((e) => e.purchaseId !== res.deletedExpensePurchaseId)
            : s.expenses,
        }));
      },

      // Diet (Planned vs Actual)
      addPlannedMeal: async (date, slot, meal) => {
        const res = await runMutation(() =>
          api.post<{ date: string; plan: AppState['dietPlans'][string] }>(
            `/diet/plans/${date}/${slot}`,
            meal
          )
        );
        update((s) => ({
          ...s,
          dietPlans: {
            ...s.dietPlans,
            [date]: {
              breakfast: res.plan.breakfast || [],
              lunch: res.plan.lunch || [],
              dinner: res.plan.dinner || [],
              snacks: res.plan.snacks || [],
            },
          },
        }));
      },
      updatePlannedMeal: async (date, slot, mealId, patch) => {
        const res = await runMutation(() =>
          api.patch<{ date: string; plan: AppState['dietPlans'][string] }>(
            `/diet/plans/${date}/${slot}/${mealId}`,
            patch
          )
        );
        update((s) => ({
          ...s,
          dietPlans: {
            ...s.dietPlans,
            [date]: {
              breakfast: res.plan.breakfast || [],
              lunch: res.plan.lunch || [],
              dinner: res.plan.dinner || [],
              snacks: res.plan.snacks || [],
            },
          },
        }));
      },
      deletePlannedMeal: async (date, slot, mealId) => {
        const res = await runMutation(() =>
          api.delete(`/diet/plans/${date}/${slot}/${mealId}`)
        ) as { date: string; plan: AppState['dietPlans'][string] };
        update((s) => ({
          ...s,
          dietPlans: {
            ...s.dietPlans,
            [date]: {
              breakfast: res.plan.breakfast || [],
              lunch: res.plan.lunch || [],
              dinner: res.plan.dinner || [],
              snacks: res.plan.snacks || [],
            },
          },
        }));
      },
      copyLastWeekDiet: async (weekDate, mode, singleDate) => {
        const copied = await runMutation(() =>
          api.post<Record<string, AppState['dietPlans'][string]>>(
            '/diet/plans/copy-last-week',
            { weekDate, mode, singleDate }
          )
        );
        update((s) => ({
          ...s,
          dietPlans: { ...s.dietPlans, ...copied },
        }));
      },
      addActualFoodIntake: async (entry) => {
        const created = await runMutation(() =>
          api.post<ActualFoodIntakeEntry>('/diet/intake', entry)
        );
        update((s) => ({
          ...s,
          actualFoodIntake: [...s.actualFoodIntake, created].sort((a, b) =>
            a.timeConsumed.localeCompare(b.timeConsumed)
          ),
        }));
      },
      updateActualFoodIntake: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<ActualFoodIntakeEntry>(`/diet/intake/${id}`, patch)
        );
        update((s) => ({
          ...s,
          actualFoodIntake: s.actualFoodIntake
            .map((e) => (e.id === id ? updated : e))
            .sort((a, b) => a.timeConsumed.localeCompare(b.timeConsumed)),
        }));
      },
      deleteActualFoodIntake: async (id) => {
        await runMutation(() => api.delete(`/diet/intake/${id}`));
        update((s) => ({
          ...s,
          actualFoodIntake: s.actualFoodIntake.filter((e) => e.id !== id),
        }));
      },

      // Self-care
      addSelfCareCategory: async (name, accent = 'blue') => {
        const created = await runMutation(() =>
          api.post<SelfCareCategory>('/self-care/categories', { name, accent })
        );
        update((s) => {
          const exists = s.selfCareCategories.some((c) => c.id === created.id);
          return exists
            ? s
            : { ...s, selfCareCategories: [...s.selfCareCategories, created] };
        });
        return created;
      },
      renameSelfCareCategory: async (id, name) => {
        const updated = await runMutation(() =>
          api.patch<SelfCareCategory>(`/self-care/categories/${id}`, { name })
        );
        update((s) => ({
          ...s,
          selfCareCategories: s.selfCareCategories.map((c) =>
            c.id === id ? updated : c
          ),
        }));
      },
      deleteSelfCareCategory: async (id) => {
        const res = (await runMutation(() =>
          api.delete(`/self-care/categories/${id}`)
        )) as { fallbackCategoryId: string };
        update((s) => ({
          ...s,
          selfCareCategories: s.selfCareCategories.filter((c) => c.id !== id),
          selfCareSteps: s.selfCareSteps.map((st) =>
            st.categoryId === id
              ? { ...st, categoryId: res.fallbackCategoryId }
              : st
          ),
        }));
      },
      addSelfCareStep: async (step) => {
        const created = await runMutation(() =>
          api.post<SelfCareStep>('/self-care/routines', step)
        );
        update((s) => ({ ...s, selfCareSteps: [...s.selfCareSteps, created] }));
      },
      updateSelfCareStep: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<SelfCareStep>(`/self-care/routines/${id}`, patch)
        );
        update((s) => ({
          ...s,
          selfCareSteps: s.selfCareSteps.map((st) =>
            st.id === id ? { ...st, ...updated } : st
          ),
        }));
      },
      deleteSelfCareStep: async (id) => {
        await runMutation(() => api.delete(`/self-care/routines/${id}`));
        update((s) => ({
          ...s,
          selfCareSteps: s.selfCareSteps.filter((st) => st.id !== id),
        }));
      },
      toggleSelfCareStepDate: async (id, date) => {
        const res = await runMutation(() =>
          api.post<{ routineId: string; date: string; completed: boolean }>(
            `/self-care/routines/${id}/toggle`,
            { date }
          )
        );
        update((s) => ({
          ...s,
          selfCareSteps: s.selfCareSteps.map((st) =>
            st.id === id
              ? {
                  ...st,
                  completedDates: { ...st.completedDates, [date]: res.completed },
                }
              : st
          ),
        }));
      },
      copySelfCareDayRoutine: async (fromWeekday, toWeekday) => {
        await runMutation(() =>
          api.post('/self-care/routines/copy-day', { fromWeekday, toWeekday })
        );
        update((s) => ({
          ...s,
          selfCareSteps: s.selfCareSteps.map((st) => {
            const onSource = st.assignedWeekdays.includes(fromWeekday);
            const hasTarget = st.assignedWeekdays.includes(toWeekday);
            if (onSource && !hasTarget) {
              return { ...st, assignedWeekdays: [...st.assignedWeekdays, toWeekday] };
            }
            if (!onSource && hasTarget) {
              return {
                ...st,
                assignedWeekdays: st.assignedWeekdays.filter((d) => d !== toWeekday),
              };
            }
            return st;
          }),
        }));
      },
      addSelfCareProduct: async (product) => {
        const created = await runMutation(() =>
          api.post<SelfCareProduct>('/self-care/products', product)
        );
        update((s) => ({
          ...s,
          selfCareProducts: [created, ...s.selfCareProducts],
        }));
      },
      updateSelfCareProduct: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<SelfCareProduct>(`/self-care/products/${id}`, patch)
        );
        update((s) => ({
          ...s,
          selfCareProducts: s.selfCareProducts.map((p) =>
            p.id === id ? updated : p
          ),
        }));
      },
      deleteSelfCareProduct: async (id) => {
        await runMutation(() => api.delete(`/self-care/products/${id}`));
        update((s) => ({
          ...s,
          selfCareProducts: s.selfCareProducts.filter((p) => p.id !== id),
        }));
      },
      logProductUsed: async (id, date) => {
        const updated = await runMutation(() =>
          api.post<SelfCareProduct>(`/self-care/products/${id}/use`, { date })
        );
        update((s) => ({
          ...s,
          selfCareProducts: s.selfCareProducts.map((p) =>
            p.id === id ? updated : p
          ),
        }));
      },

      // Fitness
      updateFitnessSplit: async (weekday, patch) => {
        const updated = await runMutation(() =>
          api.put<FitnessDaySplit>(`/fitness/splits/${weekday}`, patch)
        );
        update((s) => ({
          ...s,
          fitnessSplits: s.fitnessSplits.map((sp) =>
            sp.weekday === weekday ? updated : sp
          ),
        }));
      },
      addRoutineExercise: async (exercise) => {
        const created = await runMutation(() =>
          api.post<RoutineExercise>('/fitness/exercises', exercise)
        );
        update((s) => ({
          ...s,
          routineExercises: [...s.routineExercises, created],
        }));
      },
      updateRoutineExercise: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<RoutineExercise>(`/fitness/exercises/${id}`, patch)
        );
        update((s) => ({
          ...s,
          routineExercises: s.routineExercises.map((ex) =>
            ex.id === id ? updated : ex
          ),
        }));
      },
      deleteRoutineExercise: async (id) => {
        await runMutation(() => api.delete(`/fitness/exercises/${id}`));
        update((s) => ({
          ...s,
          routineExercises: s.routineExercises.filter((ex) => ex.id !== id),
        }));
      },
      reorderRoutineExercises: async (orderedIds) => {
        await runMutation(() =>
          api.post('/fitness/exercises/reorder', { orderedIds })
        );
        update((s) => ({
          ...s,
          routineExercises: s.routineExercises.map((ex) => {
            const idx = orderedIds.indexOf(ex.id);
            return idx >= 0 ? { ...ex, order: idx + 1 } : ex;
          }),
        }));
      },
      toggleScheduledExerciseOnDate: async (
        date,
        exercise,
        completed,
        muscleGroupLabel,
        category,
        durationMinutes = 40
      ) => {
        const saved = await runMutation(() =>
          api.post<WorkoutEntry | null>('/fitness/records/complete-exercise', {
            date,
            exerciseId: exercise.id,
            name: exercise.name,
            muscleGroup: exercise.muscleGroup,
            sets: exercise.sets,
            reps: exercise.reps,
            weight: exercise.weight,
            completed,
            muscleGroupLabel,
            category,
            durationMinutes,
          })
        );
        if (!saved) return;
        update((s) => {
          const exists = s.workouts.some((w) => w.id === saved.id);
          return {
            ...s,
            workouts: exists
              ? s.workouts.map((w) => (w.id === saved.id ? saved : w))
              : [saved, ...s.workouts],
          };
        });
      },
      markWorkoutSkipped: async (date, split) => {
        const saved = await runMutation(() =>
          api.post<WorkoutEntry>('/fitness/records/skip', {
            date,
            muscleGroup: split.muscleGroup,
            category: split.category,
          })
        );
        update((s) => {
          const exists = s.workouts.some((w) => w.id === saved.id);
          return {
            ...s,
            workouts: exists
              ? s.workouts.map((w) => (w.id === saved.id ? saved : w))
              : [saved, ...s.workouts],
          };
        });
      },
      rescheduleWorkout: async (fromDate, toDate, split) => {
        const moved = await runMutation(() =>
          api.post<WorkoutEntry>('/fitness/records/reschedule', {
            fromDate,
            toDate,
            muscleGroup: split.muscleGroup,
            category: split.category,
          })
        );
        update((s) => ({
          ...s,
          workouts: [moved, ...s.workouts],
        }));
      },
      addWorkout: async (workout) => {
        const created = await runMutation(() =>
          api.post<WorkoutEntry>('/fitness/records', workout)
        );
        update((s) => ({ ...s, workouts: [created, ...s.workouts] }));
      },
      updateWorkout: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<WorkoutEntry>(`/fitness/records/${id}`, patch)
        );
        update((s) => ({
          ...s,
          workouts: s.workouts.map((w) => (w.id === id ? updated : w)),
        }));
      },
      deleteWorkout: async (id) => {
        await runMutation(() => api.delete(`/fitness/records/${id}`));
        update((s) => ({
          ...s,
          workouts: s.workouts.filter((w) => w.id !== id),
        }));
      },
      toggleWorkout: async (id) => {
        const target = state.workouts.find((w) => w.id === id);
        if (!target) return;
        const updated = await runMutation(() =>
          api.patch<WorkoutEntry>(`/fitness/records/${id}`, {
            completed: !target.completed,
            status: !target.completed ? 'completed' : undefined,
          })
        );
        update((s) => ({
          ...s,
          workouts: s.workouts.map((w) => (w.id === id ? updated : w)),
        }));
      },
      setWeeklyWorkoutGoal: async (weeklyWorkoutGoal) => {
        const goal = Math.max(1, weeklyWorkoutGoal);
        await runMutation(() =>
          api.patch('/auth/preferences', { weeklyWorkoutGoal: goal })
        );
        update((s) => ({ ...s, weeklyWorkoutGoal: goal }));
      },

      // Notebook (debounced auto-save to backend on rapid typing)
      selectNotebookPage: (selectedNotebookPageId) =>
        update((s) => ({ ...s, selectedNotebookPageId })),
      addNotebookPage: async (title = 'Untitled') => {
        const today = state.selectedDate || getTodayISO();
        const created = await runMutation(() =>
          api.post<NotebookPage>('/notebook', {
            title,
            contentHtml: '',
            createdDate: today,
            updatedDate: today,
          })
        );
        update((s) => ({
          ...s,
          notebookPages: [created, ...s.notebookPages],
          selectedNotebookPageId: created.id,
        }));
        return created.id;
      },
      updateNotebookPage: async (id, patch) => {
        update((s) => ({
          ...s,
          notebookPages: s.notebookPages.map((p) =>
            p.id === id ? { ...p, ...patch } : p
          ),
        }));
        if (noteSaveTimers.current[id]) {
          window.clearTimeout(noteSaveTimers.current[id]);
        }
        noteSaveTimers.current[id] = window.setTimeout(() => {
          void runMutation(() =>
            api.patch(`/notebook/${id}`, {
              ...(patch.title !== undefined ? { title: patch.title } : {}),
              ...(patch.contentHtml !== undefined
                ? { contentHtml: patch.contentHtml }
                : {}),
              ...(patch.updatedAt !== undefined
                ? { updatedDate: patch.updatedAt }
                : {}),
            })
          );
        }, 350);
      },
      deleteNotebookPage: async (id) => {
        await runMutation(() => api.delete(`/notebook/${id}`));
        update((s) => {
          const remaining = s.notebookPages.filter((p) => p.id !== id);
          const nextSelected =
            s.selectedNotebookPageId === id
              ? remaining[0]?.id ?? ''
              : s.selectedNotebookPageId;
          return {
            ...s,
            notebookPages: remaining,
            selectedNotebookPageId: nextSelected,
          };
        });
      },

      // Money
      addExpense: async (expense) => {
        const created = await runMutation(() =>
          api.post<ExpenseEntry>('/money/expenses', expense)
        );
        update((s) => ({ ...s, expenses: [created, ...s.expenses] }));
      },
      updateExpense: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<ExpenseEntry>(`/money/expenses/${id}`, patch)
        );
        update((s) => ({
          ...s,
          expenses: s.expenses.map((e) => (e.id === id ? updated : e)),
        }));
      },
      deleteExpense: async (id) => {
        await runMutation(() => api.delete(`/money/expenses/${id}`));
        update((s) => ({
          ...s,
          expenses: s.expenses.filter((e) => e.id !== id),
        }));
      },
      addBill: async (bill) => {
        const created = await runMutation(() =>
          api.post<BillEntry>('/money/bills', bill)
        );
        update((s) => ({ ...s, bills: [...s.bills, created] }));
      },
      updateBill: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<BillEntry>(`/money/bills/${id}`, patch)
        );
        update((s) => ({
          ...s,
          bills: s.bills.map((b) => (b.id === id ? updated : b)),
        }));
      },
      deleteBill: async (id) => {
        await runMutation(() => api.delete(`/money/bills/${id}`));
        update((s) => ({ ...s, bills: s.bills.filter((b) => b.id !== id) }));
      },
      toggleBillPaid: async (id) => {
        const target = state.bills.find((b) => b.id === id);
        if (!target) return;
        const updated = await runMutation(() =>
          api.patch<BillEntry>(`/money/bills/${id}`, { paid: !target.paid })
        );
        update((s) => ({
          ...s,
          bills: s.bills.map((b) => (b.id === id ? updated : b)),
        }));
      },
      addIncome: async (income) => {
        const created = await runMutation(() =>
          api.post<IncomeEntry>('/money/incomes', income)
        );
        update((s) => ({ ...s, incomes: [created, ...s.incomes] }));
      },
      updateIncome: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<IncomeEntry>(`/money/incomes/${id}`, patch)
        );
        update((s) => ({
          ...s,
          incomes: s.incomes.map((i) => (i.id === id ? updated : i)),
        }));
      },
      deleteIncome: async (id) => {
        await runMutation(() => api.delete(`/money/incomes/${id}`));
        update((s) => ({
          ...s,
          incomes: s.incomes.filter((i) => i.id !== id),
        }));
      },

      // Rules
      addRule: async (rule) => {
        const created = await runMutation(() =>
          api.post<RuleEntry>('/rules', rule)
        );
        update((s) => ({ ...s, rules: [created, ...s.rules] }));
      },
      updateRule: async (id, patch) => {
        const updated = await runMutation(() =>
          api.patch<RuleEntry>(`/rules/${id}`, patch)
        );
        update((s) => ({
          ...s,
          rules: s.rules.map((r) => (r.id === id ? updated : r)),
        }));
      },
      deleteRule: async (id) => {
        await runMutation(() => api.delete(`/rules/${id}`));
        update((s) => ({ ...s, rules: s.rules.filter((r) => r.id !== id) }));
      },
      toggleRuleActive: async (id) => {
        const target = state.rules.find((r) => r.id === id);
        if (!target) return;
        const updated = await runMutation(() =>
          api.patch<RuleEntry>(`/rules/${id}`, { active: !target.active })
        );
        update((s) => ({
          ...s,
          rules: s.rules.map((r) => (r.id === id ? updated : r)),
        }));
      },

      // Analysis Weights
      setAnalysisWeights: async (analysisWeights) => {
        await runMutation(() =>
          api.patch('/auth/preferences', { analysisWeights })
        );
        update((s) => ({ ...s, analysisWeights }));
      },
    };
  }, [
    state,
    isDataLoading,
    syncStatus,
    apiError,
    migrationMessage,
    resolvedTheme,
    isAuthenticated,
    runMutation,
  ]);

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
