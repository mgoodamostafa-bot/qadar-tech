import React from 'react';
import { cn } from '@/lib/utils';

/* ─── Badge Variant Styles ─── */
const badgeVariantClasses: Record<string, string> = {
  primary:
    'bg-cyan-100 text-cyan-700 dark:bg-cyan-500/15 dark:text-cyan-300',
  success:
    'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  warning:
    'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  danger:
    'bg-rose-100 text-rose-700 dark:bg-rose-500/15 dark:text-rose-300',
};

/* ─── Types ─── */
export interface PageHeaderBadge {
  label: string;
  variant?: 'primary' | 'success' | 'warning' | 'danger';
}

export interface PageHeaderBreadcrumb {
  label: string;
  href?: string;
}

export interface PageHeaderProps extends React.HTMLAttributes<HTMLDivElement> {
  /** Page title (Arabic) */
  title: string;
  /** Optional description below title */
  description?: string;
  /** Icon component displayed beside the title (right side in RTL) */
  icon?: React.ComponentType<{ className?: string }>;
  /** Action buttons rendered on the opposite side (left in RTL) */
  actions?: React.ReactNode;
  /** Badge rendered next to the title (e.g. "156 منتج") */
  badge?: PageHeaderBadge;
  /** Breadcrumb trail above the title */
  breadcrumb?: PageHeaderBreadcrumb[];
  /** Children slot for search/filter bar below the header */
  children?: React.ReactNode;
}

/* ─── Component ─── */
const PageHeader = React.forwardRef<HTMLDivElement, PageHeaderProps>(
  (
    {
      className,
      title,
      description,
      icon: Icon,
      actions,
      badge,
      breadcrumb,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <div
        ref={ref}
        className={cn(
          'animate-in fade-in slide-in-from-bottom-4 duration-300 fill-mode-both',
          'mb-6',
          className
        )}
        dir="rtl"
        {...props}
      >
        {/* ── Breadcrumb ── */}
        {breadcrumb && breadcrumb.length > 0 && (
          <nav
            aria-label="شريط التنقل"
            className="flex items-center gap-1.5 text-sm text-slate-400 dark:text-slate-500 mb-3"
          >
            {breadcrumb.map((crumb, index) => (
              <React.Fragment key={index}>
                {index > 0 && (
                  <svg
                    className="w-3.5 h-3.5 text-slate-300 dark:text-slate-600 rotate-180"
                    fill="none"
                    viewBox="0 0 24 24"
                    strokeWidth={2}
                    stroke="currentColor"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.25 4.5l7.5 7.5-7.5 7.5"
                    />
                  </svg>
                )}
                {crumb.href ? (
                  <a
                    href={crumb.href}
                    className="hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors"
                  >
                    {crumb.label}
                  </a>
                ) : (
                  <span
                    className={cn(
                      index === breadcrumb.length - 1
                        ? 'text-slate-600 dark:text-slate-300 font-medium'
                        : ''
                    )}
                  >
                    {crumb.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}

        {/* ── Main Row: Title + Actions ── */}
        <div className="flex items-start justify-between gap-4 flex-wrap">
          {/* Title group */}
          <div className="flex items-center gap-3 min-w-0">
            {/* Icon */}
            {Icon && (
              <div
                className={cn(
                  'flex items-center justify-center shrink-0',
                  'w-10 h-10 rounded-xl',
                  'bg-cyan-100 text-cyan-600',
                  'dark:bg-cyan-500/10 dark:text-cyan-400'
                )}
              >
                <Icon className="w-5 h-5" />
              </div>
            )}

            {/* Text */}
            <div className="min-w-0">
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1
                  className={cn(
                    'text-xl md:text-2xl font-black tracking-tight',
                    'text-slate-800 dark:text-slate-50'
                  )}
                >
                  {title}
                </h1>
                {badge && (
                  <span
                    className={cn(
                      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold',
                      badgeVariantClasses[badge.variant || 'primary']
                    )}
                  >
                    {badge.label}
                  </span>
                )}
              </div>
              {description && (
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                  {description}
                </p>
              )}
            </div>
          </div>

          {/* Actions */}
          {actions && (
            <div className="flex items-center gap-2 shrink-0">
              {actions}
            </div>
          )}
        </div>

        {/* ── Children (filter bar, search, etc.) ── */}
        {children && (
          <div className="mt-4">
            {children}
          </div>
        )}
      </div>
    );
  }
);

PageHeader.displayName = 'PageHeader';

export { PageHeader };
