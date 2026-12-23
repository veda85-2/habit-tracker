import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  elevated?: boolean;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  children: ReactNode;
}

export function Card({
  elevated = false,
  padding = 'md',
  className,
  children,
  ...props
}: CardProps) {
  const padClass =
    padding === 'none'
      ? ''
      : padding === 'sm'
        ? 'p-4'
        : padding === 'lg'
          ? 'p-6 sm:p-7'
          : 'p-5 sm:p-6';

  return (
    <div
      className={cn(
        'rounded-2xl transition-colors',
        elevated ? 'editorial-card-elevated' : 'editorial-card',
        padClass,
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}
