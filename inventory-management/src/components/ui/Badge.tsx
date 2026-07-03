import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/* ─── Badge Variants ─── */
const badgeVariants = cva(
  [
    'inline-flex items-center gap-1.5 font-medium rounded-full',
    'transition-colors duration-200',
    'whitespace-nowrap select-none',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-slate-100 text-slate-700',
          'dark:bg-slate-800 dark:text-slate-300',
        ].join(' '),
        success: [
          'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20',
          'dark:bg-emerald-500/10 dark:text-emerald-400 dark:ring-emerald-500/30',
        ].join(' '),
        warning: [
          'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20',
          'dark:bg-amber-500/10 dark:text-amber-400 dark:ring-amber-500/30',
        ].join(' '),
        danger: [
          'bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20',
          'dark:bg-rose-500/10 dark:text-rose-400 dark:ring-rose-500/30',
        ].join(' '),
        info: [
          'bg-cyan-50 text-cyan-700 ring-1 ring-inset ring-cyan-600/20',
          'dark:bg-cyan-500/10 dark:text-cyan-400 dark:ring-cyan-500/30',
        ].join(' '),
      },
      size: {
        sm: 'px-2 py-0.5 text-[10px]',
        md: 'px-2.5 py-1 text-xs',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'md',
    },
  }
);

/* ─── Dot Color Map ─── */
const dotColorMap: Record<string, string> = {
  default: 'bg-slate-500 dark:bg-slate-400',
  success: 'bg-emerald-500 dark:bg-emerald-400',
  warning: 'bg-amber-500 dark:bg-amber-400',
  danger: 'bg-rose-500 dark:bg-rose-400',
  info: 'bg-cyan-500 dark:bg-cyan-400',
};

/* ─── Types ─── */
export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  /** Show a small dot indicator before the text */
  dot?: boolean;
}

/* ─── Component ─── */
const Badge = React.forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, variant = 'default', size, dot = false, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant, size }), className)}
        {...props}
      >
        {dot && (
          <span
            className={cn(
              'w-1.5 h-1.5 rounded-full shrink-0',
              dotColorMap[variant ?? 'default']
            )}
            aria-hidden="true"
          />
        )}
        {children}
      </span>
    );
  }
);

Badge.displayName = 'Badge';

export { Badge, badgeVariants };
