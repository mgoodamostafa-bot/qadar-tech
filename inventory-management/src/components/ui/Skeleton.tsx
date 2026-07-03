import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

/* ─── Skeleton Variants ─── */
const skeletonVariants = cva(
  [
    'animate-pulse',
    'bg-slate-200 dark:bg-slate-700',
  ].join(' '),
  {
    variants: {
      variant: {
        text: 'rounded-md h-4 w-full',
        circular: 'rounded-full',
        rectangular: 'rounded-lg',
      },
    },
    defaultVariants: {
      variant: 'text',
    },
  }
);

/* ─── Types ─── */
export interface SkeletonProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof skeletonVariants> {
  /** Custom width (CSS value, e.g., '200px', '50%') */
  width?: string | number;
  /** Custom height (CSS value, e.g., '20px', '3rem') */
  height?: string | number;
  /** Number of skeleton lines to render (for text variant) */
  lines?: number;
}

/* ─── Component ─── */
const Skeleton = React.forwardRef<HTMLDivElement, SkeletonProps>(
  ({ className, variant = 'text', width, height, lines = 1, style, ...props }, ref) => {
    const inlineStyle: React.CSSProperties = {
      ...style,
      ...(width != null ? { width: typeof width === 'number' ? `${width}px` : width } : {}),
      ...(height != null ? { height: typeof height === 'number' ? `${height}px` : height } : {}),
    };

    // Circular variant needs equal width & height
    if (variant === 'circular' && width && !height) {
      inlineStyle.height = inlineStyle.width;
    }

    // Multiple lines for text variant
    if (variant === 'text' && lines > 1) {
      return (
        <div className="flex flex-col gap-2" role="status" aria-label="جارٍ التحميل">
          {Array.from({ length: lines }).map((_, i) => (
            <div
              key={i}
              ref={i === 0 ? ref : undefined}
              className={cn(
                skeletonVariants({ variant }),
                className
              )}
              style={{
                ...inlineStyle,
                // Last line is shorter for a more natural look
                ...(i === lines - 1 ? { width: '75%' } : {}),
              }}
              {...props}
            />
          ))}
          <span className="sr-only">جارٍ التحميل</span>
        </div>
      );
    }

    return (
      <div
        ref={ref}
        role="status"
        aria-label="جارٍ التحميل"
        className={cn(skeletonVariants({ variant }), className)}
        style={inlineStyle}
        {...props}
      >
        <span className="sr-only">جارٍ التحميل</span>
      </div>
    );
  }
);

Skeleton.displayName = 'Skeleton';

export { Skeleton, skeletonVariants };
