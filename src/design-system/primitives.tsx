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
    'inline-flex items-center justify-center gap-2 font-semibold rounded-full border transition-all duration-150 cursor-pointer active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]';

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-9 px-4 text-[13.5px]',
    md: 'h-10 px-5 text-[14.5px]',
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      'bg-[var(--accent-primary)] text-white border-transparent hover:bg-[var(--accent-primary-hover)] shadow-[0_3px_12px_rgba(91,79,233,0.24)] hover:shadow-[0_5px_16px_rgba(91,79,233,0.32)]',
    secondary:
      'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:border-[var(--accent-primary)]/40',
    ghost:
      'bg-transparent text-[var(--text-secondary)] border-transparent hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)]',
    danger:
      'bg-transparent text-[var(--status-danger)] border-[var(--border-strong)] hover:bg-[var(--status-danger)]/10 hover:border-[var(--status-danger)]/40',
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
          className="text-[13px] font-semibold text-[var(--text-secondary)]"
        >
          {label}
        </label>
      )}
      <input
        id={id}
        className={`h-10 px-3.5 rounded-[10px] bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[14.5px] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-2 focus:ring-[var(--accent-subtle)] transition-all ${className}`}
        {...props}
      />
    </div>
  );
}

type BadgeTone =
  | 'neutral'
  | 'accent'
  | 'warm'
  | 'success'
  | 'warning'
  | 'danger'
  | 'violet'
  | 'coral'
  | 'cyan'
  | 'mint'
  | 'amber'
  | 'pink';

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
      'bg-[var(--accent-subtle)] text-[var(--accent-primary)] border-transparent',
    warm:
      'bg-[rgba(232,93,74,0.12)] text-[var(--accent-warm)] border-transparent',
    success:
      'bg-[rgba(5,150,105,0.12)] text-[var(--status-success)] border-transparent',
    warning:
      'bg-[rgba(217,119,6,0.12)] text-[var(--status-warning)] border-transparent',
    danger:
      'bg-[rgba(220,38,38,0.12)] text-[var(--status-danger)] border-transparent',
    violet:
      'bg-[rgba(91,79,233,0.12)] text-[var(--mod-progression)] border-transparent',
    coral:
      'bg-[rgba(232,93,74,0.12)] text-[var(--mod-characters)] border-transparent',
    cyan:
      'bg-[rgba(13,148,136,0.12)] text-[var(--mod-world)] border-transparent',
    mint:
      'bg-[rgba(5,150,105,0.12)] text-[var(--mod-timeline)] border-transparent',
    amber:
      'bg-[rgba(217,119,6,0.13)] text-[var(--mod-planning)] border-transparent',
    pink:
      'bg-[rgba(217,70,143,0.12)] text-[var(--mod-relationships)] border-transparent',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold rounded-full border leading-none ${tones[tone]} ${className}`}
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
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center border border-dashed border-[var(--border-strong)] rounded-[18px] bg-[var(--bg-surface)] shadow-[var(--shadow-card)] animate-fade-up">
      <p className="font-editorial text-[24px] font-semibold text-[var(--text-primary)] m-0">
        {title}
      </p>
      <p className="text-[14.5px] text-[var(--text-secondary)] mt-2 mb-6 max-w-md leading-relaxed">
        {description}
      </p>
      {action}
    </div>
  );
}
