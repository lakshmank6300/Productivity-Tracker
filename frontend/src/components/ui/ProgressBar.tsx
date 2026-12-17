import React from 'react';

interface ProgressBarProps {
  value: number; // 0..100
  color?: 'green' | 'orange' | 'pink' | 'blue' | 'purple' | 'dark';
  height?: 'sm' | 'md';
  className?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  color = 'green',
  height = 'sm',
  className = '',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const hClass = height === 'sm' ? 'h-2' : 'h-2.5';
  const fillMap: Record<string, string> = {
    green: 'bg-[var(--accent-green)]',
    orange: 'bg-[var(--accent-orange)]',
    pink: 'bg-[var(--accent-pink)]',
    blue: 'bg-[var(--accent-blue)]',
    purple: 'bg-[var(--accent-purple)]',
    dark: 'bg-[var(--text-primary)]',
  };

  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-[var(--bg-subtle)] ${hClass} ${className}`}
      role="progressbar"
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${fillMap[color]}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
};
