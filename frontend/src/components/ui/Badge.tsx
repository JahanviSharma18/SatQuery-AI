import type { HTMLAttributes, ReactNode } from 'react';

export type BadgeVariant =
  | 'cyan'
  | 'blue'
  | 'success'
  | 'warning'
  | 'error'
  | 'neutral';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  dot?: boolean;
  icon?: ReactNode;
}

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  cyan: 'bg-[#22D3EE]/12 text-[#22D3EE] border-[#22D3EE]/30',
  blue: 'bg-[#3B82F6]/15 text-blue-300 border-[#3B82F6]/30',
  success: 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30',
  warning: 'bg-amber-500/12 text-amber-300 border-amber-500/30',
  error: 'bg-rose-500/12 text-rose-300 border-rose-500/30',
  neutral: 'bg-slate-700/40 text-slate-300 border-slate-600/50',
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  cyan: 'bg-[#22D3EE]',
  blue: 'bg-[#3B82F6]',
  success: 'bg-emerald-400',
  warning: 'bg-amber-400',
  error: 'bg-rose-400',
  neutral: 'bg-slate-400',
};

export function Badge({
  variant = 'neutral',
  dot = false,
  icon,
  className = '',
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide whitespace-nowrap ${BADGE_CLASSES[variant]} ${className}`}
      {...props}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${DOT_CLASSES[variant]}`}
          aria-hidden="true"
        />
      )}
      {icon && <span className="inline-flex shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
