import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
}

export function Button({
  variant = 'secondary',
  size = 'md',
  className = '',
  children,
  ...props
}: ButtonProps) {
  const base =
    'inline-flex items-center justify-center gap-1.5 font-medium rounded-full border transition-all duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]';

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-8 px-3.5 text-[12.5px]',
    md: 'h-9 px-4 text-[13px]',
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-[var(--accent-primary)] text-[var(--bg-surface)] border-transparent hover:bg-[var(--accent-primary-hover)] shadow-xs',
    secondary:
      'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
    ghost:
      'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
    danger:
      'bg-transparent text-[var(--status-danger)] border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]',
  };

  return (
    <button
      className={`${base} ${sizes[size]} ${variants[variant]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Input({ label, id, className = '', ...props }: InputProps) {
  return (
    <div className="flex flex-col gap-1.5">
      {label && (
        <label
          htmlFor={id}
          className="text-[12px] font-medium text-[var(--text-secondary)]"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`h-9 px-3 rounded-[8px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[13px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] transition-colors ${className}`}
        {...props}
      />
    </div>
  );
}

type BadgeTone = 'neutral' | 'accent' | 'warm' | 'success' | 'warning' | 'danger';

interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}

export function Badge({ tone = 'neutral', children, className = '' }: BadgeProps) {
  const tones: Record<BadgeTone, string> = {
    neutral:
      'bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-default)]',
    accent:
      'bg-[var(--accent-subtle)] text-[var(--text-primary)] border-transparent',
    warm:
      'bg-[var(--bg-subtle)] text-[var(--accent-warm)] border-[var(--border-default)]',
    success:
      'bg-transparent text-[var(--status-success)] border-[var(--border-default)]',
    warning:
      'bg-transparent text-[var(--status-warning)] border-[var(--border-default)]',
    danger:
      'bg-transparent text-[var(--status-danger)] border-[var(--border-default)]',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 text-[11px] font-medium rounded-full border leading-none ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center border border-dashed border-[var(--border-strong)] rounded-[14px] bg-[var(--bg-surface)]">
      <p className="font-editorial text-[20px] font-medium text-[var(--text-primary)] m-0">
        {title}
      </p>
      <p className="text-[13px] text-[var(--text-secondary)] mt-1.5 mb-5 max-w-md">
        {description}
      </p>
      {action}
    </div>
  );
}
