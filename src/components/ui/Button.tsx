import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'rose';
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
      'bg-[var(--btn-primary-bg)] text-[var(--btn-primary-text)] hover:opacity-92 shadow-xs border border-transparent',
    secondary:
      'bg-[var(--bg-card)] text-[var(--text-strong)] border border-[var(--border-warm)] hover:bg-[var(--bg-subtle)]',
    rose:
      'bg-[var(--rose-soft)] text-[var(--rose-deep)] border border-[var(--rose)]/45 hover:opacity-90',
    ghost:
      'bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-strong)] hover:bg-[var(--bg-subtle)] border border-transparent',
    danger:
      'bg-[#9E4F47] text-[#FFFDF9] hover:bg-[#8A413A] border border-transparent shadow-xs',
  };

  const sizeClasses: Record<NonNullable<ButtonProps['size']>, string> = {
    sm: 'h-9 px-3.5 text-xs rounded-xl gap-1.5',
    md: 'h-10 px-4.5 text-sm rounded-xl gap-2',
    lg: 'h-12 px-6 text-sm sm:text-base rounded-2xl gap-2.5',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed active:scale-[0.99] whitespace-nowrap',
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
