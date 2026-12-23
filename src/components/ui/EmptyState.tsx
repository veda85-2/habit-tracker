import type { ReactNode } from 'react';
import { Sparkles } from 'lucide-react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center rounded-3xl border border-dashed border-[var(--border-warm)] bg-[var(--bg-card)]/80 px-6 py-10 sm:py-12',
        className
      )}
    >
      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--violet-soft)] text-[#762BEE]">
        {icon ?? <Sparkles className="h-5 w-5" />}
      </div>
      <h3 className="font-editorial text-lg font-bold text-[var(--text-strong)]">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm leading-relaxed text-[var(--text-secondary)]">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
