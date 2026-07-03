import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/* ─── Spinner ─── */
const Spinner: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={cn('animate-spin', className)}
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

/* ─── Button Variants ─── */
const buttonVariants = cva(
  [
    'inline-flex items-center justify-center gap-2',
    'font-semibold whitespace-nowrap',
    'rounded-lg',
    'transition-all duration-200 ease-in-out',
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
    'disabled:pointer-events-none disabled:opacity-50',
    'active:scale-[0.97]',
    'select-none',
  ].join(' '),
  {
    variants: {
      variant: {
        primary: [
          'bg-cyan-600 text-white shadow-sm',
          'hover:bg-cyan-700 hover:shadow-md',
          'focus-visible:ring-cyan-500',
          'dark:bg-cyan-500 dark:hover:bg-cyan-400 dark:text-neutral-950',
        ].join(' '),
        secondary: [
          'bg-slate-100 text-slate-700 shadow-sm',
          'hover:bg-slate-200',
          'focus-visible:ring-slate-400',
          'dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700',
        ].join(' '),
        danger: [
          'bg-rose-600 text-white shadow-sm',
          'hover:bg-rose-700 hover:shadow-md',
          'focus-visible:ring-rose-500',
          'dark:bg-rose-500 dark:hover:bg-rose-400 dark:text-white',
        ].join(' '),
        ghost: [
          'text-slate-600',
          'hover:bg-slate-100 hover:text-slate-900',
          'focus-visible:ring-slate-400',
          'dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100',
        ].join(' '),
        outline: [
          'border border-slate-300 bg-transparent text-slate-700 shadow-sm',
          'hover:bg-slate-50 hover:border-slate-400',
          'focus-visible:ring-slate-400',
          'dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-slate-500',
        ].join(' '),
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-md',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-6 text-base',
        icon: 'h-9 w-9 p-0 flex items-center justify-center',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

/* ─── Types ─── */
export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  /** Show loading spinner and disable interaction */
  isLoading?: boolean;
  /** Arabic text shown while loading */
  loadingText?: string;
  /** Icon placed at the start (inline-start / right in RTL) */
  startIcon?: React.ReactNode;
  /** Icon placed at the end (inline-end / left in RTL) */
  endIcon?: React.ReactNode;
}

/* ─── Component ─── */
const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant,
      size,
      isLoading = false,
      loadingText = 'جارٍ التحميل...',
      startIcon,
      endIcon,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    const isDisabled = disabled || isLoading;

    const iconSize = size === 'sm' ? 'w-3.5 h-3.5' : size === 'lg' ? 'w-5 h-5' : 'w-4 h-4';

    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size }), className)}
        disabled={isDisabled}
        aria-disabled={isDisabled}
        aria-busy={isLoading}
        {...props}
      >
        {isLoading ? (
          <>
            <Spinner className={iconSize} />
            {loadingText && <span>{loadingText}</span>}
          </>
        ) : (
          <>
            {startIcon && (
              <span className={cn('shrink-0', iconSize)} aria-hidden="true">
                {startIcon}
              </span>
            )}
            {children}
            {endIcon && (
              <span className={cn('shrink-0', iconSize)} aria-hidden="true">
                {endIcon}
              </span>
            )}
          </>
        )}
      </button>
    );
  }
);

Button.displayName = 'Button';

export { Button, buttonVariants };
