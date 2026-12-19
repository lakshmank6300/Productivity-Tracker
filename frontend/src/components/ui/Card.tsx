import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  interactive?: boolean;
}

export const Card: React.FC<CardProps> = ({
  children,
  className = '',
  padding = 'md',
  interactive = false,
}) => {
  const padMap = {
    none: '',
    sm: 'p-4',
    md: 'p-5 sm:p-6',
    lg: 'p-6 sm:p-7',
  };

  return (
    <div
      className={`animate-fade-up rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] transition-all duration-200 ${
        interactive
          ? 'hover:border-[var(--border-strong)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5'
          : 'hover:shadow-[var(--shadow-card-hover)]'
      } ${padMap[padding]} ${className}`}
    >
      {children}
    </div>
  );
};
