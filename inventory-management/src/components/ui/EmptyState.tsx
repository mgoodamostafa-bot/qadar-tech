import React from 'react';
import { cn } from '@/lib/utils';

/* ─── Default Empty Icon ─── */
const DefaultIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    className={className}
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={1.5}
    aria-hidden="true"
  >
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M20.25 7.5l-.625 10.632a2.25 2.25 0 01-2.247 2.118H6.622a2.25 2.25 0 01-2.247-2.118L3.75 7.5M10 11.25h4M3.375 7.5h17.25c.621 0 1.125-.504 1.125-1.125v-1.5c0-.621-.504-1.125-1.125-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5c0 .621.504 1.125 1.125 1.125z"
    />
  </svg>
);

/* ─── Types ─── */
export interface EmptyStateAction {
  label: string;
  onClick: () => void;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface EmptyStateProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Custom icon component to display */
  icon?: React.ComponentType<{ className?: string }>;
  /** Title text (Arabic) */
  title?: string;
  /** Description text (Arabic) */
  description?: string;
  /** CTA action button */
  action?: EmptyStateAction;
}

/* ─── Component ─── */
const EmptyState = React.forwardRef<HTMLDivElement, EmptyStateProps>(
  (
    {
      className,
      icon: Icon,
      title = 'لا توجد بيانات',
      description = 'لم يتم العثور على أي عناصر. حاول تغيير معايير البحث أو إضافة عناصر جديدة.',
      action,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex flex-col items-center justify-center py-16 px-6 text-center',
          'animate-in fade-in zoom-in-95 duration-300 fill-mode-both',
          className
        )}
        role="status"
        dir="rtl"
        {...props}
      >
        {/* Icon container — 80px with light cyan bg */}
        <div
          className={cn(
            'flex items-center justify-center',
            'w-20 h-20 mb-5 rounded-2xl',
            'bg-cyan-50 text-cyan-500',
            'dark:bg-cyan-500/10 dark:text-cyan-400',
            'transition-colors duration-200'
          )}
        >
          {Icon ? (
            <Icon className="w-9 h-9" />
          ) : (
            <DefaultIcon className="w-9 h-9" />
          )}
        </div>

        {/* Title */}
        <h3
          className={cn(
            'text-lg font-bold mb-2',
            'text-slate-800 dark:text-slate-200'
          )}
        >
          {title}
        </h3>

        {/* Description */}
        <p
          className={cn(
            'text-sm max-w-sm leading-relaxed mb-6',
            'text-slate-500 dark:text-slate-400'
          )}
        >
          {description}
        </p>

        {/* CTA Button */}
        {action && (
          <button
            type="button"
            onClick={action.onClick}
            className={cn(
              'inline-flex items-center gap-2 px-5 py-2.5',
              'rounded-lg text-sm font-semibold',
              'bg-cyan-600 text-white shadow-sm',
              'hover:bg-cyan-700 hover:shadow-md',
              'dark:bg-cyan-500 dark:hover:bg-cyan-400 dark:text-neutral-950',
              'transition-all duration-200 active:scale-[0.97]',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-500 focus-visible:ring-offset-2'
            )}
          >
            {action.icon && (
              <action.icon className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{action.label}</span>
          </button>
        )}
      </div>
    );
  }
);

EmptyState.displayName = 'EmptyState';

export { EmptyState };
