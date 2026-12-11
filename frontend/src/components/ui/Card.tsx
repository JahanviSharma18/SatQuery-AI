import type { HTMLAttributes, ReactNode } from 'react';

export type CardVariant = 'default' | 'elevated' | 'interactive' | 'accent';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  noPadding?: boolean;
}

const VARIANT_CLASSES: Record<CardVariant, string> = {
  default:
    'bg-[#111B2D] border border-slate-400/12 shadow-[0_10px_30px_-12px_rgba(2,6,23,0.7),inset_0_1px_0_0_rgba(255,255,255,0.04)]',
  elevated:
    'bg-[#162238] border border-slate-400/18 shadow-[0_14px_34px_-12px_rgba(2,6,23,0.8),inset_0_1px_0_0_rgba(255,255,255,0.06)]',
  interactive:
    'bg-[#111B2D] border border-slate-400/12 hover:border-[#22D3EE]/35 hover:bg-[#142035] transition-all duration-200 shadow-[0_10px_30px_-12px_rgba(2,6,23,0.7)]',
  accent:
    'bg-gradient-to-b from-[#132238] to-[#111B2D] border border-[#22D3EE]/25 shadow-[0_0_28px_-10px_rgba(34,211,238,0.18),inset_0_1px_0_0_rgba(34,211,238,0.12)]',
};

export function Card({
  variant = 'default',
  noPadding = false,
  className = '',
  children,
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-xl ${VARIANT_CLASSES[variant]} ${noPadding ? '' : 'p-5'} ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export interface CardHeaderProps extends HTMLAttributes<HTMLDivElement> {
  action?: ReactNode;
}

export function CardHeader({
  action,
  className = '',
  children,
  ...props
}: CardHeaderProps) {
  return (
    <div
      className={`flex items-start justify-between gap-4 mb-4 ${className}`}
      {...props}
    >
      <div className="min-w-0 flex-1">{children}</div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function CardTitle({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={`font-[var(--sq-font-display)] text-base font-semibold text-slate-100 tracking-tight ${className}`}
      {...props}
    >
      {children}
    </h3>
  );
}

export function CardDescription({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p
      className={`text-xs text-slate-400 leading-relaxed mt-1 ${className}`}
      {...props}
    >
      {children}
    </p>
  );
}

export function CardContent({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={className} {...props}>
      {children}
    </div>
  );
}

export function CardFooter({
  className = '',
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`mt-5 pt-4 border-t border-slate-400/12 flex items-center justify-between gap-3 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
