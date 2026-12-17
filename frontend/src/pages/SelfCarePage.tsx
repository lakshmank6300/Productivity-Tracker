import React, { useMemo, useState } from 'react';
import {
  Bell,
  Copy,
  Moon,
  Pencil,
  Plus,
  Sparkles,
  Sun,
  Tag,
  Trash2,
} from 'lucide-react';
import { Card } from '../components/ui/Card';
import { CheckCircle } from '../components/ui/CheckCircle';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { WeekDateSelector } from '../components/ui/WeekDateSelector';
import { useApp } from '../context/AppContext';
import type {
  SelfCareAccent,
  SelfCareProduct,
  SelfCareStep,
} from '../types/tracker';
import { formatFullDayHeader, formatMonthDay, parseISODate } from '../utils/date';

const WEEKDAY_BUTTONS: { day: number; short: string; long: string }[] = [
  { day: 1, short: 'Mon', long: 'Monday' },
  { day: 2, short: 'Tue', long: 'Tuesday' },
  { day: 3, short: 'Wed', long: 'Wednesday' },
  { day: 4, short: 'Thu', long: 'Thursday' },
  { day: 5, short: 'Fri', long: 'Friday' },
  { day: 6, short: 'Sat', long: 'Saturday' },
  { day: 0, short: 'Sun', long: 'Sunday' },
];

const DEFAULT_PRODUCT_CATEGORIES = [
  'Cleanser',
  'Treatment',
  'Moisturizer',
  'SPF',
  'Hair',
  'Body',
];

function getCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes('morning')) return <Sun size={16} />;
  if (lower.includes('night')) return <Moon size={16} />;
  if (lower.includes('hair')) return <Sparkles size={16} />;
  return <Tag size={15} />;
}

export const SelfCarePage: React.FC = () => {
  const {
    state,
    setSelectedDate,
    updateDayMeta,
    addSelfCareCategory,
    renameSelfCareCategory,
    deleteSelfCareCategory,
    addSelfCareStep,
    updateSelfCareStep,
    deleteSelfCareStep,
    toggleSelfCareStepDate,
    copySelfCareDayRoutine,
    addSelfCareProduct,
    updateSelfCareProduct,
    deleteSelfCareProduct,
    logProductUsed,
  } = useApp();

  const [tab, setTab] = useState<'routine' | 'products'>('routine');
  const date = state.selectedDate;
  const weekday = parseISODate(date).getDay();
  const dayTitle = state.dayMeta[date]?.selfCareDayTitle || 'Daily self-care';

  // Rename day modal
  const [renameOpen, setRenameOpen] = useState(false);
  const [renameInput, setRenameInput] = useState(dayTitle);

  // Copy routine modal
  const [copyOpen, setCopyOpen] = useState(false);
  const [copyFromWeekday, setCopyFromWeekday] = useState<number>(weekday === 0 ? 1 : 0);

  // Manage custom categories modal
  const [manageCatsOpen, setManageCatsOpen] = useState(false);
  const [catRenameId, setCatRenameId] = useState<string | null>(null);
  const [catRenameVal, setCatRenameVal] = useState('');

  // Step modal (add / edit) with inline custom category creator
  const [stepModalOpen, setStepModalOpen] = useState(false);
  const [editingStep, setEditingStep] = useState<SelfCareStep | null>(null);
  const [stepCategoryId, setStepCategoryId] = useState(
    state.selfCareCategories[0]?.id || 'cat-morning-skin'
  );
  const [catSearchInput, setCatSearchInput] = useState('');
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [stepName, setStepName] = useState('');
  const [stepDesc, setStepDesc] = useState('');
  const [stepTag, setStepTag] = useState('Treatment');
  const [stepWeekdays, setStepWeekdays] = useState<number[]>([weekday]);
  const [deleteStepTarget, setDeleteStepTarget] = useState<SelfCareStep | null>(null);

  // Products state with inline custom category creator
  const [prodFilter, setProdFilter] = useState<string>('All');
  const [prodModalOpen, setProdModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<SelfCareProduct | null>(null);
  const [prodName, setProdName] = useState('');
  const [prodBrand, setProdBrand] = useState('');
  const [prodCategory, setProdCategory] = useState('Cleanser');
  const [prodCatQuery, setProdCatQuery] = useState('Cleanser');
  const [prodCatOpen, setProdCatOpen] = useState(false);
  const [prodNotes, setProdNotes] = useState('');
  const [prodReminder, setProdReminder] = useState('');
  const [deleteProdTarget, setDeleteProdTarget] = useState<SelfCareProduct | null>(null);

  // Steps active on this specific weekday
  const daySteps = useMemo(
    () => state.selfCareSteps.filter((st) => st.assignedWeekdays.includes(weekday)),
    [state.selfCareSteps, weekday]
  );

  const dayDone = daySteps.filter((st) => Boolean(st.completedDates[date])).length;
  const dayPct = daySteps.length ? Math.round((dayDone / daySteps.length) * 100) : 0;

  // Categories that have steps on this day OR are default categories
  const visibleCategoryCards = useMemo(() => {
    return state.selfCareCategories.filter(
      (cat) =>
        cat.isDefault ||
        daySteps.some((st) => st.categoryId === cat.id)
    );
  }, [state.selfCareCategories, daySteps]);

  const allProductCategories = useMemo(() => {
    const set = new Set<string>(DEFAULT_PRODUCT_CATEGORIES);
    state.selfCareCategories.forEach((c) => set.add(c.name));
    state.selfCareProducts.forEach((p) => {
      if (p.category) set.add(p.category);
    });
    return Array.from(set);
  }, [state.selfCareCategories, state.selfCareProducts]);

  const openAddStep = (categoryId?: string) => {
    const targetCat =
      state.selfCareCategories.find((c) => c.id === categoryId) ??
      state.selfCareCategories[0];
    setEditingStep(null);
    setStepCategoryId(targetCat?.id || 'cat-morning-skin');
    setCatSearchInput(targetCat?.name || 'Morning Skin');
    setCatDropdownOpen(false);
    setStepName('');
    setStepDesc('');
    setStepTag(targetCat?.name.toLowerCase().includes('hair') ? 'Hair' : 'Treatment');
    // Day-specific by default: ONLY current weekday!
    setStepWeekdays([weekday]);
    setStepModalOpen(true);
  };

  const openEditStep = (step: SelfCareStep) => {
    const cat = state.selfCareCategories.find((c) => c.id === step.categoryId);
    setEditingStep(step);
    setStepCategoryId(step.categoryId);
    setCatSearchInput(cat?.name || '');
    setCatDropdownOpen(false);
    setStepName(step.name);
    setStepDesc(step.description || '');
    setStepTag(step.productTag || 'Treatment');
    setStepWeekdays([...step.assignedWeekdays]);
    setStepModalOpen(true);
  };

  const toggleStepWeekday = (wd: number) => {
    setStepWeekdays((prev) =>
      prev.includes(wd)
        ? prev.length > 1
          ? prev.filter((x) => x !== wd)
          : prev
        : [...prev, wd]
    );
  };

  const handleSaveStep = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!stepName.trim()) return;

    // If user typed a new category without clicking "+ Create", ensure we resolve/create it safely
    let finalCatId = stepCategoryId;
    const typed = catSearchInput.trim();
    if (typed) {
      const matched = state.selfCareCategories.find(
        (c) => c.name.toLowerCase() === typed.toLowerCase()
      );
      if (matched) {
        finalCatId = matched.id;
      } else {
        const created = await addSelfCareCategory(typed, 'blue');
        finalCatId = created.id;
      }
    }

    if (editingStep) {
      await updateSelfCareStep(editingStep.id, {
        categoryId: finalCatId,
        name: stepName.trim(),
        description: stepDesc.trim() || undefined,
        productTag: stepTag.trim() || undefined,
        assignedWeekdays: stepWeekdays,
      });
    } else {
      await addSelfCareStep({
        categoryId: finalCatId,
        name: stepName.trim(),
        description: stepDesc.trim() || undefined,
        productTag: stepTag.trim() || undefined,
        assignedWeekdays: stepWeekdays,
      });
    }
    setStepModalOpen(false);
  };

  const openAddProduct = () => {
    setEditingProduct(null);
    setProdName('');
    setProdBrand('');
    setProdCategory('Cleanser');
    setProdCatQuery('Cleanser');
    setProdCatOpen(false);
    setProdNotes('');
    setProdReminder('');
    setProdModalOpen(true);
  };

  const openEditProduct = (p: SelfCareProduct) => {
    setEditingProduct(p);
    setProdName(p.name);
    setProdBrand(p.brand || '');
    setProdCategory(p.category);
    setProdCatQuery(p.category);
    setProdCatOpen(false);
    setProdNotes(p.notes || '');
    setProdReminder(p.reminder || '');
    setProdModalOpen(true);
  };

  const handleSaveProduct = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prodName.trim()) return;
    const finalCat = prodCatQuery.trim() || prodCategory || 'Cleanser';
    if (
      !allProductCategories.some(
        (c) => c.toLowerCase() === finalCat.toLowerCase()
      )
    ) {
      addSelfCareCategory(finalCat, 'pink');
    }

    if (editingProduct) {
      updateSelfCareProduct(editingProduct.id, {
        name: prodName.trim(),
        brand: prodBrand.trim() || undefined,
        category: finalCat,
        notes: prodNotes.trim() || undefined,
        reminder: prodReminder.trim() || undefined,
      });
    } else {
      addSelfCareProduct({
        name: prodName.trim(),
        brand: prodBrand.trim() || undefined,
        category: finalCat,
        notes: prodNotes.trim() || undefined,
        usageCount: 0,
        reminder: prodReminder.trim() || undefined,
      });
    }
    setProdModalOpen(false);
  };

  const filteredProducts =
    prodFilter === 'All'
      ? state.selfCareProducts
      : state.selfCareProducts.filter((p) => p.category === prodFilter);

  const matchingStepCats = state.selfCareCategories.filter((c) =>
    c.name.toLowerCase().includes(catSearchInput.trim().toLowerCase())
  );
  const exactStepCatMatch = state.selfCareCategories.some(
    (c) => c.name.toLowerCase() === catSearchInput.trim().toLowerCase()
  );

  const matchingProdCats = allProductCategories.filter((c) =>
    c.toLowerCase().includes(prodCatQuery.trim().toLowerCase())
  );
  const exactProdCatMatch = allProductCategories.some(
    (c) => c.toLowerCase() === prodCatQuery.trim().toLowerCase()
  );

  return (
    <div className="space-y-5">
      {/* Sub-navigation toggle */}
      <div className="flex justify-center">
        <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setTab('routine')}
            className={`rounded-full px-5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              tab === 'routine'
                ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Routine
          </button>
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`rounded-full px-5 py-1.5 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              tab === 'products'
                ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            Products
          </button>
        </div>
      </div>

      {tab === 'routine' ? (
        <>
          {/* Day header + Completion % + Actions */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-3">
                <h1 className="text-2xl font-bold text-[var(--text-primary)]">
                  {formatFullDayHeader(date)}
                </h1>
                <span className="rounded-full bg-[var(--accent-pink-soft)] px-3 py-1 text-xs font-semibold tabular-nums text-[var(--accent-pink-text)]">
                  {dayPct}% ({dayDone}/{daySteps.length})
                </span>
              </div>
              <p className="text-sm text-[var(--text-secondary)]">{dayTitle}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setCopyFromWeekday(weekday === 0 ? 1 : 0);
                  setCopyOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Copy size={12} /> Copy day routine
              </button>
              <button
                type="button"
                onClick={() => setManageCatsOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Tag size={12} /> Categories
              </button>
              <button
                type="button"
                onClick={() => {
                  setRenameInput(dayTitle);
                  setRenameOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Pencil size={12} /> Rename day
              </button>
              <button
                type="button"
                onClick={() => openAddStep()}
                className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
              >
                <Plus size={13} /> Add step
              </button>
            </div>
          </div>

          <WeekDateSelector
            selectedDate={date}
            onSelectDate={setSelectedDate}
            getDaySubtitle={(iso) => {
              const wd = parseISODate(iso).getDay();
              const count = state.selfCareSteps.filter((s) =>
                s.assignedWeekdays.includes(wd)
              ).length;
              return state.dayMeta[iso]?.selfCareDayTitle || `${count} steps`;
            }}
          />

          {/* Day-Specific Routine Category Cards */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {visibleCategoryCards.map((cat) => {
              const steps = daySteps.filter((s) => s.categoryId === cat.id);
              const done = steps.filter((s) => Boolean(s.completedDates[date])).length;
              const pct = steps.length ? Math.round((done / steps.length) * 100) : 0;

              return (
                <Card key={cat.id} className="flex flex-col justify-between">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-[var(--text-secondary)]">
                          {getCategoryIcon(cat.name)}
                        </span>
                        <h2 className="text-base font-semibold text-[var(--text-primary)]">
                          {cat.name}
                        </h2>
                      </div>
                      <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold tabular-nums text-[var(--text-primary)]">
                        {done}/{steps.length}
                      </span>
                    </div>
                    <ProgressBar value={pct} color={cat.accent} className="mb-4" />

                    {steps.length === 0 ? (
                      <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                        No {cat.name.toLowerCase()} steps scheduled for this weekday.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {steps.map((step) => {
                          const checked = Boolean(step.completedDates[date]);
                          return (
                            <div
                              key={step.id}
                              className="group flex items-start justify-between gap-2 rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--bg-input)] p-2.5"
                            >
                              <div className="flex items-start gap-2.5 min-w-0">
                                <div className="pt-0.5">
                                  <CheckCircle
                                    size="sm"
                                    accent={cat.accent}
                                    checked={checked}
                                    onChange={() => toggleSelfCareStepDate(step.id, date)}
                                    label={`Toggle ${step.name}`}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p
                                    className={`text-sm font-medium leading-snug ${
                                      checked
                                        ? 'text-[var(--text-muted)] line-through'
                                        : 'text-[var(--text-primary)]'
                                    }`}
                                  >
                                    {step.name}
                                  </p>
                                  {step.description && (
                                    <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                                      {step.description}
                                    </p>
                                  )}
                                  <div className="mt-1 flex flex-wrap items-center gap-1">
                                    {step.productTag && (
                                      <span className="inline-block rounded-full bg-[var(--bg-card)] px-2 py-0.5 text-[10px] font-medium text-[var(--text-secondary)]">
                                        {step.productTag}
                                      </span>
                                    )}
                                    {step.assignedWeekdays.length < 7 && (
                                      <span className="inline-block rounded-full bg-[var(--bg-subtle)] px-2 py-0.5 text-[10px] text-[var(--text-muted)]">
                                        {step.assignedWeekdays.length === 1
                                          ? `${WEEKDAY_BUTTONS.find((w) => w.day === step.assignedWeekdays[0])?.short} only`
                                          : `${step.assignedWeekdays.length} days/wk`}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="flex shrink-0 items-center gap-0.5 opacity-60 group-hover:opacity-100">
                                <button
                                  type="button"
                                  onClick={() => openEditStep(step)}
                                  aria-label={`Edit ${step.name}`}
                                  className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                                >
                                  <Pencil size={12} />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteStepTarget(step)}
                                  aria-label={`Delete ${step.name}`}
                                  className="rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                                >
                                  <Trash2 size={12} />
                                </button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => openAddStep(cat.id)}
                    className="mt-4 flex w-full items-center justify-center gap-1.5 rounded-full border border-dashed border-[var(--border-strong)] py-2 text-xs font-medium text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                  >
                    <Plus size={13} /> Add step
                  </button>
                </Card>
              );
            })}
          </div>
        </>
      ) : (
        /* Products Subsection */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {['All', ...allProductCategories].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setProdFilter(cat)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    prodFilter === cat
                      ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                      : 'border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={openAddProduct}
              className="inline-flex items-center gap-1.5 rounded-full bg-[var(--pill-active-bg)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              <Plus size={15} /> Add product
            </button>
          </div>

          {filteredProducts.length === 0 ? (
            <Card>
              <p className="py-8 text-center text-sm text-[var(--text-secondary)]">
                No products in this category yet.
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredProducts.map((p) => (
                <Card key={p.id} className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-full bg-[var(--accent-pink-soft)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--accent-pink-text)]">
                          {p.category}
                        </span>
                        <h3 className="mt-2 text-base font-semibold text-[var(--text-primary)]">
                          {p.name}
                        </h3>
                        {p.brand && (
                          <p className="text-xs text-[var(--text-secondary)]">{p.brand}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditProduct(p)}
                          aria-label={`Edit ${p.name}`}
                          className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Pencil size={13} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteProdTarget(p)}
                          aria-label={`Delete ${p.name}`}
                          className="rounded-full p-1.5 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    {p.notes && (
                      <p className="mt-2.5 text-xs text-[var(--text-secondary)]">{p.notes}</p>
                    )}

                    {p.reminder && (
                      <div className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-yellow-soft)] px-2.5 py-1 text-[11px] font-medium text-[var(--accent-yellow-text)]">
                        <Bell size={11} /> {p.reminder}
                      </div>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-[var(--border-subtle)] pt-3">
                    <div className="text-xs text-[var(--text-secondary)]">
                      Used{' '}
                      <span className="font-semibold text-[var(--text-primary)] tabular-nums">
                        {p.usageCount}
                      </span>
                      x{p.lastUsedDate && <span> · Last {formatMonthDay(p.lastUsedDate)}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => logProductUsed(p.id, date)}
                      className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
                    >
                      + Log use
                    </button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Rename Day Modal */}
      <Modal
        open={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="Rename routine day"
        maxWidth="max-w-sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            updateDayMeta(date, {
              selfCareDayTitle: renameInput.trim() || 'Daily self-care',
            });
            setRenameOpen(false);
          }}
          className="space-y-4"
        >
          <input
            type="text"
            value={renameInput}
            onChange={(e) => setRenameInput(e.target.value)}
            placeholder="e.g. Hydration & repair"
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            autoFocus
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRenameOpen(false)}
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
      </Modal>

      {/* Copy Day Routine Modal */}
      <Modal
        open={copyOpen}
        onClose={() => setCopyOpen(false)}
        title="Copy routine from another day"
        maxWidth="max-w-sm"
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Copy all steps from the chosen weekday onto{' '}
            <strong>
              {WEEKDAY_BUTTONS.find((w) => w.day === weekday)?.long}
            </strong>
            .
          </p>
          <select
            value={copyFromWeekday}
            onChange={(e) => setCopyFromWeekday(Number(e.target.value))}
            className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
          >
            {WEEKDAY_BUTTONS.filter((w) => w.day !== weekday).map((w) => (
              <option key={w.day} value={w.day}>
                {w.long}
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setCopyOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                copySelfCareDayRoutine(copyFromWeekday, weekday);
                setCopyOpen(false);
              }}
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              Copy routine
            </button>
          </div>
        </div>
      </Modal>

      {/* Manage Custom Categories Modal */}
      <Modal
        open={manageCatsOpen}
        onClose={() => setManageCatsOpen(false)}
        title="Self-care categories"
        maxWidth="max-w-md"
      >
        <div className="space-y-3">
          <p className="text-xs text-[var(--text-secondary)]">
            Rename or delete custom categories. Deleting a category safely moves its steps to Morning Skin.
          </p>
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {state.selfCareCategories.map((cat) => (
              <div
                key={cat.id}
                className="flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-input)] px-3 py-2"
              >
                {catRenameId === cat.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      renameSelfCareCategory(cat.id, catRenameVal);
                      setCatRenameId(null);
                    }}
                    className="flex flex-1 gap-2"
                  >
                    <input
                      type="text"
                      value={catRenameVal}
                      onChange={(e) => setCatRenameVal(e.target.value)}
                      className="flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-xs text-[var(--text-primary)] outline-none"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[var(--pill-active-bg)] px-2.5 py-1 text-xs font-medium text-[var(--pill-active-text)] cursor-pointer"
                    >
                      Save
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="text-sm font-medium text-[var(--text-primary)]">
                      {cat.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setCatRenameId(cat.id);
                          setCatRenameVal(cat.name);
                        }}
                        aria-label={`Rename ${cat.name}`}
                        className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil size={12} />
                      </button>
                      {!cat.isDefault && (
                        <button
                          type="button"
                          onClick={() =>
                            deleteSelfCareCategory(cat.id, 'cat-morning-skin')
                          }
                          aria-label={`Delete ${cat.name}`}
                          className="rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        </div>
      </Modal>

      {/* Step Add/Edit Modal with Inline Custom Category Creator & Day-Specific Schedule */}
      <Modal
        open={stepModalOpen}
        onClose={() => setStepModalOpen(false)}
        title={editingStep ? 'Edit routine step' : 'Add routine step'}
      >
        <form onSubmit={handleSaveStep} className="space-y-4">
          {/* Inline Category Combobox */}
          <div className="relative">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Routine category (type to select or create new)
            </label>
            <input
              type="text"
              value={catSearchInput}
              onFocus={() => setCatDropdownOpen(true)}
              onChange={(e) => {
                setCatSearchInput(e.target.value);
                setCatDropdownOpen(true);
              }}
              placeholder="e.g. Morning Skin, Face Mask..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
            {catDropdownOpen && (
              <div className="absolute left-0 right-0 top-[64px] z-30 max-h-44 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg">
                {matchingStepCats.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setStepCategoryId(cat.id);
                      setCatSearchInput(cat.name);
                      setCatDropdownOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-xs font-medium cursor-pointer ${
                      stepCategoryId === cat.id
                        ? 'bg-[var(--bg-subtle)] text-[var(--text-primary)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-input)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{cat.name}</span>
                  </button>
                ))}
                {catSearchInput.trim() && !exactStepCatMatch && (
                  <button
                    type="button"
                    onClick={async () => {
                      const created = await addSelfCareCategory(
                        catSearchInput.trim(),
                        'blue' as SelfCareAccent
                      );
                      setStepCategoryId(created.id);
                      setCatSearchInput(created.name);
                      setCatDropdownOpen(false);
                    }}
                    className="mt-1 flex w-full items-center gap-1.5 rounded-xl bg-[var(--accent-blue-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-blue-text)] cursor-pointer"
                  >
                    <Plus size={13} /> Create category &ldquo;{catSearchInput.trim()}&rdquo;
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Product or step name
            </label>
            <input
              type="text"
              value={stepName}
              onChange={(e) => setStepName(e.target.value)}
              placeholder="e.g. Hydrating Clay Mask"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Description (optional)
              </label>
              <input
                type="text"
                value={stepDesc}
                onChange={(e) => setStepDesc(e.target.value)}
                placeholder="Notes or order..."
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Tag
              </label>
              <input
                type="text"
                value={stepTag}
                onChange={(e) => setStepTag(e.target.value)}
                placeholder="e.g. Cleanser"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          {/* Day-specific / recurring weekday selector */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Active days for this step
              </label>
              <div className="flex items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setStepWeekdays([weekday])}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                >
                  This day only
                </button>
                <button
                  type="button"
                  onClick={() => setStepWeekdays([0, 1, 2, 3, 4, 5, 6])}
                  className="text-[var(--text-secondary)] hover:text-[var(--text-primary)] underline cursor-pointer"
                >
                  Every day
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1">
              {WEEKDAY_BUTTONS.map((wb) => {
                const active = stepWeekdays.includes(wb.day);
                return (
                  <button
                    key={wb.day}
                    type="button"
                    onClick={() => toggleStepWeekday(wb.day)}
                    className={`rounded-xl border py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      active
                        ? 'border-transparent bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)]'
                    }`}
                  >
                    {wb.short}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setStepModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              {editingStep ? 'Save step' : 'Add step'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Product Add/Edit Modal with Inline Custom Category Creator */}
      <Modal
        open={prodModalOpen}
        onClose={() => setProdModalOpen(false)}
        title={editingProduct ? 'Edit product' : 'Add self-care product'}
      >
        <form onSubmit={handleSaveProduct} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Product name
              </label>
              <input
                type="text"
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="e.g. Barrier Cream"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                autoFocus
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Brand (optional)
              </label>
              <input
                type="text"
                value={prodBrand}
                onChange={(e) => setProdBrand(e.target.value)}
                placeholder="e.g. CeraVe"
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>

          <div className="relative">
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Category (type to pick or create custom)
            </label>
            <input
              type="text"
              value={prodCatQuery}
              onFocus={() => setProdCatOpen(true)}
              onChange={(e) => {
                setProdCatQuery(e.target.value);
                setProdCatOpen(true);
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
            {prodCatOpen && (
              <div className="absolute left-0 right-0 top-[64px] z-30 max-h-40 overflow-y-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-lg">
                {matchingProdCats.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => {
                      setProdCategory(c);
                      setProdCatQuery(c);
                      setProdCatOpen(false);
                    }}
                    className="flex w-full rounded-xl px-3 py-1.5 text-left text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-input)] cursor-pointer"
                  >
                    {c}
                  </button>
                ))}
                {prodCatQuery.trim() && !exactProdCatMatch && (
                  <button
                    type="button"
                    onClick={async () => {
                      const created = await addSelfCareCategory(
                        prodCatQuery.trim(),
                        'pink'
                      );
                      setProdCategory(created.name);
                      setProdCatQuery(created.name);
                      setProdCatOpen(false);
                    }}
                    className="mt-1 flex w-full items-center gap-1.5 rounded-xl bg-[var(--accent-pink-soft)] px-3 py-2 text-xs font-semibold text-[var(--accent-pink-text)] cursor-pointer"
                  >
                    <Plus size={13} /> Create category &ldquo;{prodCatQuery.trim()}&rdquo;
                  </button>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Notes (optional)
            </label>
            <input
              type="text"
              value={prodNotes}
              onChange={(e) => setProdNotes(e.target.value)}
              placeholder="Usage tips..."
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Reminder (optional)
            </label>
            <input
              type="text"
              value={prodReminder}
              onChange={(e) => setProdReminder(e.target.value)}
              placeholder="e.g. Replace every 3 months"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setProdModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              {editingProduct ? 'Save product' : 'Add product'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteStepTarget)}
        title="Delete routine step"
        message={`Remove "${deleteStepTarget?.name}" from this routine?`}
        onConfirm={() => deleteStepTarget && deleteSelfCareStep(deleteStepTarget.id)}
        onCancel={() => setDeleteStepTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteProdTarget)}
        title="Delete product"
        message={`Remove "${deleteProdTarget?.name}" from your products?`}
        onConfirm={() => deleteProdTarget && deleteSelfCareProduct(deleteProdTarget.id)}
        onCancel={() => setDeleteProdTarget(null)}
      />
    </div>
  );
};
