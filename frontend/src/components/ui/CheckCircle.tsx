import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check } from 'lucide-react';

interface CheckCircleProps {
  checked: boolean;
  onChange: () => void;
  label?: string;
  size?: 'sm' | 'md';
  accent?: 'green' | 'orange' | 'pink' | 'blue' | 'purple';
}

export const CheckCircle: React.FC<CheckCircleProps> = ({
  checked,
  onChange,
  label,
  size = 'md',
  accent = 'green',
}) => {
  const dim = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';
  const iconDim = size === 'sm' ? 10 : 12;

  const accentBg: Record<string, string> = {
    green: 'bg-[var(--accent-green)] border-[var(--accent-green)]',
    orange: 'bg-[var(--accent-orange)] border-[var(--accent-orange)]',
    pink: 'bg-[var(--accent-pink)] border-[var(--accent-pink)]',
    blue: 'bg-[var(--accent-blue)] border-[var(--accent-blue)]',
    purple: 'bg-[var(--accent-purple)] border-[var(--accent-purple)]',
  };

  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      whileTap={{ scale: 0.82 }}
      whileHover={{ scale: 1.08 }}
      transition={{ type: 'spring', stiffness: 450, damping: 24 }}
      onClick={(e) => {
        e.stopPropagation();
        onChange();
      }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border cursor-pointer ${dim} ${
        checked
          ? `${accentBg[accent]} text-white dark:text-[#141413]`
          : 'border-[var(--border-strong)] bg-transparent hover:border-[var(--text-secondary)]'
      }`}
    >
      <AnimatePresence initial={false}>
        {checked && (
          <motion.span
            key="check"
            initial={{ scale: 0, opacity: 0, rotate: -20 }}
            animate={{ scale: 1, opacity: 1, rotate: 0 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 24 }}
            className="flex items-center justify-center"
          >
            <Check size={iconDim} strokeWidth={2.8} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
};
