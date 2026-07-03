import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/* ─── Input Variants ─── */
const inputVariants = cva(
  [
    'w-full rounded-lg border outline-none',
    'transition-all duration-200 ease-in-out',
    'placeholder:text-slate-400 dark:placeholder:text-slate-500',
    'disabled:cursor-not-allowed disabled:opacity-50 disabled:bg-slate-50 dark:disabled:bg-slate-800',
    'focus:ring-2 focus:ring-offset-0',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'border-slate-300 bg-white text-slate-900',
          'hover:border-slate-400',
          'focus:border-cyan-500 focus:ring-cyan-500/20',
          'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
          'dark:hover:border-slate-600',
          'dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20',
        ].join(' '),
        filled: [
          'border-transparent bg-slate-100 text-slate-900',
          'hover:bg-slate-200',
          'focus:bg-white focus:border-cyan-500 focus:ring-cyan-500/20',
          'dark:bg-slate-800 dark:text-slate-100',
          'dark:hover:bg-slate-700',
          'dark:focus:bg-slate-900 dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20',
        ].join(' '),
      },
      inputSize: {
        sm: 'h-8 px-3 text-xs',
        md: 'h-10 px-4 text-sm',
        lg: 'h-12 px-4 text-base',
      },
    },
    defaultVariants: {
      variant: 'default',
      inputSize: 'md',
    },
  }
);

/* ─── Types ─── */
export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputVariants> {
  /** Label text (Arabic) */
  label?: string;
  /** Error message shown below input */
  error?: string;
  /** Helper text shown below input */
  helperText?: string;
  /** Icon/element at the start (inline-start / right in RTL) */
  startAddon?: React.ReactNode;
  /** Icon/element at the end (inline-end / left in RTL) */
  endAddon?: React.ReactNode;
  /** Wrapper className */
  wrapperClassName?: string;
}

/* ─── Component ─── */
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  (
    {
      className,
      variant,
      inputSize,
      label,
      error,
      helperText,
      startAddon,
      endAddon,
      wrapperClassName,
      id,
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = React.useId();
    const inputId = id || generatedId;
    const errorId = error ? `${inputId}-error` : undefined;
    const helperId = helperText ? `${inputId}-helper` : undefined;
    const hasError = !!error;

    return (
      <div className={cn('flex flex-col gap-1.5', wrapperClassName)}>
        {/* Label */}
        {label && (
          <label
            htmlFor={inputId}
            className={cn(
              'block text-sm font-medium',
              hasError
                ? 'text-rose-600 dark:text-rose-400'
                : 'text-slate-700 dark:text-slate-300'
            )}
          >
            {label}
          </label>
        )}

        {/* Input wrapper (for addons) */}
        <div className="relative flex items-center">
          {/* Start addon */}
          {startAddon && (
            <span
              className={cn(
                'absolute start-0 flex items-center justify-center',
                'ps-3 text-slate-400 dark:text-slate-500',
                'pointer-events-none'
              )}
              aria-hidden="true"
            >
              {startAddon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            disabled={disabled}
            aria-invalid={hasError}
            aria-describedby={
              [errorId, helperId].filter(Boolean).join(' ') || undefined
            }
            className={cn(
              inputVariants({ variant, inputSize }),
              hasError && [
                'border-rose-500 focus:border-rose-500 focus:ring-rose-500/20',
                'dark:border-rose-400 dark:focus:border-rose-400 dark:focus:ring-rose-400/20',
              ],
              startAddon && 'ps-10',
              endAddon && 'pe-10',
              className
            )}
            {...props}
          />

          {/* End addon */}
          {endAddon && (
            <span
              className={cn(
                'absolute end-0 flex items-center justify-center',
                'pe-3 text-slate-400 dark:text-slate-500'
              )}
              aria-hidden="true"
            >
              {endAddon}
            </span>
          )}
        </div>

        {/* Error message */}
        {error && (
          <p
            id={errorId}
            role="alert"
            className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1"
          >
            <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z"
                clipRule="evenodd"
              />
            </svg>
            {error}
          </p>
        )}

        {/* Helper text */}
        {!error && helperText && (
          <p
            id={helperId}
            className="text-xs text-slate-500 dark:text-slate-400"
          >
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export { Input, inputVariants };
