import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Sparkles } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../components/ui/Card';
import { useApp } from '../context/AppContext';
import { api, ApiError } from '../services/api';
import { addMonths, formatCurrency } from '../utils/date';

type AnalysisCategoryOption =
  | 'overall'
  | 'work'
  | 'fitness'
  | 'diet'
  | 'self-care'
  | 'habits'
  | 'finance';

const CATEGORY_OPTIONS: {
  value: AnalysisCategoryOption;
  label: string;
  color: string;
}[] = [
  { value: 'overall', label: 'Overall Productivity', color: '#8AC9A3' },
  { value: 'work', label: 'Work', color: '#EAB47B' },
  { value: 'fitness', label: 'Fitness', color: '#72B88E' },
  { value: 'diet', label: 'Diet', color: '#96C2E3' },
  { value: 'self-care', label: 'Self-care', color: '#E8A7AE' },
  { value: 'habits', label: 'Habits', color: '#C1AEE3' },
  { value: 'finance', label: 'Finance', color: '#78ABD4' },
];

interface MonthlyAnalysisResponse {
  monthPrefix: string;
  monthLabel: string;
  category: AnalysisCategoryOption;
  unit: 'percent' | 'currency';
  overview: {
    overallScore: number;
    completedWorkTasks: number;
    totalWorkTasks: number;
    completedWorkouts: number;
    plannedWorkouts: number;
    selfCareCompletionPct: number;
    dietAdherencePct: number;
    totalMonthlyExpenses: number;
  };
  chartSeries: Array<{
    day: string;
    date: string;
    label: string;
    value: number;
  }>;
  insights: string[];
}

export const AnalysisPage: React.FC = () => {
  const { state, resolvedTheme } = useApp();
  const [monthPrefix, setMonthPrefix] = useState(state.selectedDate.slice(0, 7));
  const [category, setCategory] = useState<AnalysisCategoryOption>('overall');
  const [data, setData] = useState<MonthlyAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const sym = state.currencySymbol || '₹';
  const fmt = (n: number) => formatCurrency(n, sym);

  useEffect(() => {
    let active = true;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get<MonthlyAnalysisResponse>(
          `/analysis/monthly?month=${encodeURIComponent(monthPrefix)}&category=${encodeURIComponent(category)}`
        );
        if (active) setData(res);
      } catch (err) {
        if (active) {
          setError(
            err instanceof ApiError ? err.message : 'Unable to load monthly analytics.'
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [
    monthPrefix,
    category,
    state.workTasks,
    state.workouts,
    state.actualFoodIntake,
    state.dietPlans,
    state.selfCareSteps,
    state.habits,
    state.expenses,
  ]);

  const isDark = resolvedTheme === 'dark';
  const gridStroke = isDark ? '#2C2C28' : '#E6E2D8';
  const axisTick = isDark ? '#A19E95' : '#75726A';
  const activeOption =
    CATEGORY_OPTIONS.find((o) => o.value === category) ?? CATEGORY_OPTIONS[0];

  return (
    <div className="space-y-5">
      {/* A. Monthly Overview Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              setMonthPrefix(addMonths(`${monthPrefix}-01`, -1).slice(0, 7))
            }
            aria-label="Previous month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <ChevronLeft size={16} />
          </button>
          <h1 className="px-2 text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
            {data?.monthLabel || monthPrefix}
          </h1>
          <button
            type="button"
            onClick={() =>
              setMonthPrefix(addMonths(`${monthPrefix}-01`, 1).slice(0, 7))
            }
            aria-label="Next month"
            className="flex h-8 w-8 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <ChevronRight size={16} />
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {/* Compact Monthly Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card padding="sm">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Productivity score
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {data ? `${data.overview.overallScore}%` : '—'}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Work tasks done
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {data ? data.overview.completedWorkTasks : '—'}
            {data && (
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                / {data.overview.totalWorkTasks}
              </span>
            )}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Workouts done
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {data ? data.overview.completedWorkouts : '—'}
            {data && (
              <span className="ml-1 text-xs font-normal text-[var(--text-muted)]">
                / {data.overview.plannedWorkouts}
              </span>
            )}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Self-care rate
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {data ? `${data.overview.selfCareCompletionPct}%` : '—'}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Diet adherence
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {data ? `${data.overview.dietAdherencePct}%` : '—'}
          </div>
        </Card>

        <Card padding="sm">
          <div className="text-[11px] font-medium text-[var(--text-secondary)]">
            Monthly expenses
          </div>
          <div className="mt-1 text-2xl font-bold tabular-nums text-[var(--text-primary)]">
            {data ? fmt(data.overview.totalMonthlyExpenses) : '—'}
          </div>
        </Card>
      </div>

      {/* B. Single Primary Interactive Line Chart + Category Dropdown */}
      <Card padding="lg">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[var(--text-primary)]">
              {activeOption.label} — Daily Trend
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              {data?.monthLabel || monthPrefix} ·{' '}
              {data?.unit === 'currency'
                ? `Daily spending (${sym})`
                : 'Daily performance (%)'}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="analysis-category-select"
              className="text-xs font-medium text-[var(--text-secondary)]"
            >
              Metric:
            </label>
            <select
              id="analysis-category-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as AnalysisCategoryOption)}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] outline-none focus:border-[var(--border-strong)] cursor-pointer"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="h-80 w-full">
          {loading && !data ? (
            <div className="flex h-full items-center justify-center text-sm text-[var(--text-muted)]">
              Loading chart...
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart
                data={data?.chartSeries ?? []}
                margin={{ top: 10, right: 16, left: 0, bottom: 8 }}
              >
                <CartesianGrid stroke={gridStroke} strokeDasharray="3 3" />
                <XAxis
                  dataKey="day"
                  stroke={axisTick}
                  fontSize={11}
                  tickLine={false}
                  label={{
                    value: 'Day of month',
                    position: 'insideBottom',
                    offset: -4,
                    fill: axisTick,
                    fontSize: 11,
                  }}
                />
                <YAxis
                  stroke={axisTick}
                  fontSize={11}
                  tickLine={false}
                  domain={data?.unit === 'currency' ? ['auto', 'auto'] : [0, 100]}
                  tickFormatter={(v) =>
                    data?.unit === 'currency' ? `${sym}${v}` : `${v}%`
                  }
                />
                <Tooltip
                  contentStyle={{
                    backgroundColor: isDark ? '#1C1C1A' : '#FBFAF7',
                    borderColor: isDark ? '#3D3D37' : '#E6E2D8',
                    borderRadius: '14px',
                    color: isDark ? '#F2F1EC' : '#181816',
                    fontSize: '12px',
                  }}
                  labelFormatter={(_, payload) =>
                    payload?.[0]?.payload?.label || ''
                  }
                  formatter={(value) => {
                    const num = Number(value ?? 0);
                    return [
                      data?.unit === 'currency' ? fmt(num) : `${num}%`,
                      activeOption.label,
                    ];
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="value"
                  name={activeOption.label}
                  stroke={activeOption.color}
                  strokeWidth={2.75}
                  dot={{ r: 3, strokeWidth: 1.5 }}
                  activeDot={{ r: 5 }}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </div>
      </Card>

      {/* E. Compact Monthly Insights */}
      <Card>
        <div className="mb-3 flex items-center gap-2">
          <Sparkles size={16} className="text-[var(--accent-purple-text)]" />
          <h2 className="text-base font-semibold text-[var(--text-primary)]">
            Monthly insights
          </h2>
        </div>

        {!data || data.insights.length === 0 ? (
          <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
            Not enough activity recorded in {data?.monthLabel || monthPrefix} yet — add tasks, workouts, meals, or self-care logs to see personalized insights.
          </p>
        ) : (
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {data.insights.map((line, i) => (
              <li
                key={i}
                className="rounded-2xl bg-[var(--bg-input)] px-3.5 py-2.5 text-xs sm:text-sm text-[var(--text-primary)]"
              >
                {line}
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};
