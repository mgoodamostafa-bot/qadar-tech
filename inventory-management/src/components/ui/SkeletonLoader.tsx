import React from 'react';
import { cn } from '@/lib/utils';

/* ═══════════════════════════════════════════════════════════════════════════
   Shimmer base class — used by all skeleton components.
   The shimmer animation is defined inline via Tailwind arbitrary values.
   ═══════════════════════════════════════════════════════════════════════════ */

const shimmerBase = [
  'relative overflow-hidden',
  'bg-slate-200 dark:bg-slate-700/60',
  'rounded-lg',
  // Shimmer overlay via pseudo-element
  'before:absolute before:inset-0',
  'before:bg-gradient-to-l',
  'before:from-transparent before:via-white/40 before:to-transparent',
  'dark:before:via-white/5',
  'before:animate-[shimmer_1.5s_infinite]',
].join(' ');

/* ─── SkeletonText ─── */
export interface SkeletonTextProps {
  /** Number of text lines to render */
  lines?: number;
  className?: string;
}

export const SkeletonText: React.FC<SkeletonTextProps> = ({
  lines = 3,
  className,
}) => (
  <div
    className={cn('flex flex-col gap-2.5', className)}
    role="status"
    aria-label="جارٍ التحميل"
  >
    {Array.from({ length: lines }).map((_, i) => (
      <div
        key={i}
        className={cn(
          shimmerBase,
          'h-4',
          // Last line is shorter for a natural look
          i === lines - 1 ? 'w-3/5' : 'w-full'
        )}
      />
    ))}
    <span className="sr-only">جارٍ التحميل</span>
  </div>
);

SkeletonText.displayName = 'SkeletonText';

/* ─── SkeletonCard ─── */
export interface SkeletonCardProps {
  className?: string;
}

export const SkeletonCard: React.FC<SkeletonCardProps> = ({ className }) => (
  <div
    className={cn(
      'rounded-xl border border-slate-200 dark:border-slate-700/50 p-6',
      'bg-white dark:bg-slate-900/50',
      className
    )}
    role="status"
    aria-label="جارٍ التحميل"
  >
    {/* Header row */}
    <div className="flex items-start justify-between mb-4">
      <div className="flex-1 space-y-2">
        <div className={cn(shimmerBase, 'h-3.5 w-24')} />
        <div className={cn(shimmerBase, 'h-7 w-20')} />
      </div>
      <div className={cn(shimmerBase, 'h-10 w-10 rounded-xl shrink-0')} />
    </div>
    {/* Subtitle */}
    <div className={cn(shimmerBase, 'h-3 w-32')} />
    <span className="sr-only">جارٍ التحميل</span>
  </div>
);

SkeletonCard.displayName = 'SkeletonCard';

/* ─── SkeletonTable ─── */
export interface SkeletonTableProps {
  /** Number of rows */
  rows?: number;
  /** Number of columns */
  cols?: number;
  className?: string;
}

export const SkeletonTable: React.FC<SkeletonTableProps> = ({
  rows = 5,
  cols = 4,
  className,
}) => (
  <div
    className={cn(
      'rounded-xl border border-slate-200 dark:border-slate-700/50 overflow-hidden',
      'bg-white dark:bg-slate-900/50',
      className
    )}
    role="status"
    aria-label="جارٍ التحميل"
  >
    {/* Table header */}
    <div className="grid gap-4 px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-700/50"
      style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: cols }).map((_, i) => (
        <div key={i} className={cn(shimmerBase, 'h-3.5 w-20')} />
      ))}
    </div>

    {/* Table rows */}
    {Array.from({ length: rows }).map((_, rowIdx) => (
      <div
        key={rowIdx}
        className={cn(
          'grid gap-4 px-5 py-4',
          'border-b border-slate-100 dark:border-slate-800 last:border-b-0'
        )}
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, colIdx) => (
          <div
            key={colIdx}
            className={cn(
              shimmerBase,
              'h-4',
              // Vary widths for a natural look
              colIdx === 0 ? 'w-28' : colIdx === cols - 1 ? 'w-16' : 'w-20'
            )}
          />
        ))}
      </div>
    ))}
    <span className="sr-only">جارٍ التحميل</span>
  </div>
);

SkeletonTable.displayName = 'SkeletonTable';

/* ─── SkeletonStatCards ─── */
export interface SkeletonStatCardsProps {
  /** Number of stat cards to render */
  count?: number;
  className?: string;
}

export const SkeletonStatCards: React.FC<SkeletonStatCardsProps> = ({
  count = 4,
  className,
}) => (
  <div
    className={cn(
      'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4',
      className
    )}
    role="status"
    aria-label="جارٍ التحميل"
  >
    {Array.from({ length: count }).map((_, i) => (
      <SkeletonCard key={i} />
    ))}
    <span className="sr-only">جارٍ التحميل</span>
  </div>
);

SkeletonStatCards.displayName = 'SkeletonStatCards';
