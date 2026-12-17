export type ThemeMode = 'light' | 'dark' | 'system';
export type LanguageCode = 'EN' | 'ES' | 'FR';

export type NavSection =
  | 'today'
  | 'work'
  | 'calendar'
  | 'groceries'
  | 'diet'
  | 'self-care'
  | 'fitness'
  | 'notebook'
  | 'money'
  | 'rules'
  | 'analysis';

export type Priority = 'high' | 'medium' | 'low';

export interface WorkTask {
  id: string;
  title: string;
  description?: string;
  completed: boolean;
  priority: Priority;
  category: string;
  dueDate: string; // YYYY-MM-DD
  durationMinutes?: number;
  isCarriedOver?: boolean;
  createdAt?: string;
}

export interface ScheduleItem {
  id: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM 24h
  title: string;
  description?: string;
  completed: boolean;
}

export interface DailyTrackerItem {
  id: string;
  name: string;
  completedDates: Record<string, boolean>;
}

export type MoodValue = 'low' | 'okay' | 'good' | 'happy' | 'great';

export interface DayMeta {
  title?: string;
  waterGlasses: number;
  waterGoal: number;
  mood?: MoodValue;
  steps?: number;
  selfCareDayTitle?: string;
}

export interface ReminderItem {
  id: string;
  title: string;
  date?: string;
  completed: boolean;
}

export interface HabitItem {
  id: string;
  name: string;
  frequency: string;
  completedDates: Record<string, boolean>;
}

export type EventColor = 'blue' | 'purple' | 'green' | 'orange' | 'pink';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time?: string;
  description?: string;
  color: EventColor;
  highlight?: boolean;
}

export interface GroceryItem {
  id: string;
  name: string;
  quantity: string;
  unit?: string;
  price?: number;
  completed: boolean; // purchased status
  purchaseDate?: string; // YYYY-MM-DD
  purchaseId?: string; // links to ExpenseEntry.purchaseId
}

export interface GroceryList {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  items: GroceryItem[];
}

export type DietMealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snacks';

export interface PlannedFoodItem {
  id: string;
  name: string;
  quantity?: string;
  notes?: string;
}

export interface PlannedMeal {
  id: string;
  mealName: string;
  items: PlannedFoodItem[];
  notes?: string;
}

export type DayDietPlan = {
  breakfast: PlannedMeal[];
  lunch: PlannedMeal[];
  dinner: PlannedMeal[];
  snacks: PlannedMeal[];
};

export interface ActualFoodIntakeEntry {
  id: string;
  date: string; // YYYY-MM-DD
  mealType: DietMealSlot;
  foodName: string;
  quantity?: string;
  timeConsumed: string; // HH:MM
  notes?: string;
  calories?: number;
  proteinG?: number;
  carbsG?: number;
  fatsG?: number;
}

// Legacy compatibility for v1 migration
export type MealSlot = 'breakfast' | 'lunch' | 'dinner';
export interface DayMeals {
  breakfast?: { title: string; notes?: string };
  lunch?: { title: string; notes?: string };
  dinner?: { title: string; notes?: string };
}

export type RoutineGroup = 'morning-skin' | 'night-skin' | 'hair';
export type SelfCareAccent = 'orange' | 'purple' | 'pink' | 'blue' | 'green';

export interface SelfCareCategory {
  id: string;
  name: string;
  accent: SelfCareAccent;
  isDefault?: boolean;
}

export interface SelfCareStep {
  id: string;
  categoryId: string;
  group?: RoutineGroup; // kept optional for v1 migration
  name: string;
  description?: string;
  productTag?: string;
  assignedWeekdays: number[]; // 0=Sun..6=Sat
  completedDates: Record<string, boolean>;
}

export interface SelfCareProduct {
  id: string;
  name: string;
  brand?: string;
  category: string; // supports default + custom categories
  notes?: string;
  usageCount: number;
  lastUsedDate?: string;
  reminder?: string;
}

export type WeekdayIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6;
export type WorkoutCategory = 'Strength' | 'Cardio' | 'Yoga' | 'HIIT' | 'Sports';
export type ExerciseRecurrenceType = 'daily' | 'weekly' | 'custom-days';

export interface FitnessDaySplit {
  weekday: WeekdayIndex;
  muscleGroup: string;
  category: WorkoutCategory;
  isRestDay: boolean;
}

export interface RoutineExercise {
  id: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  weight?: string;
  restSeconds?: number;
  notes?: string;
  order: number;
  recurrenceType: ExerciseRecurrenceType;
  weekdays: WeekdayIndex[];
  intervalWeeks: number; // 1 = every week, 2 = alternate weeks, etc.
  intervalDays?: number; // used when recurrenceType === 'custom-days'
  anchorDate: string; // YYYY-MM-DD fixed start date for interval calculation
}

export interface CompletedExerciseSnapshot {
  exerciseId: string;
  name: string;
  muscleGroup: string;
  sets: number;
  reps: string;
  weight?: string;
  completed: boolean;
}

export interface WorkoutEntry {
  id: string;
  date: string; // YYYY-MM-DD
  activity: string;
  muscleGroup?: string;
  category: WorkoutCategory;
  time: string; // HH:MM
  durationMinutes: number;
  notes?: string;
  completed: boolean;
  status?: 'completed' | 'skipped' | 'missed' | 'rescheduled';
  rescheduledFrom?: string;
  exercisesSnapshot?: CompletedExerciseSnapshot[];
}

export interface NotebookPage {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  contentHtml: string;
}

export type ExpenseCategory =
  | 'Groceries'
  | 'Rent'
  | 'Gas'
  | 'Bills & subscriptions'
  | 'Loans & credit cards'
  | 'Fun & entertainment'
  | 'Clothes'
  | 'Other';

export interface ExpenseEntry {
  id: string;
  amount: number;
  description?: string;
  date: string; // YYYY-MM-DD
  category: ExpenseCategory;
  source?: 'manual' | 'grocery';
  purchaseId?: string;
  groceryListId?: string;
  groceryItemId?: string;
}

export interface BillEntry {
  id: string;
  name: string;
  amount: number;
  dueDate: string;
  paid: boolean;
}

export interface IncomeEntry {
  id: string;
  source: string;
  amount: number;
  date: string;
}

export type RuleCategory =
  | 'Morning'
  | 'Focus & Work'
  | 'Health & Fitness'
  | 'Money'
  | 'Mindset';

export interface RuleEntry {
  id: string;
  title: string;
  description?: string;
  category: RuleCategory;
  active: boolean;
}

export interface AnalysisWeights {
  work: number;
  fitness: number;
  selfCare: number;
  diet: number;
  habits: number;
}

export interface AppState {
  version?: number;
  selectedDate: string;
  theme: ThemeMode;
  language: LanguageCode;
  currencySymbol: '₹' | '$';
  workTasks: WorkTask[];
  scheduleItems: ScheduleItem[];
  trackers: DailyTrackerItem[];
  dayMeta: Record<string, DayMeta>;
  reminders: ReminderItem[];
  habits: HabitItem[];
  calendarEvents: CalendarEvent[];
  groceryLists: GroceryList[];
  selectedGroceryListId: string;
  mealPlans?: Record<string, DayMeals>; // legacy read-only migration
  dietPlans: Record<string, DayDietPlan>; // YYYY-MM-DD -> DayDietPlan
  actualFoodIntake: ActualFoodIntakeEntry[];
  selfCareCategories: SelfCareCategory[];
  selfCareSteps: SelfCareStep[];
  selfCareProducts: SelfCareProduct[];
  fitnessSplits: FitnessDaySplit[];
  routineExercises: RoutineExercise[];
  workouts: WorkoutEntry[];
  weeklyWorkoutGoal: number;
  notebookPages: NotebookPage[];
  selectedNotebookPageId: string;
  expenses: ExpenseEntry[];
  bills: BillEntry[];
  incomes: IncomeEntry[];
  rules: RuleEntry[];
  analysisWeights: AnalysisWeights;
}
