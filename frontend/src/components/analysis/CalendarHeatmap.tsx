import React from 'react';
import { parseISODate } from '../../utils/date';

interface HeatmapCell {
  date: string;
  value: number;
  max: number;
  label: string;
}

interface CalendarHeatmapProps {
  title: string;
  cells: HeatmapCell[];
  accent?: 'green' | 'pink' | 'blue' | 'purple';
}

export const CalendarHeatmap: React.FC<CalendarHeatmapProps> = ({
  title,
  cells,
  accent = 'green',
}) => {
  if (cells.length === 0) return null;

  const firstDay = parseISODate(cells[0].date).getDay(); // 0=Sun..6=Sat
  const leadingBlanks = firstDay === 0 ? 6 : firstDay - 1; // Monday start

  const colorLevels: Record<string, [string, string, string, string]> = {
    green: [
      'bg-[var(--bg-subtle)]',
      'bg-[#CDE9D7] dark:bg-[#234532]',
      'bg-[#98D3AF] dark:bg-[#3A7553]',
      'bg-[#5EB885] dark:bg-[#72B88E]',
    ],
    pink: [
      'bg-[var(--bg-subtle)]',
      'bg-[#F7D7DB] dark:bg-[#49282D]',
      'bg-[#EEB2B9] dark:bg-[#82444B]',
      'bg-[#DF838E] dark:bg-[#D48991]',
    ],
    blue: [
      'bg-[var(--bg-subtle)]',
      'bg-[#D4E6F5] dark:bg-[#223B4E]',
      'bg-[#A4CBE8] dark:bg-[#3B6A8E]',
      'bg-[#6AA8D6] dark:bg-[#78ABD4]',
    ],
    purple: [
      'bg-[var(--bg-subtle)]',
      'bg-[#E4DCF4] dark:bg-[#34294A]',
      'bg-[#C6B4E8] dark:bg-[#5E498A]',
      'bg-[#9F83D4] dark:bg-[#A48DD1]',
    ],
  };

  const palette = colorLevels[accent];

  const getLevelClass = (value: number, max: number) => {
    if (value <= 0) return palette[0];
    const ratio = value / Math.max(1, max);
    if (ratio < 0.4) return palette[1];
    if (ratio < 0.8) return palette[2];
    return palette[3];
  };

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{title}</span>
        <div className="flex items-center gap-1 text-[10px] text-[var(--text-muted)]">
          <span>Less</span>
          {palette.map((cls, i) => (
            <span key={i} className={`h-2.5 w-2.5 rounded-sm ${cls}`} />
          ))}
          <span>More</span>
        </div>
      </div>

      <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[10px] text-[var(--text-muted)]">
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => (
          <div key={i}>{d}</div>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1">
        {Array.from({ length: leadingBlanks }).map((_, i) => (
          <div key={`blank-${i}`} className="h-7" />
        ))}
        {cells.map((cell) => {
          const dayNum = parseISODate(cell.date).getDate();
          return (
            <div
              key={cell.date}
              title={cell.label}
              className={`flex h-7 items-center justify-center rounded-lg text-[10px] font-medium tabular-nums transition-transform hover:scale-105 ${getLevelClass(
                cell.value,
                cell.max
              )} ${
                cell.value > 0
                  ? 'text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              {dayNum}
            </div>
          );
        })}
      </div>
    </div>
  );
};
