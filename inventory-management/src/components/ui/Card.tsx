import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/* ─── Card Variants ─── */
const cardVariants = cva(
  [
    'rounded-xl border text-slate-800',
    'transition-all duration-200 ease-in-out',
    'dark:text-slate-100',
  ].join(' '),
  {
    variants: {
      variant: {
        default: [
          'bg-white border-slate-200 shadow-sm',
          'dark:bg-slate-900 dark:border-slate-800',
        ].join(' '),
        elevated: [
          'bg-white border-slate-200 shadow-lg',
          'dark:bg-slate-900 dark:border-slate-800 dark:shadow-2xl',
        ].join(' '),
        outlined: [
          'bg-transparent border-slate-300',
          'dark:bg-transparent dark:border-slate-700',
        ].join(' '),
        interactive: [
          'bg-white border-slate-200 shadow-sm cursor-pointer',
          'hover:shadow-md hover:-translate-y-0.5 hover:border-cyan-200',
          'active:translate-y-0 active:shadow-sm',
          'dark:bg-slate-900 dark:border-slate-800',
          'dark:hover:border-cyan-800 dark:hover:shadow-cyan-950/30',
        ].join(' '),
      },
      padding: {
        none: 'p-0',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'none',
    },
  }
);

/* ─── Card ─── */
export interface CardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

const Card = React.forwardRef<HTMLDivElement, CardProps>(
  ({ className, variant, padding, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(cardVariants({ variant, padding }), className)}
      {...props}
    />
  )
);
Card.displayName = 'Card';

/* ─── Card Header ─── */
const CardHeader = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn('flex flex-col gap-1.5 p-6 pb-0', className)}
    {...props}
  />
));
CardHeader.displayName = 'CardHeader';

/* ─── Card Title ─── */
const CardTitle = React.forwardRef<
  HTMLHeadingElement,
  React.HTMLAttributes<HTMLHeadingElement>
>(({ className, ...props }, ref) => (
  <h3
    ref={ref}
    className={cn(
      'text-lg font-bold leading-tight tracking-tight text-slate-900',
      'dark:text-slate-50',
      className
    )}
    {...props}
  />
));
CardTitle.displayName = 'CardTitle';

/* ─── Card Description ─── */
const CardDescription = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement>
>(({ className, ...props }, ref) => (
  <p
    ref={ref}
    className={cn(
      'text-sm text-slate-500 dark:text-slate-400',
      className
    )}
    {...props}
  />
));
CardDescription.displayName = 'CardDescription';

/* ─── Card Content ─── */
const CardContent = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div ref={ref} className={cn('p-6', className)} {...props} />
));
CardContent.displayName = 'CardContent';

/* ─── Card Footer ─── */
const CardFooter = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement>
>(({ className, ...props }, ref) => (
  <div
    ref={ref}
    className={cn(
      'flex items-center gap-3 p-6 pt-0',
      'border-t border-slate-100 dark:border-slate-800',
      className
    )}
    {...props}
  />
));
CardFooter.displayName = 'CardFooter';

export {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  cardVariants,
};
