import React, { useCallback, useEffect, useRef } from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/* ─── Modal Size Variants ─── */
const modalSizeVariants = cva(
  [
    'relative w-full mx-auto',
    'bg-white dark:bg-slate-900',
    'rounded-2xl shadow-2xl',
    'border border-slate-200 dark:border-slate-800',
    'flex flex-col max-h-[90vh]',
    'animate-in fade-in zoom-in-95 duration-200',
  ].join(' '),
  {
    variants: {
      size: {
        sm: 'max-w-md',
        md: 'max-w-lg',
        lg: 'max-w-2xl',
        xl: 'max-w-4xl',
        full: 'max-w-[95vw] h-[90vh]',
      },
    },
    defaultVariants: {
      size: 'md',
    },
  }
);

/* ─── Types ─── */
export interface UIModalProps extends VariantProps<typeof modalSizeVariants> {
  /** Whether the modal is open */
  isOpen: boolean;
  /** Called when the modal should close */
  onClose: () => void;
  /** Modal title */
  title?: string;
  /** Modal description (below title) */
  description?: string;
  /** Modal body content */
  children: React.ReactNode;
  /** Footer content (action buttons) */
  footer?: React.ReactNode;
  /** Whether clicking backdrop closes the modal */
  closeOnBackdrop?: boolean;
  /** Whether pressing Escape closes the modal */
  closeOnEscape?: boolean;
  /** Whether to show the X close button */
  showCloseButton?: boolean;
  /** Additional className for the modal content */
  className?: string;
}

/* ─── Close Icon ─── */
const CloseIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
  </svg>
);

/* ─── Component ─── */
const UIModal: React.FC<UIModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  children,
  footer,
  size = 'md',
  closeOnBackdrop = true,
  closeOnEscape = true,
  showCloseButton = true,
  className,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);

  // Handle Escape key
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === 'Escape' && closeOnEscape) {
        onClose();
      }
    },
    [onClose, closeOnEscape]
  );

  // Listen for Escape
  useEffect(() => {
    if (isOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, handleKeyDown]);

  // Lock body scroll & focus modal on open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      // Focus the modal container ONLY once when it opens
      modalRef.current?.focus();
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? 'ui-modal-title' : undefined}
      aria-describedby={description ? 'ui-modal-desc' : undefined}
      dir="rtl"
    >
      {/* Backdrop */}
      <div
        className={cn(
          'absolute inset-0 bg-black/50 backdrop-blur-sm',
          'animate-in fade-in duration-200'
        )}
        onClick={closeOnBackdrop ? onClose : undefined}
        aria-hidden="true"
      />

      {/* Modal panel */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className={cn(modalSizeVariants({ size }), className)}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div
            className={cn(
              'flex items-start justify-between gap-4 p-6 pb-0',
              (title || description) && 'pb-4 border-b border-slate-100 dark:border-slate-800'
            )}
          >
            <div className="flex-1 min-w-0">
              {title && (
                <h2
                  id="ui-modal-title"
                  className="text-lg font-bold text-slate-900 dark:text-slate-50"
                >
                  {title}
                </h2>
              )}
              {description && (
                <p
                  id="ui-modal-desc"
                  className="mt-1 text-sm text-slate-500 dark:text-slate-400"
                >
                  {description}
                </p>
              )}
            </div>
            {showCloseButton && (
              <button
                type="button"
                onClick={onClose}
                className={cn(
                  'flex items-center justify-center w-8 h-8 rounded-lg shrink-0',
                  'text-slate-400 hover:text-slate-600 hover:bg-slate-100',
                  'dark:hover:text-slate-300 dark:hover:bg-slate-800',
                  'transition-colors duration-150',
                  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500'
                )}
                aria-label="إغلاق"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            )}
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div
            className={cn(
              'flex items-center justify-end gap-3 p-6 pt-4',
              'border-t border-slate-100 dark:border-slate-800'
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

UIModal.displayName = 'UIModal';

export { UIModal, modalSizeVariants };
