import type { InputHTMLAttributes, ReactNode, TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

interface InputFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
  rightAdornment?: ReactNode;
}

export function InputField({
  label,
  error,
  hint,
  rightAdornment,
  id,
  className,
  ...props
}: InputFieldProps) {
  const inputId = id ?? `field-${label.toLowerCase().replace(/\s+/g, '-')}`;

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={inputId}
        className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
      >
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={inputId}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${inputId}-error` : hint ? `${inputId}-hint` : undefined}
          className={cn(
            'w-full rounded-xl border bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] placeholder:text-[var(--text-muted)] transition-colors',
            error
              ? 'border-[#B6645C] focus-visible:outline-[#9E4F47]'
              : 'border-[var(--border-warm)] hover:border-[#CFC1AE]',
            rightAdornment ? 'pr-11' : '',
            className
          )}
          {...props}
        />
        {rightAdornment && (
          <div className="absolute right-2.5 flex items-center">{rightAdornment}</div>
        )}
      </div>
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-[#9E4F47]">
          {error}
        </p>
      )}
      {!error && hint && (
        <p id={`${inputId}-hint`} className="text-xs text-[var(--text-muted)]">
          {hint}
        </p>
      )}
    </div>
  );
}

interface TextAreaFieldProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function TextAreaField({
  label,
  error,
  hint,
  id,
  className,
  ...props
}: TextAreaFieldProps) {
  const fieldId = id ?? `textarea-${label.toLowerCase().replace(/\s+/g, '-')}`;
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={fieldId}
        className="block text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]"
      >
        {label}
      </label>
      <textarea
        id={fieldId}
        aria-invalid={Boolean(error)}
        className={cn(
          'w-full rounded-xl border bg-[var(--bg-card)] px-3.5 py-2.5 text-sm text-[var(--text-strong)] placeholder:text-[var(--text-muted)] transition-colors resize-y min-h-[88px]',
          error ? 'border-[#B6645C]' : 'border-[var(--border-warm)] hover:border-[#CFC1AE]',
          className
        )}
        {...props}
      />
      {error && <p className="text-xs text-[#9E4F47]">{error}</p>}
      {!error && hint && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
    </div>
  );
}
