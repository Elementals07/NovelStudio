import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'gold';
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
    'inline-flex items-center justify-center gap-2 font-semibold rounded-full border transition-all duration-150 cursor-pointer active:scale-[0.97] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-gold)]';

  const sizes: Record<ButtonSize, string> = {
    sm: 'h-9 px-4 text-[13.5px]',
    md: 'h-10 px-5 text-[14.5px]',
  };

  const variants: Record<ButtonVariant, string> = {
    primary:
      'shimmer bg-[linear-gradient(135deg,var(--accent-primary)_0%,#7a5cff_58%,var(--accent-primary-hover)_100%)] text-white border-[var(--accent-gold)]/50 hover:border-[var(--accent-gold)] shadow-[var(--shadow-glow)] hover:shadow-[0_6px_20px_rgba(91,61,232,0.36)]',
    gold:
      'bg-[linear-gradient(135deg,var(--accent-gold-strong)_0%,var(--accent-gold)_48%,var(--accent-gold-bright)_100%)] text-[#241a08] border-[var(--accent-gold-bright)]/70 hover:brightness-105 shadow-[var(--shadow-gold)] font-bold',
    secondary:
      'bg-[var(--bg-surface)] text-[var(--text-primary)] border-[var(--border-strong)] hover:bg-[var(--bg-subtle)] hover:border-[var(--accent-gold)] shadow-[var(--shadow-card)]',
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
  | 'pink'
  | 'gold';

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
      'bg-[rgba(194,89,63,0.14)] text-[var(--accent-warm)] border-transparent',
    success:
      'bg-[rgba(15,122,61,0.14)] text-[var(--status-success)] border-transparent',
    warning:
      'bg-[rgba(178,106,10,0.14)] text-[var(--status-warning)] border-transparent',
    danger:
      'bg-[rgba(179,38,30,0.12)] text-[var(--status-danger)] border-transparent',
    violet:
      'bg-[rgba(91,61,232,0.12)] text-[var(--mod-progression)] border-transparent',
    coral:
      'bg-[rgba(194,89,63,0.14)] text-[var(--mod-characters)] border-transparent',
    cyan:
      'bg-[rgba(15,122,82,0.12)] text-[var(--mod-world)] border-transparent',
    mint:
      'bg-[rgba(15,122,61,0.12)] text-[var(--mod-timeline)] border-transparent',
    amber:
      'bg-[rgba(196,122,18,0.14)] text-[var(--mod-planning)] border-transparent',
    pink:
      'bg-[rgba(192,42,106,0.12)] text-[var(--mod-relationships)] border-transparent',
    gold:
      'bg-[var(--accent-gold-soft)] text-[var(--accent-gold-strong)] border-[var(--border-gold)]',
  };

  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-1 text-[12px] font-semibold rounded-full border leading-none ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

interface OrnamentProps {
  className?: string;
}

export function Ornament({ className = '' }: OrnamentProps) {
  return (
    <div
      className={`flex items-center justify-center gap-2 ${className}`}
      aria-hidden="true"
    >
      <span className="h-px w-10 bg-gradient-to-r from-transparent to-[var(--accent-gold)]/70" />
      <span className="text-[10px] leading-none text-[var(--accent-gold)]">◆</span>
      <span className="h-px w-10 bg-gradient-to-l from-transparent to-[var(--accent-gold)]/70" />
    </div>
  );
}

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
  align?: 'left' | 'center';
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  className = '',
}: SectionHeadingProps) {
  return (
    <div
      className={`flex flex-wrap items-end justify-between gap-4 ${
        align === 'center' ? 'flex-col text-center items-center' : ''
      } ${className}`}
    >
      <div className={align === 'center' ? 'space-y-1.5' : 'space-y-1.5'}>
        {eyebrow && (
          <div className="font-display text-[11px] uppercase tracking-[0.22em] text-[var(--accent-gold-strong)]">
            {eyebrow}
          </div>
        )}
        <h2 className="font-editorial text-[26px] md:text-[30px] font-semibold text-[var(--text-primary)] m-0 leading-tight">
          {title}
        </h2>
        {description && (
          <p className="text-[14.5px] text-[var(--text-secondary)] m-0 max-w-2xl">
            {description}
          </p>
        )}
      </div>
      {action}
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-14 px-6 text-center border border-dashed border-[var(--border-gold)] rounded-[18px] bg-[var(--bg-surface)] parchment-grain shadow-[var(--shadow-card)] animate-fade-up">
      <Ornament className="mb-4" />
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
