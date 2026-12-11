import type { HTMLAttributes } from 'react';

type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4';
type HeadingSize = 'xl' | 'lg' | 'md' | 'sm';

export interface HeadingProps extends HTMLAttributes<HTMLHeadingElement> {
  as?: HeadingLevel;
  size?: HeadingSize;
}

const HEADING_SIZE_CLASSES: Record<HeadingSize, string> = {
  xl: 'text-2xl sm:text-3xl font-bold tracking-tight text-slate-50',
  lg: 'text-xl sm:text-2xl font-bold tracking-tight text-slate-100',
  md: 'text-base sm:text-lg font-semibold tracking-tight text-slate-100',
  sm: 'text-sm font-semibold tracking-tight text-slate-100',
};

export function Heading({
  as = 'h2',
  size = 'lg',
  className = '',
  children,
  ...props
}: HeadingProps) {
  const Tag = as;
  return (
    <Tag
      className={`font-[var(--sq-font-display)] ${HEADING_SIZE_CLASSES[size]} ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

type TextVariant = 'body' | 'secondary' | 'muted' | 'caption' | 'overline';

export interface TextProps extends HTMLAttributes<HTMLParagraphElement> {
  variant?: TextVariant;
  as?: 'p' | 'span' | 'div';
}

const TEXT_VARIANT_CLASSES: Record<TextVariant, string> = {
  body: 'text-sm leading-relaxed text-slate-200',
  secondary: 'text-sm leading-relaxed text-slate-400',
  muted: 'text-xs leading-relaxed text-slate-500',
  caption: 'text-xs text-slate-400',
  overline:
    'text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400',
};

export function Text({
  variant = 'body',
  as = 'p',
  className = '',
  children,
  ...props
}: TextProps) {
  const Tag = as;
  return (
    <Tag
      className={`font-[var(--sq-font-sans)] ${TEXT_VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    >
      {children}
    </Tag>
  );
}

export interface MonoTextProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: 'default' | 'cyan' | 'blue' | 'muted';
}

const MONO_TONE_CLASSES = {
  default: 'text-slate-200',
  cyan: 'text-[#22D3EE]',
  blue: 'text-[#3B82F6]',
  muted: 'text-slate-400',
};

export function MonoText({
  tone = 'default',
  className = '',
  children,
  ...props
}: MonoTextProps) {
  return (
    <span
      className={`font-mono text-xs tracking-tight ${MONO_TONE_CLASSES[tone]} ${className}`}
      {...props}
    >
      {children}
    </span>
  );
}
