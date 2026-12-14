import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/utils';

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-card border border-line bg-surface p-6 shadow-[var(--shadow)] backdrop-blur-xl',
        className,
      )}
      {...props}
    />
  );
}
