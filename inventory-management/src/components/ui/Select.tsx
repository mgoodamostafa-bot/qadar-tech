import React, { useCallback, useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

/* ─── Chevron Icon ─── */
const ChevronDown: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
  </svg>
);

/* ─── Check Icon ─── */
const CheckIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
  </svg>
);

/* ─── Types ─── */
export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps {
  /** Options to display */
  options: SelectOption[];
  /** Currently selected value */
  value?: string;
  /** Called when selection changes */
  onChange?: (value: string) => void;
  /** Placeholder text */
  placeholder?: string;
  /** Label text */
  label?: string;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Additional className */
  className?: string;
  /** ID for the select */
  id?: string;
  /** Name attribute */
  name?: string;
}

/* ─── Component ─── */
const Select: React.FC<SelectProps> = ({
  options = [],
  value,
  onChange,
  placeholder = 'اختر...',
  label,
  error,
  helperText,
  disabled = false,
  className,
  id,
  name,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxRef = useRef<HTMLUListElement>(null);
  const generatedId = React.useId();
  const selectId = id || generatedId;
  const listboxId = `${selectId}-listbox`;
  const errorId = error ? `${selectId}-error` : undefined;
  const helperId = helperText ? `${selectId}-helper` : undefined;

  const selectedOption = options.find((o) => o.value === value);
  const hasError = !!error;

  // Close on click-outside
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  // Scroll highlighted item into view
  useEffect(() => {
    if (isOpen && highlightedIndex >= 0 && listboxRef.current) {
      const item = listboxRef.current.children[highlightedIndex] as HTMLElement;
      item?.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isOpen]);

  const toggle = useCallback(() => {
    if (!disabled) {
      setIsOpen((prev) => !prev);
      if (!isOpen) {
        const idx = options.findIndex((o) => o.value === value);
        setHighlightedIndex(idx >= 0 ? idx : 0);
      }
    }
  }, [disabled, isOpen, options, value]);

  const selectOption = useCallback(
    (opt: SelectOption) => {
      if (!opt.disabled) {
        onChange?.(opt.value);
        setIsOpen(false);
      }
    },
    [onChange]
  );

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (disabled) return;

      switch (e.key) {
        case 'Enter':
        case ' ':
          e.preventDefault();
          if (isOpen && highlightedIndex >= 0) {
            const opt = options[highlightedIndex];
            if (opt && !opt.disabled) selectOption(opt);
          } else {
            setIsOpen(true);
          }
          break;
        case 'ArrowDown':
          e.preventDefault();
          if (!isOpen) {
            setIsOpen(true);
          } else {
            setHighlightedIndex((prev) => {
              let next = prev + 1;
              while (next < options.length && options[next].disabled) next++;
              return next < options.length ? next : prev;
            });
          }
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (!isOpen) {
            setIsOpen(true);
          } else {
            setHighlightedIndex((prev) => {
              let next = prev - 1;
              while (next >= 0 && options[next].disabled) next--;
              return next >= 0 ? next : prev;
            });
          }
          break;
        case 'Escape':
          setIsOpen(false);
          break;
        case 'Home':
          e.preventDefault();
          setHighlightedIndex(0);
          break;
        case 'End':
          e.preventDefault();
          setHighlightedIndex(options.length - 1);
          break;
      }
    },
    [disabled, isOpen, highlightedIndex, options, selectOption]
  );

  return (
    <div className={cn('flex flex-col gap-1.5', className)} ref={containerRef}>
      {/* Label */}
      {label && (
        <label
          htmlFor={selectId}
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

      {/* Hidden native select for form compatibility */}
      {name && (
        <select name={name} value={value || ''} onChange={() => {}} className="sr-only" tabIndex={-1} aria-hidden="true">
          <option value="">{placeholder}</option>
          {options.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>
      )}

      {/* Custom trigger */}
      <div className="relative">
        <button
          id={selectId}
          type="button"
          role="combobox"
          aria-expanded={isOpen}
          aria-haspopup="listbox"
          aria-controls={listboxId}
          aria-invalid={hasError}
          aria-describedby={[errorId, helperId].filter(Boolean).join(' ') || undefined}
          disabled={disabled}
          onClick={toggle}
          onKeyDown={handleKeyDown}
          className={cn(
            'w-full h-10 px-4 text-sm text-start',
            'rounded-lg border outline-none',
            'flex items-center justify-between gap-2',
            'transition-all duration-200',
            'disabled:cursor-not-allowed disabled:opacity-50',
            hasError
              ? [
                  'border-rose-500 focus:ring-2 focus:ring-rose-500/20',
                  'dark:border-rose-400 dark:focus:ring-rose-400/20',
                ]
              : [
                  'border-slate-300 bg-white text-slate-900',
                  'hover:border-slate-400',
                  'focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20',
                  'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100',
                  'dark:hover:border-slate-600',
                  'dark:focus:border-cyan-400 dark:focus:ring-cyan-400/20',
                ]
          )}
        >
          <span className={cn(!selectedOption && 'text-slate-400 dark:text-slate-500')}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
          <ChevronDown
            className={cn(
              'w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200',
              isOpen && 'rotate-180'
            )}
          />
        </button>

        {/* Dropdown */}
        {isOpen && (
          <ul
            ref={listboxRef}
            id={listboxId}
            role="listbox"
            className={cn(
              'absolute z-50 mt-1 w-full',
              'max-h-60 overflow-auto',
              'rounded-lg border border-slate-200 bg-white shadow-lg',
              'py-1',
              'animate-in fade-in slide-in-from-top-2 duration-150',
              'dark:border-slate-700 dark:bg-slate-900'
            )}
          >
            {options.length === 0 ? (
              <li className="px-4 py-2 text-sm text-slate-400 dark:text-slate-500 text-center">
                لا توجد خيارات
              </li>
            ) : (
              options.map((opt, idx) => (
                <li
                  key={opt.value}
                  role="option"
                  aria-selected={opt.value === value}
                  aria-disabled={opt.disabled}
                  className={cn(
                    'flex items-center justify-between px-4 py-2 text-sm cursor-pointer',
                    'transition-colors duration-100',
                    opt.value === value && 'text-cyan-600 dark:text-cyan-400 font-medium',
                    opt.disabled && 'opacity-40 cursor-not-allowed',
                    idx === highlightedIndex && 'bg-slate-100 dark:bg-slate-800',
                    !opt.disabled && idx !== highlightedIndex && 'hover:bg-slate-50 dark:hover:bg-slate-800/60',
                    'text-slate-700 dark:text-slate-300'
                  )}
                  onClick={() => selectOption(opt)}
                  onMouseEnter={() => !opt.disabled && setHighlightedIndex(idx)}
                >
                  <span>{opt.label}</span>
                  {opt.value === value && (
                    <CheckIcon className="w-4 h-4 text-cyan-500 dark:text-cyan-400" />
                  )}
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      {/* Error */}
      {error && (
        <p id={errorId} role="alert" className="text-xs text-rose-600 dark:text-rose-400 flex items-center gap-1">
          <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
          </svg>
          {error}
        </p>
      )}

      {/* Helper text */}
      {!error && helperText && (
        <p id={helperId} className="text-xs text-slate-500 dark:text-slate-400">
          {helperText}
        </p>
      )}
    </div>
  );
};

Select.displayName = 'Select';

export { Select };
