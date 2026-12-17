import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil, Plus, Trash2 } from 'lucide-react';
import { Card } from '../components/ui/Card';
import { CheckCircle } from '../components/ui/CheckCircle';
import { ConfirmDialog, Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useApp } from '../context/AppContext';
import type {
  BillEntry,
  ExpenseCategory,
  ExpenseEntry,
  IncomeEntry,
} from '../types/tracker';
import {
  addDays,
  addMonths,
  formatCurrency,
  formatMonthDay,
  formatMonthYear,
  formatWeekRange,
  getWeekDays,
} from '../utils/date';

const EXPENSE_CATEGORIES: {
  name: ExpenseCategory;
  dot: string;
  bar: 'green' | 'orange' | 'blue' | 'pink' | 'purple' | 'dark';
}[] = [
  { name: 'Groceries', dot: 'bg-[var(--accent-green)]', bar: 'green' },
  { name: 'Rent', dot: 'bg-[var(--accent-blue)]', bar: 'blue' },
  { name: 'Gas', dot: 'bg-[var(--accent-orange)]', bar: 'orange' },
  { name: 'Bills & subscriptions', dot: 'bg-[var(--accent-purple)]', bar: 'purple' },
  { name: 'Loans & credit cards', dot: 'bg-[var(--accent-pink)]', bar: 'pink' },
  { name: 'Fun & entertainment', dot: 'bg-[var(--accent-yellow)]', bar: 'orange' },
  { name: 'Clothes', dot: 'bg-[var(--accent-blue)]', bar: 'blue' },
  { name: 'Other', dot: 'bg-[var(--text-secondary)]', bar: 'dark' },
];

export const MoneyPage: React.FC = () => {
  const {
    state,
    setCurrencySymbol,
    addExpense,
    updateExpense,
    deleteExpense,
    addBill,
    updateBill,
    deleteBill,
    toggleBillPaid,
    addIncome,
    updateIncome,
    deleteIncome,
  } = useApp();

  const sym = state.currencySymbol || '₹';
  const fmt = (n: number) => formatCurrency(n, sym);

  const [periodMode, setPeriodMode] = useState<'month' | 'week'>('month');
  const [cursorDate, setCursorDate] = useState(state.selectedDate);

  // Spending form
  const [expAmount, setExpAmount] = useState('');
  const [expDesc, setExpDesc] = useState('');
  const [expDate, setExpDate] = useState(state.selectedDate);
  const [expCategory, setExpCategory] = useState<ExpenseCategory>('Groceries');
  const [expError, setExpError] = useState('');

  // Expense edit modal
  const [editExp, setEditExp] = useState<ExpenseEntry | null>(null);
  const [delExp, setDelExp] = useState<ExpenseEntry | null>(null);

  // Bill modal
  const [billModalOpen, setBillModalOpen] = useState(false);
  const [editBill, setEditBill] = useState<BillEntry | null>(null);
  const [billName, setBillName] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billDueDate, setBillDueDate] = useState(state.selectedDate);
  const [billPaid, setBillPaid] = useState(false);
  const [delBill, setDelBill] = useState<BillEntry | null>(null);

  // Income modal
  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [editIncome, setEditIncome] = useState<IncomeEntry | null>(null);
  const [incSource, setIncSource] = useState('');
  const [incAmount, setIncAmount] = useState('');
  const [incDate, setIncDate] = useState(state.selectedDate);
  const [delIncome, setDelIncome] = useState<IncomeEntry | null>(null);

  const monthPrefix = cursorDate.slice(0, 7);
  const weekDays = useMemo(() => getWeekDays(cursorDate), [cursorDate]);

  const inPeriod = (dateStr: string) =>
    periodMode === 'month'
      ? dateStr.startsWith(monthPrefix)
      : weekDays.includes(dateStr);

  const periodExpenses = useMemo(
    () =>
      state.expenses
        .filter((e) => inPeriod(e.date))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.expenses, periodMode, monthPrefix, weekDays]
  );

  const periodIncomes = useMemo(
    () =>
      state.incomes
        .filter((i) => inPeriod(i.date))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [state.incomes, periodMode, monthPrefix, weekDays]
  );

  const periodBills = useMemo(
    () =>
      state.bills
        .filter((b) => (periodMode === 'month' ? b.dueDate.startsWith(monthPrefix) : true))
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate)),
    [state.bills, periodMode, monthPrefix]
  );

  const totalIncome = periodIncomes.reduce((s, i) => s + i.amount, 0);
  const totalSpent = periodExpenses.reduce((s, e) => s + e.amount, 0);
  const remaining = totalIncome - totalSpent;

  const categoryBreakdown = useMemo(() => {
    const totals: Record<string, number> = {};
    periodExpenses.forEach((e) => {
      totals[e.category] = (totals[e.category] || 0) + e.amount;
    });
    return EXPENSE_CATEGORIES.map((c) => ({
      ...c,
      amount: totals[c.name] || 0,
      pct: totalSpent > 0 ? Math.round(((totals[c.name] || 0) / totalSpent) * 100) : 0,
    }))
      .filter((c) => c.amount > 0)
      .sort((a, b) => b.amount - a.amount);
  }, [periodExpenses, totalSpent]);

  const handleAddExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(expAmount);
    if (!expAmount || Number.isNaN(num) || num <= 0) {
      setExpError('Enter a valid amount greater than 0.');
      return;
    }
    addExpense({
      amount: num,
      description: expDesc.trim() || undefined,
      date: expDate || state.selectedDate,
      category: expCategory,
    });
    setExpAmount('');
    setExpDesc('');
    setExpError('');
  };

  const handleSaveExpenseEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editExp) return;
    const num = Number(editExp.amount);
    if (Number.isNaN(num) || num <= 0) return;
    updateExpense(editExp.id, {
      amount: num,
      description: editExp.description?.trim() || undefined,
      date: editExp.date,
      category: editExp.category,
    });
    setEditExp(null);
  };

  const openAddBill = () => {
    setEditBill(null);
    setBillName('');
    setBillAmount('');
    setBillDueDate(cursorDate);
    setBillPaid(false);
    setBillModalOpen(true);
  };

  const openEditBill = (b: BillEntry) => {
    setEditBill(b);
    setBillName(b.name);
    setBillAmount(String(b.amount));
    setBillDueDate(b.dueDate);
    setBillPaid(b.paid);
    setBillModalOpen(true);
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(billAmount);
    if (!billName.trim() || Number.isNaN(amt) || amt <= 0) return;
    if (editBill) {
      updateBill(editBill.id, {
        name: billName.trim(),
        amount: amt,
        dueDate: billDueDate,
        paid: billPaid,
      });
    } else {
      addBill({
        name: billName.trim(),
        amount: amt,
        dueDate: billDueDate,
        paid: billPaid,
      });
    }
    setBillModalOpen(false);
  };

  const openAddIncome = () => {
    setEditIncome(null);
    setIncSource('');
    setIncAmount('');
    setIncDate(cursorDate);
    setIncomeModalOpen(true);
  };

  const openEditIncome = (i: IncomeEntry) => {
    setEditIncome(i);
    setIncSource(i.source);
    setIncAmount(String(i.amount));
    setIncDate(i.date);
    setIncomeModalOpen(true);
  };

  const handleSaveIncome = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(incAmount);
    if (!incSource.trim() || Number.isNaN(amt) || amt <= 0) return;
    if (editIncome) {
      updateIncome(editIncome.id, {
        source: incSource.trim(),
        amount: amt,
        date: incDate,
      });
    } else {
      addIncome({
        source: incSource.trim(),
        amount: amt,
        date: incDate,
      });
    }
    setIncomeModalOpen(false);
  };

  const paidBillsCount = periodBills.filter((b) => b.paid).length;
  const totalBillsAmt = periodBills.reduce((s, b) => s + b.amount, 0);

  return (
    <div className="space-y-5">
      {/* Top Month / Week selector matching Frame 00:10 */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
            <button
              type="button"
              onClick={() => setPeriodMode('month')}
              className={`rounded-full px-3.5 py-1 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                periodMode === 'month'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Month
            </button>
            <button
              type="button"
              onClick={() => setPeriodMode('week')}
              className={`rounded-full px-3.5 py-1 text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
                periodMode === 'week'
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              Week
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() =>
                setCursorDate(
                  periodMode === 'month'
                    ? addMonths(cursorDate, -1)
                    : addDays(cursorDate, -7)
                )
              }
              aria-label="Previous period"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronLeft size={16} />
            </button>
            <h1 className="px-2 text-lg sm:text-xl font-semibold text-[var(--text-primary)]">
              {periodMode === 'month'
                ? formatMonthYear(cursorDate)
                : formatWeekRange(cursorDate)}
            </h1>
            <button
              type="button"
              onClick={() =>
                setCursorDate(
                  periodMode === 'month'
                    ? addMonths(cursorDate, 1)
                    : addDays(cursorDate, 7)
                )
              }
              aria-label="Next period"
              className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>

        <div className="inline-flex rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 shadow-xs">
          {(['₹', '$'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setCurrencySymbol(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer ${
                sym === s
                  ? 'bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                  : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Top Financial Overview Hero Card */}
      <Card>
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-center">
          <div>
            <div className="text-xs font-medium text-[var(--text-secondary)]">
              {periodMode === 'month' ? 'Left this month' : 'Left this week'}
            </div>
            <div
              className={`mt-1 text-4xl sm:text-5xl font-bold tracking-tight tabular-nums ${
                remaining < 0 ? 'text-rose-500' : 'text-[var(--text-primary)]'
              }`}
            >
              {fmt(remaining)}
            </div>
            <div className="mt-1.5 text-sm text-[var(--text-secondary)] tabular-nums">
              Income {fmt(totalIncome)} · Spent {fmt(totalSpent)}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4">
            <div className="rounded-2xl bg-[var(--bg-input)] px-4 py-3">
              <div className="text-[11px] text-[var(--text-secondary)]">Income</div>
              <div className="mt-0.5 text-base sm:text-lg font-semibold tabular-nums text-[var(--accent-green-text)]">
                {fmt(totalIncome)}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-input)] px-4 py-3">
              <div className="text-[11px] text-[var(--text-secondary)]">Expenses</div>
              <div className="mt-0.5 text-base sm:text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                {fmt(totalSpent)}
              </div>
            </div>
            <div className="rounded-2xl bg-[var(--bg-input)] px-4 py-3">
              <div className="text-[11px] text-[var(--text-secondary)]">Bills</div>
              <div className="mt-0.5 text-base sm:text-lg font-semibold tabular-nums text-[var(--text-primary)]">
                {paidBillsCount}/{periodBills.length}
              </div>
            </div>
          </div>
        </div>
      </Card>

      {/* Main 3-Column Grid matching Frame 00:10 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Column 1: Spending Form + Where it went */}
        <div className="space-y-4 lg:col-span-5">
          <Card>
            <h2 className="mb-3 text-base font-semibold text-[var(--text-primary)]">
              Spending
            </h2>
            <form onSubmit={handleAddExpense} className="space-y-3">
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Amount
                  </label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-[var(--text-muted)]">
                      {sym}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      value={expAmount}
                      onChange={(e) => {
                        setExpAmount(e.target.value);
                        if (expError) setExpError('');
                      }}
                      placeholder="0.00"
                      className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] py-2 pl-7 pr-3 text-sm tabular-nums text-[var(--text-primary)] outline-none"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                    Date
                  </label>
                  <input
                    type="date"
                    value={expDate}
                    onChange={(e) => setExpDate(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                  />
                </div>
              </div>

              <div>
                <input
                  type="text"
                  value={expDesc}
                  onChange={(e) => setExpDesc(e.target.value)}
                  placeholder="What for? (optional)"
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {EXPENSE_CATEGORIES.map((cat) => {
                  const active = expCategory === cat.name;
                  return (
                    <button
                      key={cat.name}
                      type="button"
                      onClick={() => setExpCategory(cat.name)}
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-transparent bg-[var(--pill-active-bg)] text-[var(--pill-active-text)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-input)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${cat.dot}`} />
                      {cat.name}
                    </button>
                  );
                })}
              </div>

              {expError && <p className="text-xs text-rose-500">{expError}</p>}

              <button
                type="submit"
                className="w-full rounded-full bg-[var(--pill-active-bg)] py-2.5 text-sm font-medium text-[var(--pill-active-text)] hover:opacity-90 cursor-pointer"
              >
                Add expense
              </button>
            </form>
          </Card>

          <Card>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-[var(--text-primary)]">
                Where it went
              </h2>
              <span className="text-xs font-medium tabular-nums text-[var(--text-secondary)]">
                {fmt(totalSpent)}
              </span>
            </div>

            {categoryBreakdown.length === 0 ? (
              <p className="py-4 text-xs text-[var(--text-muted)]">
                No expenses recorded in this period.
              </p>
            ) : (
              <div className="space-y-3">
                {categoryBreakdown.map((c) => (
                  <div key={c.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="inline-flex items-center gap-2 font-medium text-[var(--text-primary)]">
                        <span className={`h-2 w-2 rounded-full ${c.dot}`} />
                        {c.name}
                      </span>
                      <span className="tabular-nums text-[var(--text-secondary)]">
                        <strong className="text-[var(--text-primary)]">
                          {fmt(c.amount)}
                        </strong>{' '}
                        ({c.pct}%)
                      </span>
                    </div>
                    <ProgressBar value={c.pct} color={c.bar} />
                  </div>
                ))}
              </div>
            )}

            {/* Recent expenses list for edit/delete */}
            {periodExpenses.length > 0 && (
              <div className="mt-5 border-t border-[var(--border-subtle)] pt-4">
                <h3 className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                  Recent expenses
                </h3>
                <div className="max-h-64 space-y-2 overflow-y-auto pr-1">
                  {periodExpenses.map((ex) => (
                    <div
                      key={ex.id}
                      className="group flex items-center justify-between gap-2 rounded-2xl bg-[var(--bg-input)] px-3 py-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="truncate text-xs sm:text-sm font-medium text-[var(--text-primary)]">
                            {ex.description || ex.category}
                          </p>
                          {ex.source === 'grocery' && (
                            <span className="shrink-0 rounded-full bg-[var(--accent-green-soft)] px-2 py-0.5 text-[10px] font-medium text-[var(--accent-green-text)]">
                              Grocery
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {ex.category} · {formatMonthDay(ex.date)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <span className="text-xs sm:text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                          {fmt(ex.amount)}
                        </span>
                        <button
                          type="button"
                          onClick={() => setEditExp({ ...ex })}
                          aria-label="Edit expense"
                          className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                        >
                          <Pencil size={12} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDelExp(ex)}
                          aria-label="Delete expense"
                          className="rounded-full p-1 text-[var(--text-muted)] hover:bg-rose-500/10 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </Card>
        </div>

        {/* Column 2: Monthly bills */}
        <div className="lg:col-span-4">
          <Card className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Monthly bills
                </h2>
                <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                  {paidBillsCount}/{periodBills.length} paid · Total {fmt(totalBillsAmt)}
                </p>
              </div>
              <button
                type="button"
                onClick={openAddBill}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>

            {periodBills.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No bills for this month.
              </p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]/60">
                {periodBills.map((b) => (
                  <div
                    key={b.id}
                    className="group flex items-center justify-between gap-2 py-3 first:pt-1"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <CheckCircle
                        size="sm"
                        accent="green"
                        checked={b.paid}
                        onChange={() => toggleBillPaid(b.id)}
                        label={`Toggle ${b.name} paid`}
                      />
                      <div className="min-w-0">
                        <p
                          className={`truncate text-sm font-medium ${
                            b.paid
                              ? 'text-[var(--text-muted)] line-through'
                              : 'text-[var(--text-primary)]'
                          }`}
                        >
                          {b.name}
                        </p>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          Due {formatMonthDay(b.dueDate)} ·{' '}
                          <span
                            className={
                              b.paid
                                ? 'text-[var(--accent-green-text)]'
                                : 'text-[var(--accent-orange-text)]'
                            }
                          >
                            {b.paid ? 'Paid' : 'Unpaid'}
                          </span>
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-[var(--text-primary)]">
                        {fmt(b.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditBill(b)}
                        aria-label={`Edit ${b.name}`}
                        className="opacity-60 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDelBill(b)}
                        aria-label={`Delete ${b.name}`}
                        className="opacity-60 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>

        {/* Column 3: Income */}
        <div className="lg:col-span-3">
          <Card className="h-full">
            <div className="mb-3 flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-[var(--text-primary)]">
                  Income
                </h2>
                <p className="text-xs font-medium tabular-nums text-[var(--accent-green-text)]">
                  {fmt(totalIncome)}
                </p>
              </div>
              <button
                type="button"
                onClick={openAddIncome}
                className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-1.5 text-xs font-medium text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
              >
                <Plus size={13} /> Add
              </button>
            </div>

            {periodIncomes.length === 0 ? (
              <p className="py-6 text-center text-xs text-[var(--text-muted)]">
                No income entries in this period.
              </p>
            ) : (
              <div className="space-y-2.5">
                {periodIncomes.map((inc) => (
                  <div
                    key={inc.id}
                    className="group flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)]/70 bg-[var(--bg-input)] p-3"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-[var(--text-primary)]">
                        {inc.source}
                      </p>
                      <p className="text-[11px] text-[var(--text-secondary)]">
                        {formatMonthDay(inc.date)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-sm font-semibold tabular-nums text-[var(--accent-green-text)]">
                        +{fmt(inc.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={() => openEditIncome(inc)}
                        aria-label={`Edit ${inc.source}`}
                        className="opacity-60 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDelIncome(inc)}
                        aria-label={`Delete ${inc.source}`}
                        className="opacity-60 group-hover:opacity-100 rounded-full p-1 text-[var(--text-muted)] hover:text-rose-500 cursor-pointer"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Edit Expense Modal */}
      <Modal
        open={Boolean(editExp)}
        onClose={() => setEditExp(null)}
        title="Edit expense"
      >
        {editExp && (
          <form onSubmit={handleSaveExpenseEdit} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Amount
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={editExp.amount}
                  onChange={(e) =>
                    setEditExp({ ...editExp, amount: Number(e.target.value) })
                  }
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                  Date
                </label>
                <input
                  type="date"
                  value={editExp.date}
                  onChange={(e) => setEditExp({ ...editExp, date: e.target.value })}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Category
              </label>
              <select
                value={editExp.category}
                onChange={(e) =>
                  setEditExp({
                    ...editExp,
                    category: e.target.value as ExpenseCategory,
                  })
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              >
                {EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Description
              </label>
              <input
                type="text"
                value={editExp.description || ''}
                onChange={(e) =>
                  setEditExp({ ...editExp, description: e.target.value })
                }
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditExp(null)}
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

      {/* Bill Modal */}
      <Modal
        open={billModalOpen}
        onClose={() => setBillModalOpen(false)}
        title={editBill ? 'Edit bill' : 'Add monthly bill'}
      >
        <form onSubmit={handleSaveBill} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Bill name
            </label>
            <input
              type="text"
              value={billName}
              onChange={(e) => setBillName(e.target.value)}
              placeholder="e.g. Fiber Internet"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Amount ({sym})
              </label>
              <input
                type="number"
                step="0.01"
                value={billAmount}
                onChange={(e) => setBillAmount(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Due date
              </label>
              <input
                type="date"
                value={billDueDate}
                onChange={(e) => setBillDueDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-[var(--text-primary)] cursor-pointer">
            <input
              type="checkbox"
              checked={billPaid}
              onChange={(e) => setBillPaid(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--text-primary)]"
            />
            Already paid
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setBillModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              {editBill ? 'Save bill' : 'Add bill'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Income Modal */}
      <Modal
        open={incomeModalOpen}
        onClose={() => setIncomeModalOpen(false)}
        title={editIncome ? 'Edit income' : 'Add income'}
      >
        <form onSubmit={handleSaveIncome} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
              Income source
            </label>
            <input
              type="text"
              value={incSource}
              onChange={(e) => setIncSource(e.target.value)}
              placeholder="e.g. Primary Salary"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              autoFocus
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="mb-1 block text-[11px] font-medium text-[var(--text-secondary)]">
                Amount ({sym})
              </label>
              <input
                type="number"
                step="0.01"
                value={incAmount}
                onChange={(e) => setIncAmount(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-[var(--text-secondary)]">
                Date
              </label>
              <input
                type="date"
                value={incDate}
                onChange={(e) => setIncDate(e.target.value)}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 py-2 text-sm text-[var(--text-primary)] outline-none"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIncomeModalOpen(false)}
              className="rounded-full border border-[var(--border-subtle)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-full bg-[var(--pill-active-bg)] px-5 py-2 text-sm font-medium text-[var(--pill-active-text)] cursor-pointer"
            >
              {editIncome ? 'Save income' : 'Add income'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(delExp)}
        title="Delete expense"
        message={`Delete expense "${delExp?.description || delExp?.category}" (${delExp ? fmt(delExp.amount) : ''})?`}
        onConfirm={() => delExp && deleteExpense(delExp.id)}
        onCancel={() => setDelExp(null)}
      />

      <ConfirmDialog
        open={Boolean(delBill)}
        title="Delete bill"
        message={`Delete "${delBill?.name}" from monthly bills?`}
        onConfirm={() => delBill && deleteBill(delBill.id)}
        onCancel={() => setDelBill(null)}
      />

      <ConfirmDialog
        open={Boolean(delIncome)}
        title="Delete income"
        message={`Delete "${delIncome?.source}" from income records?`}
        onConfirm={() => delIncome && deleteIncome(delIncome.id)}
        onCancel={() => setDelIncome(null)}
      />
    </div>
  );
};
