import React from 'react';
import { cn } from '@/lib/utils';

/* ─── Sort Direction ─── */
export type SortDirection = 'asc' | 'desc' | null;

/* ─── Sort Indicator ─── */
const SortIndicator: React.FC<{ direction: SortDirection }> = ({ direction }) => (
  <span className="inline-flex flex-col ms-1 -space-y-1" aria-hidden="true">
    <svg
      className={cn(
        'w-3 h-3 transition-colors',
        direction === 'asc' ? 'text-cyan-500' : 'text-slate-300 dark:text-slate-600'
      )}
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <path d="M8 4l4 5H4l4-5z" />
    </svg>
    <svg
      className={cn(
        'w-3 h-3 transition-colors',
        direction === 'desc' ? 'text-cyan-500' : 'text-slate-300 dark:text-slate-600'
      )}
      viewBox="0 0 16 16"
      fill="currentColor"
    >
      <path d="M8 12l-4-5h8l-4 5z" />
    </svg>
  </span>
);

/* ═══════ Table (Root) ═══════ */
export interface TableProps extends React.HTMLAttributes<HTMLTableElement> {
  /** Enable zebra striping on rows */
  striped?: boolean;
}

const Table = React.forwardRef<HTMLTableElement, TableProps>(
  ({ className, striped = false, children, ...props }, ref) => (
    <div className="w-full overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
      <table
        ref={ref}
        dir="rtl"
        className={cn(
          'w-full caption-bottom text-sm border-collapse',
          striped && '[&_tbody_tr:nth-child(even)]:bg-slate-50 dark:[&_tbody_tr:nth-child(even)]:bg-slate-800/40',
          className
        )}
        {...props}
      >
        {children}
      </table>
    </div>
  )
);
Table.displayName = 'Table';

/* ═══════ TableHeader ═══════ */
const TableHeader = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <thead
    ref={ref}
    className={cn(
      'bg-slate-50 dark:bg-slate-800/80',
      '[&_tr]:border-b [&_tr]:border-slate-200 dark:[&_tr]:border-slate-700',
      className
    )}
    {...props}
  />
));
TableHeader.displayName = 'TableHeader';

/* ═══════ TableBody ═══════ */
const TableBody = React.forwardRef<
  HTMLTableSectionElement,
  React.HTMLAttributes<HTMLTableSectionElement>
>(({ className, ...props }, ref) => (
  <tbody
    ref={ref}
    className={cn(
      '[&_tr:last-child]:border-0',
      className
    )}
    {...props}
  />
));
TableBody.displayName = 'TableBody';

/* ═══════ TableRow ═══════ */
const TableRow = React.forwardRef<
  HTMLTableRowElement,
  React.HTMLAttributes<HTMLTableRowElement>
>(({ className, ...props }, ref) => (
  <tr
    ref={ref}
    className={cn(
      'border-b border-slate-200 dark:border-slate-800',
      'transition-colors duration-150',
      'hover:bg-slate-50/80 dark:hover:bg-slate-800/50',
      'data-[state=selected]:bg-cyan-50 dark:data-[state=selected]:bg-cyan-500/10',
      className
    )}
    {...props}
  />
));
TableRow.displayName = 'TableRow';

/* ═══════ TableHead ═══════ */
export interface TableHeadProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  /** Current sort direction (null = not sorted) */
  sortDirection?: SortDirection;
  /** Whether this column is sortable */
  sortable?: boolean;
  /** Called when user clicks to sort */
  onSort?: () => void;
}

const TableHead = React.forwardRef<HTMLTableCellElement, TableHeadProps>(
  ({ className, sortable = false, sortDirection = null, onSort, children, ...props }, ref) => {
    const content = (
      <>
        {children}
        {sortable && <SortIndicator direction={sortDirection} />}
      </>
    );

    return (
      <th
        ref={ref}
        className={cn(
          'h-11 px-4 text-start text-xs font-semibold uppercase tracking-wider',
          'text-slate-500 dark:text-slate-400',
          sortable && 'cursor-pointer select-none hover:text-slate-700 dark:hover:text-slate-200 transition-colors',
          className
        )}
        onClick={sortable ? onSort : undefined}
        aria-sort={
          sortDirection === 'asc'
            ? 'ascending'
            : sortDirection === 'desc'
            ? 'descending'
            : undefined
        }
        {...props}
      >
        <span className="inline-flex items-center">{content}</span>
      </th>
    );
  }
);
TableHead.displayName = 'TableHead';

/* ═══════ TableCell ═══════ */
const TableCell = React.forwardRef<
  HTMLTableCellElement,
  React.TdHTMLAttributes<HTMLTableCellElement>
>(({ className, ...props }, ref) => (
  <td
    ref={ref}
    className={cn(
      'px-4 py-3 text-start align-middle',
      'text-slate-700 dark:text-slate-300',
      className
    )}
    {...props}
  />
));
TableCell.displayName = 'TableCell';

export {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
  SortIndicator,
};
