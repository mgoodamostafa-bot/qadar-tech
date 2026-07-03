import React, { useCallback, useEffect, useRef } from 'react';
import { cn } from '@/lib/utils';

/* ─── Variant icon & color maps ─── */

interface VariantConfig {
  icon: React.ReactNode;
  bgRing: string;
  confirmBtn: string;
}

const variantConfigs: Record<string, VariantConfig> = {
  danger: {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0" />
      </svg>
    ),
    bgRing: 'bg-rose-100 text-rose-600 dark:bg-rose-500/10 dark:text-rose-400',
    confirmBtn:
      'bg-rose-600 text-white hover:bg-rose-700 focus-visible:ring-rose-500 dark:bg-rose-500 dark:hover:bg-rose-400',
  },
  warning: {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
      </svg>
    ),
    bgRing: 'bg-amber-100 text-amber-600 dark:bg-amber-500/10 dark:text-amber-400',
    confirmBtn:
      'bg-amber-600 text-white hover:bg-amber-700 focus-visible:ring-amber-500 dark:bg-amber-500 dark:hover:bg-amber-400 dark:text-neutral-950',
  },
  info: {
    icon: (
      <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M11.25 11.25l.041-.02a.75.75 0 011.063.852l-.708 2.836a.75.75 0 001.063.853l.041-.021M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-9-3.75h.008v.008H12V8.25z" />
      </svg>
    ),
    bgRing: 'bg-cyan-100 text-cyan-600 dark:bg-cyan-500/10 dark:text-cyan-400',
    confirmBtn:
      'bg-cyan-600 text-white hover:bg-cyan-700 focus-visible:ring-cyan-500 dark:bg-cyan-500 dark:hover:bg-cyan-400 dark:text-neutral-950',
  },
};

/* ─── Spinner ─── */
const Spinner: React.FC = () => (
  <svg
    className="animate-spin w-4 h-4"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

/* ─── Types ─── */
export interface ConfirmDialogProps {
  /** Whether dialog is open */
  isOpen: boolean;
  /** Called when dialog should close */
  onClose: () => void;
  /** Called when user confirms */
  onConfirm: () => void;
  /** Dialog title (Arabic) */
  title: string;
  /** Dialog description (Arabic) */
  description?: string;
  /** Confirm button label — default: 'تأكيد' */
  confirmLabel?: string;
  /** Cancel button label — default: 'إلغاء' */
  cancelLabel?: string;
  /** Visual variant controlling icon & colors */
  variant?: 'danger' | 'warning' | 'info';
  /** Whether the confirm action is in progress */
  loading?: boolean;
}

/* ─── Component ─── */
const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'تأكيد',
  cancelLabel = 'إلغاء',
  variant = 'danger',
  loading = false,
}) => {
  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelBtnRef = useRef<HTMLButtonElement>(null);
  const config = variantConfigs[variant];

  /* ── Keyboard: Escape closes, Enter confirms ── */
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !loading) {
        onClose();
      }
      if (e.key === 'Enter' && !loading) {
        e.preventDefault();
        onConfirm();
      }
    },
    [onClose, onConfirm, loading]
  );

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
      // Focus cancel button by default for safety
      cancelBtnRef.current?.focus();
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-dialog-title"
      aria-describedby={description ? 'confirm-dialog-desc' : undefined}
      dir="rtl"
    >
      {/* Backdrop with blur */}
      <div
        className={cn(
          'absolute inset-0 bg-black/50 backdrop-blur-sm',
          'animate-in fade-in duration-200'
        )}
        onClick={!loading ? onClose : undefined}
        aria-hidden="true"
      />

      {/* Dialog panel */}
      <div
        ref={dialogRef}
        className={cn(
          'relative z-10 w-full max-w-md',
          'bg-white dark:bg-slate-900',
          'dark:bg-gradient-to-b dark:from-slate-900 dark:to-slate-900/95',
          'rounded-2xl shadow-2xl',
          'border border-slate-200 dark:border-slate-800',
          'animate-in fade-in zoom-in-95 duration-200',
          'p-6'
        )}
      >
        {/* Icon */}
        <div className="mb-4">
          <div
            className={cn(
              'mx-auto flex h-12 w-12 items-center justify-center rounded-full',
              config.bgRing
            )}
          >
            {config.icon}
          </div>
        </div>

        {/* Title */}
        <h2
          id="confirm-dialog-title"
          className="text-lg font-bold text-center text-slate-900 dark:text-slate-50 mb-2"
        >
          {title}
        </h2>

        {/* Description */}
        {description && (
          <p
            id="confirm-dialog-desc"
            className="text-sm text-center text-slate-500 dark:text-slate-400 mb-6 leading-relaxed"
          >
            {description}
          </p>
        )}

        {/* Action buttons */}
        <div className="flex items-center gap-3 mt-4">
          {/* Confirm */}
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            className={cn(
              'flex-1 inline-flex items-center justify-center gap-2',
              'h-10 px-4 rounded-lg text-sm font-semibold',
              'transition-all duration-200 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2',
              'disabled:pointer-events-none disabled:opacity-60',
              config.confirmBtn
            )}
          >
            {loading ? (
              <>
                <Spinner />
                <span>جارٍ التنفيذ...</span>
              </>
            ) : (
              confirmLabel
            )}
          </button>

          {/* Cancel */}
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onClose}
            disabled={loading}
            className={cn(
              'flex-1 inline-flex items-center justify-center',
              'h-10 px-4 rounded-lg text-sm font-semibold',
              'border border-slate-300 bg-transparent text-slate-700 shadow-sm',
              'hover:bg-slate-50 hover:border-slate-400',
              'dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:border-slate-500',
              'transition-all duration-200 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2',
              'disabled:pointer-events-none disabled:opacity-50'
            )}
          >
            {cancelLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

ConfirmDialog.displayName = 'ConfirmDialog';

export { ConfirmDialog };
