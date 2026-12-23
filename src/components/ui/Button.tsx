import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'rose' | 'coral';
  size?: 'sm' | 'md' | 'lg';
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
  loading?: boolean;
}

export function Button({
  variant = 'primary',
  size = 'md',
  leftIcon,
  rightIcon,
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const variantClasses: Record<NonNullable<ButtonProps['variant']>, string> = {
    primary:
      'bg-[#762BEE] text-[#FFF9FC] hover:bg-[#6420D6] shadow-[0_8px_22px_-8px_rgba(118,43,238,0.55)] border border-transparent',
    coral:
      'bg-[#FF686B] text-[#FFF9FC] hover:bg-[#F25357] shadow-[0_8px_22px_-8px_rgba(255,104,107,0.55)] border border-transparent',
    secondary:
      'bg-[var(--bg-card)] text-[var(--text-strong)] border border-[var(--border-warm)] hover:bg-[var(--bg-subtle)]',
    rose:
      'bg-[var(--coral-soft)] text-[var(--coral-deep)] border border-[#FF686B]/30 hover:opacity-90',
    ghost:
      'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-strong)] hover:bg-[var(--bg-subtle)] border border-transparent',
    danger:
      'bg-[#D93D43] text-[#FFF9FC] hover:bg-[#BD2F35] border border-transparent shadow-xs',
  };

  const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-xs rounded-full gap-1.5',
    md: 'h-10 px-5 text-sm rounded-full gap-2',
    lg: 'h-12 px-6 text-sm sm:text-base rounded-full gap-2.5',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-semibold transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed active:scale-[0.98] whitespace-nowrap',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...props}
    >
      {loading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!loading && rightIcon}
    </button>
  );
}
