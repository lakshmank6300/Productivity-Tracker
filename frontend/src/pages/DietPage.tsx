import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Pencil,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import type {
  ActualFoodIntakeEntry,
  DietMealSlot,
  PlannedFoodItem,
  PlannedMeal,
} from '../types/tracker';
import {
  addDays,
  formatFullDayHeader,
  formatMonthDay,
  formatTime12h,
  formatWeekRange,
  formatWeekdayShort,
  getTodayISO,
  getWeekDays,
  parseISODate,
  uid,
} from '../utils/date';

const MEAL_SLOTS: { key: DietMealSlot; label: string; dot: string }[] = [
  { key: 'breakfast', label: 'Breakfast', dot: 'bg-[var(--accent-orange)]' },
  { key: 'lunch', label: 'Lunch', dot: 'bg-[var(--accent-green)]' },
  { key: 'dinner', label: 'Dinner', dot: 'bg-[var(--accent-purple)]' },
  { key: 'snacks', label: 'Snacks', dot: 'bg-[var(--accent-blue)]' },
];

export const DietPage: React.FC = () => {
  const {
    state,
    setSelectedDate,
    addPlannedMeal,
    updatePlannedMeal,
    deletePlannedMeal,
    copyLastWeekDiet,
    addActualFoodIntake,
    updateActualFoodIntake,
    deleteActualFoodIntake,
  } = useApp();

  const date = state.selectedDate;
  const weekDays = useMemo(() => getWeekDays(date), [date]);

  // Planned meal modal
  const [planModal, setPlanModal] = useState<{
    date: string;
    slot: DietMealSlot;
    editing?: PlannedMeal;
  } | null>(null);
  const [mealName, setMealName] = useState('');
  const [mealNotes, setMealNotes] = useState('');
  const [foodItems, setFoodItems] = useState<PlannedFoodItem[]>([]);
  const [newFoodName, setNewFoodName] = useState('');
  const [newFoodQty, setNewFoodQty] = useState('');

  // Copy last week confirmation
  const [copyConfirm, setCopyConfirm] = useState<{
    mode: 'week' | 'day';
    targetDate?: string;
  } | null>(null);
  const [copiedMsg, setCopiedMsg] = useState('');

  // "Actually Ate Today" form & edit state
  const [intakeFood, setIntakeFood] = useState('');
  const [intakeSlot, setIntakeSlot] = useState<DietMealSlot>('breakfast');
  const [intakeQty, setIntakeQty] = useState('');
  const [intakeTime, setIntakeTime] = useState('08:30');
  const [intakeNotes, setIntakeNotes] = useState('');
  const [intakeError, setIntakeError] = useState('');

  const [editIntake, setEditIntake] = useState<ActualFoodIntakeEntry | null>(null);
  const [deleteIntakeTarget, setDeleteIntakeTarget] =
    useState<ActualFoodIntakeEntry | null>(null);

  const openPlanModal = (
    targetDate: string,
    slot: DietMealSlot,
    editing?: PlannedMeal
  ) => {
    setPlanModal({ date: targetDate, slot, editing });
    if (editing) {
      setMealName(editing.mealName);
      setMealNotes(editing.notes || '');
      setFoodItems(editing.items.map((i) => ({ ...i })));
    } else {
      setMealName('');
      setMealNotes('');
      setFoodItems([]);
    }
    setNewFoodName('');
    setNewFoodQty('');
  };

  const addItemToDraft = () => {
    if (!newFoodName.trim()) return;
    setFoodItems((prev) => [
      ...prev,
      {
        id: uid('fi'),
        name: newFoodName.trim(),
        quantity: newFoodQty.trim() || undefined,
      },
    ]);
    setNewFoodName('');
    setNewFoodQty('');
  };

  const handleSavePlannedMeal = (e: React.FormEvent) => {
    e.preventDefault();
    if (!planModal) return;
    const pendingItems = [...foodItems];
    if (newFoodName.trim()) {
      pendingItems.push({
        id: uid('fi'),
        name: newFoodName.trim(),
        quantity: newFoodQty.trim() || undefined,
      });
    }
    const finalName = mealName.trim() || pendingItems[0]?.name;
    if (!finalName) return;

    const payload = {
      mealName: finalName,
      items:
        pendingItems.length > 0
          ? pendingItems
          : [{ id: uid('fi'), name: finalName }],
      notes: mealNotes.trim() || undefined,
    };

    if (planModal.editing) {
      updatePlannedMeal(planModal.date, planModal.slot, planModal.editing.id, payload);
    } else {
      addPlannedMeal(planModal.date, planModal.slot, payload);
    }
    setPlanModal(null);
  };

  const triggerCopyLastWeek = (mode: 'week' | 'day', targetDate?: string) => {
    const targets = mode === 'day' && targetDate ? [targetDate] : weekDays;
    const hasExisting = targets.some((d) => {
      const p = state.dietPlans[d];
      if (!p) return false;
      return (
        p.breakfast.length + p.lunch.length + p.dinner.length + p.snacks.length > 0
      );
    });
    if (hasExisting) {
      setCopyConfirm({ mode, targetDate });
    } else {
      copyLastWeekDiet(date, mode, targetDate);
      setCopiedMsg(mode === 'day' ? 'Copied day from last week!' : 'Copied last week’s plan!');
      window.setTimeout(() => setCopiedMsg(''), 2200);
    }
  };

  const handleAddIntake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!intakeFood.trim()) {
      setIntakeError('Enter the food item you consumed.');
      return;
    }
    addActualFoodIntake({
      date,
      mealType: intakeSlot,
      foodName: intakeFood.trim(),
      quantity: intakeQty.trim() || undefined,
      timeConsumed: intakeTime || '12:00',
      notes: intakeNotes.trim() || undefined,
    });
    setIntakeFood('');
    setIntakeQty('');
    setIntakeNotes('');
    setIntakeError('');
  };

  const handleSaveEditIntake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editIntake || !editIntake.foodName.trim()) return;
    updateActualFoodIntake(editIntake.id, {
      foodName: editIntake.foodName.trim(),
      mealType: editIntake.mealType,
      quantity: editIntake.quantity?.trim() || undefined,
      timeConsumed: editIntake.timeConsumed,
      notes: editIntake.notes?.trim() || undefined,
    });
    setEditIntake(null);
  };

  // Selected day planned vs actual comparison
  const selectedDayPlan = state.dietPlans[date] ?? {
    breakfast: [],
    lunch: [],
    dinner: [],
    snacks: [],
  };
  const selectedDayIntake = useMemo(
    () =>
      state.actualFoodIntake
        .filter((e) => e.date === date)
        .sort((a, b) => a.timeConsumed.localeCompare(b.timeConsumed)),
    [state.actualFoodIntake, date]
  );

  // Weekly Planned vs Actual meal slot adherence
  const weeklyComparison = useMemo(() => {
    let plannedSlots = 0;
    let followedSlots = 0;
    let totalActualEntries = 0;

    const perDay = weekDays.map((d) => {
      const plan = state.dietPlans[d];
      const intake = state.actualFoodIntake.filter((e) => e.date === d);
      totalActualEntries += intake.length;

      let dayPlanned = 0;
      let dayFollowed = 0;
      MEAL_SLOTS.forEach(({ key }) => {
        const hasPlanned = (plan?.[key]?.length || 0) > 0;
        const hasActual = intake.some((e) => e.mealType === key);
        if (hasPlanned) {
          dayPlanned++;
          plannedSlots++;
          if (hasActual) {
            dayFollowed++;
            followedSlots++;
          }
        }
      });

      return { date: d, dayPlanned, dayFollowed, actualCount: intake.length };
    });

    const adherencePct = plannedSlots
      ? Math.round((followedSlots / plannedSlots) * 100)
      : 0;

    return { perDay, plannedSlots, followedSlots, totalActualEntries, adherencePct };
  }, [weekDays, state.dietPlans, state.actualFoodIntake]);

  return (
    <div className="space-y-5">
      {/* Top Week & Date Selector */}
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
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
            aria-label="Jump to diet history date"
            className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          {copiedMsg && (
            <span className="text-xs font-medium text-[var(--accent-green-text)]">
              {copiedMsg}
            </span>
          )}
          <button
            type="button"
            onClick={() => triggerCopyLastWeek('week')}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <Copy size={13} />
            Copy last week
          </button>
        </div>
      </div>

      {/* Weekly Diet Planner (Mon - Sun, Planned Only) */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-semibold text-[var(--text-primary)]">
              Weekly diet planner
            </h1>
            <p className="text-xs text-[var(--text-secondary)]">
              Plan what you intend to eat — planned meals remain separate from actual food intake.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="rounded-full bg-[var(--bg-subtle)] px-3 py-1 font-medium tabular-nums text-[var(--text-primary)]">
              Weekly adherence: {weeklyComparison.adherencePct}% ({weeklyComparison.followedSlots}/
              {weeklyComparison.plannedSlots} slots)
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
          {weekDays.map((iso) => {
            const dayNum = parseISODate(iso).getDate();
            const plan = state.dietPlans[iso] ?? {
              breakfast: [],
              lunch: [],
              dinner: [],
              snacks: [],
            };
            const isSelected = iso === date;
            const dayComp = weeklyComparison.perDay.find((p) => p.date === iso);

            return (
              <div
                key={iso}
                onClick={() => setSelectedDate(iso)}
                className={`flex flex-col rounded-2xl border p-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[var(--text-primary)] bg-[var(--bg-card-elevated)]'
                    : 'border-[var(--border-subtle)] bg-[var(--bg-input)] hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="mb-2.5 flex items-center justify-between border-b border-[var(--border-subtle)] pb-1.5">
                  <div>
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      {formatWeekdayShort(iso)}
                    </span>{' '}
                    <span className="text-xs tabular-nums text-[var(--text-secondary)]">
                      {dayNum}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      triggerCopyLastWeek('day', iso);
                    }}
                    title="Copy this day from last week"
                    className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                  >
                    <Copy size={11} />
                  </button>
                </div>

                <div className="space-y-2 flex-1">
                  {MEAL_SLOTS.map(({ key, label }) => {
                    const meals = plan[key] || [];
                    return (
                      <div
                        key={key}
                        className="rounded-xl border border-[var(--border-subtle)]/70 bg-[var(--bg-card)] p-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[10px] font-medium uppercase tracking-wide text-[var(--text-muted)]">
                            {label}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openPlanModal(iso, key);
                            }}
                            aria-label={`Plan ${label} on ${iso}`}
                            className="rounded-full p-0.5 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            <Plus size={12} />
                          </button>
                        </div>

                        {meals.length === 0 ? (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openPlanModal(iso, key);
                            }}
                            className="mt-1 text-[11px] text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                          >
                            + Plan meal
                          </button>
                        ) : (
                          <div className="mt-1 space-y-1">
                            {meals.map((m) => (
                              <div
                                key={m.id}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openPlanModal(iso, key, m);
                                }}
                                className="group rounded-lg bg-[var(--bg-input)] px-2 py-1 hover:bg-[var(--bg-subtle)]"
                              >
                                <div className="flex items-center justify-between gap-1">
                                  <span className="truncate text-xs font-medium text-[var(--text-primary)]">
                                    {m.mealName}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      deletePlannedMeal(iso, key, m.id);
                                    }}
                                    aria-label={`Remove ${m.mealName}`}
                                    className="opacity-0 group-hover:opacity-100 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                                  >
                                    <Trash2 size={11} />
                                  </button>
                                </div>
                                {m.items.length > 0 && (
                                  <p className="truncate text-[10px] text-[var(--text-secondary)]">
                                    {m.items.map((it) => it.name).join(', ')}
                                  </p>
                                )}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {dayComp && (
                  <div className="mt-2 pt-1.5 border-t border-[var(--border-subtle)]/60 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
                    <span>Logs: {dayComp.actualCount}</span>
                    <span>
                      {dayComp.dayFollowed}/{dayComp.dayPlanned} slots
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Card>

      {/* Planned vs Actual Comparison for Selected Day */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-[var(--text-primary)]">
              Planned vs Actual · {formatFullDayHeader(date)}
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Compare your meal plan with what you actually logged on this date
            </p>
          </div>
          <span className="text-xs font-medium text-[var(--text-secondary)]">
            {selectedDayIntake.length} actual food item{selectedDayIntake.length === 1 ? '' : 's'} logged
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4">
          {MEAL_SLOTS.map(({ key, label, dot }) => {
            const planned = selectedDayPlan[key] || [];
            const actual = selectedDayIntake.filter((e) => e.mealType === key);
            const matched = planned.length > 0 && actual.length > 0;
            const skippedPlan = planned.length > 0 && actual.length === 0;
            const unplannedExtra = planned.length === 0 && actual.length > 0;

            return (
              <div
                key={key}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-2 text-xs font-semibold text-[var(--text-primary)]">
                    <span className={`h-2 w-2 rounded-full ${dot}`} />
                    {label}
                  </span>
                  {matched && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--accent-green-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-green-text)]">
                      <CheckCircle2 size={10} /> Logged
                    </span>
                  )}
                  {skippedPlan && (
                    <span className="rounded-full bg-[var(--accent-orange-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-orange-text)]">
                      Not logged
                    </span>
                  )}
                  {unplannedExtra && (
                    <span className="rounded-full bg-[var(--accent-blue-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-blue-text)]">
                      Unplanned
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Planned
                  </div>
                  {planned.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">Nothing planned</p>
                  ) : (
                    planned.map((m) => (
                      <div key={m.id} className="mt-1 text-xs text-[var(--text-secondary)]">
                        <span className="font-medium text-[var(--text-primary)]">
                          {m.mealName}
                        </span>
                        {m.items.length > 0 && (
                          <span className="block text-[11px]">
                            {m.items
                              .map((i) =>
                                i.quantity ? `${i.quantity} ${i.name}` : i.name
                              )
                              .join(', ')}
                          </span>
                        )}
                      </div>
                    ))
                  )}
                </div>

                <div className="border-t border-[var(--border-subtle)] pt-2">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Actually ate
                  </div>
                  {actual.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No intake recorded</p>
                  ) : (
                    <ul className="mt-1 space-y-1">
                      {actual.map((a) => (
                        <li key={a.id} className="text-xs text-[var(--text-primary)]">
                          • {a.quantity ? `${a.quantity} ` : ''}
                          {a.foodName}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* D. "Actually Ate Today" Dedicated Intake Logger */}
      <Card>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-2xl bg-[var(--accent-green-soft)] text-[var(--accent-green-text)]">
              <Utensils size={17} />
            </div>
            <div>
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Actually Ate Today
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Log actual food consumed on {formatMonthDay(date)} — Diet analytics use these records only.
              </p>
            </div>
          </div>
          <div className="w-40 hidden sm:block">
            <ProgressBar
              value={
                (new Set(selectedDayIntake.map((i) => i.mealType)).size / 4) * 100
              }
              color="green"
            />
          </div>
        </div>

        {/* Add Food Intake Form */}
        <form
          onSubmit={handleAddIntake}
          className="mb-5 grid grid-cols-1 gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5 sm:grid-cols-12"
        >
          <div className="sm:col-span-4">
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
              Food name
            </label>
            <input
              type="text"
              value={intakeFood}
              onChange={(e) => {
                setIntakeFood(e.target.value);
                if (intakeError) setIntakeError('');
              }}
              placeholder="e.g. Idlis, Dal, Banana..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
              Meal type
            </label>
            <select
              value={intakeSlot}
              onChange={(e) => setIntakeSlot(e.target.value as DietMealSlot)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
            >
              {MEAL_SLOTS.map((m) => (
                <option key={m.key} value={m.key}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
              Quantity
            </label>
            <input
              type="text"
              value={intakeQty}
              onChange={(e) => setIntakeQty(e.target.value)}
              placeholder="e.g. 3 pcs, 1 cup"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
              Time consumed
            </label>
            <input
              type="time"
              value={intakeTime}
              onChange={(e) => setIntakeTime(e.target.value)}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              className="w-full rounded-xl bg-[var(--pill-active-bg)] py-2 text-sm font-medium text-[var(--pill-active-text)] hover:opacity-90 cursor-pointer"
            >
              + Log food
            </button>
          </div>
          <div className="sm:col-span-12">
            <input
              type="text"
              value={intakeNotes}
              onChange={(e) => setIntakeNotes(e.target.value)}
              placeholder="Optional notes (e.g. homemade, low oil, extra protein...)"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs text-[var(--text-primary)] outline-none"
            />
          </div>
          {intakeError && (
            <p className="sm:col-span-12 text-xs text-rose-500">{intakeError}</p>
          )}
        </form>

        {/* Grouped Food Logs */}
        {selectedDayIntake.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-[var(--border-subtle)] py-10 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No food consumption logged for {formatMonthDay(date)} yet.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {MEAL_SLOTS.map(({ key, label, dot }) => {
              const items = selectedDayIntake.filter((e) => e.mealType === key);
              return (
                <div
                  key={key}
                  className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-3.5"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
                      <span className={`h-2 w-2 rounded-full ${dot}`} />
                      {label}
                    </span>
                    <span className="rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                      {items.length}
                    </span>
                  </div>

                  {items.length === 0 ? (
                    <p className="py-2 text-xs text-[var(--text-muted)]">
                      No {label.toLowerCase()} items logged.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {items.map((entry) => (
                        <div
                          key={entry.id}
                          className="group flex items-start justify-between gap-2 rounded-xl bg-[var(--bg-card)] px-3 py-2"
                        >
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--text-primary)]">
                              {entry.quantity ? `${entry.quantity} ` : ''}
                              {entry.foodName}
                            </p>
                            <p className="text-[11px] text-[var(--text-secondary)]">
                              {formatTime12h(entry.timeConsumed)}
                              {entry.notes ? ` · ${entry.notes}` : ''}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 opacity-70 group-hover:opacity-100">
                            <button
                              type="button"
                              onClick={() => setEditIntake({ ...entry })}
                              aria-label={`Edit ${entry.foodName}`}
                              className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                            >
                              <Pencil size={12} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteIntakeTarget(entry)}
                              aria-label={`Delete ${entry.foodName}`}
                              className="rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Plan Meal Modal */}
      <Modal
        open={Boolean(planModal)}
        onClose={() => setPlanModal(null)}
        title={
          planModal
            ? `${planModal.editing ? 'Edit' : 'Plan'} ${planModal.slot} · ${formatMonthDay(planModal.date)}`
            : 'Plan meal'
        }
      >
        <form onSubmit={handleSavePlannedMeal} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Meal name
            </label>
            <input
              type="text"
              value={mealName}
              onChange={(e) => setMealName(e.target.value)}
              placeholder="e.g. South Indian Breakfast"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
            />
          </div>

          {/* Multiple food items inside meal */}
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Food items
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newFoodName}
                onChange={(e) => setNewFoodName(e.target.value)}
                placeholder="Food item (e.g. Idli)"
                className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-sm text-[var(--text-primary)] outline-none"
              />
              <input
                type="text"
                value={newFoodQty}
                onChange={(e) => setNewFoodQty(e.target.value)}
                placeholder="Qty"
                className="w-24 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-1.5 text-sm text-[var(--text-primary)] outline-none"
              />
              <button
                type="button"
                onClick={addItemToDraft}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                Add
              </button>
            </div>

            {foodItems.length > 0 && (
              <div className="mt-2 space-y-1.5">
                {foodItems.map((fi) => (
                  <div
                    key={fi.id}
                    className="flex items-center justify-between rounded-xl bg-[var(--bg-input)] px-3 py-1.5 text-xs"
                  >
                    <span className="text-[var(--text-primary)]">
                      {fi.quantity ? `${fi.quantity} ` : ''}
                      {fi.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFoodItems((prev) => prev.filter((x) => x.id !== fi.id))
                      }
                      className="text-rose-500 cursor-pointer"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Notes (optional)
            </label>
            <input
              type="text"
              value={mealNotes}
              onChange={(e) => setMealNotes(e.target.value)}
              placeholder="Prep instructions or portion notes..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlanModal(null)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Save planned meal
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Actual Intake Modal */}
      <Modal
        open={Boolean(editIntake)}
        onClose={() => setEditIntake(null)}
        title="Edit food intake"
        maxWidth="max-w-sm"
      >
        {editIntake && (
          <form onSubmit={handleSaveEditIntake} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Food name
              </label>
              <input
                type="text"
                value={editIntake.foodName}
                onChange={(e) =>
                  setEditIntake({ ...editIntake, foodName: e.target.value })
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Meal type
                </label>
                <select
                  value={editIntake.mealType}
                  onChange={(e) =>
                    setEditIntake({
                      ...editIntake,
                      mealType: e.target.value as DietMealSlot,
                    })
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
                >
                  {MEAL_SLOTS.map((m) => (
                    <option key={m.key} value={m.key}>
                      {m.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Time
                </label>
                <input
                  type="time"
                  value={editIntake.timeConsumed}
                  onChange={(e) =>
                    setEditIntake({ ...editIntake, timeConsumed: e.target.value })
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-2.5 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Quantity
              </label>
              <input
                type="text"
                value={editIntake.quantity || ''}
                onChange={(e) =>
                  setEditIntake({ ...editIntake, quantity: e.target.value })
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Notes
              </label>
              <input
                type="text"
                value={editIntake.notes || ''}
                onChange={(e) =>
                  setEditIntake({ ...editIntake, notes: e.target.value })
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditIntake(null)}
                className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
              >
                Save
              </button>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(copyConfirm)}
        title="Overwrite planned meals?"
        message="Some days already have planned meals. Copying last week's planned meals will replace those plans (actual food intake logs will never be overwritten)."
        confirmLabel="Overwrite plan"
        onConfirm={() => {
          if (copyConfirm) {
            copyLastWeekDiet(date, copyConfirm.mode, copyConfirm.targetDate);
            setCopiedMsg('Copied planned meals from last week!');
            window.setTimeout(() => setCopiedMsg(''), 2200);
          }
        }}
        onCancel={() => setCopyConfirm(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteIntakeTarget)}
        title="Delete food entry"
        message={`Remove "${deleteIntakeTarget?.foodName}" from your food log?`}
        onConfirm={() =>
          deleteIntakeTarget && deleteActualFoodIntake(deleteIntakeTarget.id)
        }
        onCancel={() => setDeleteIntakeTarget(null)}
      />
    </div>
  );
};
