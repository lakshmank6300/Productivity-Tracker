import React from 'react';

/**
 * Stacked pastel oval/pebble cairn illustration matching the Today hero card in the reference video.
 */
export const PebbleStackIllustration: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  return (
    <svg
      viewBox="0 0 180 120"
      className={`h-24 w-36 sm:h-28 sm:w-44 select-none ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="peb-green" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#BFE6CE" />
          <stop offset="100%" stopColor="#8EC9A6" />
        </linearGradient>
        <linearGradient id="peb-yellow" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F8E2A6" />
          <stop offset="100%" stopColor="#EBC674" />
        </linearGradient>
        <linearGradient id="peb-pink" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F6C8CB" />
          <stop offset="100%" stopColor="#E69AA2" />
        </linearGradient>
        <linearGradient id="peb-purple" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#DDD0F2" />
          <stop offset="100%" stopColor="#BA9FE0" />
        </linearGradient>
        <linearGradient id="peb-blue" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#C1DDF1" />
          <stop offset="100%" stopColor="#8DBCE0" />
        </linearGradient>
      </defs>

      {/* Soft shadow on ground */}
      <ellipse cx="90" cy="112" rx="58" ry="5" fill="currentColor" opacity="0.06" />

      {/* Bottom: pastel blue */}
      <rect x="30" y="90" width="120" height="20" rx="10" fill="url(#peb-blue)" />
      {/* 2nd: pastel purple */}
      <rect x="42" y="70" width="96" height="20" rx="10" fill="url(#peb-purple)" />
      {/* 3rd: pastel pink */}
      <rect x="52" y="51" width="76" height="19" rx="9.5" fill="url(#peb-pink)" />
      {/* 4th: pastel yellow/amber */}
      <rect x="61" y="33" width="58" height="18" rx="9" fill="url(#peb-yellow)" />
      {/* Top: pastel mint green */}
      <rect x="70" y="16" width="40" height="17" rx="8.5" fill="url(#peb-green)" />
    </svg>
  );
};
