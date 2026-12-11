import type { HTMLAttributes } from 'react';

export interface LoadingStateProps extends HTMLAttributes<HTMLDivElement> {
  title?: string;
  description?: string;
  variant?: 'orbital' | 'skeleton';
  rows?: number;
}

export function LoadingState({
  title = 'Processing telemetry...',
  description = 'Awaiting response from inference service.',
  variant = 'orbital',
  rows = 3,
  className = '',
  ...props
}: LoadingStateProps) {
  if (variant === 'skeleton') {
    return (
      <div
        className={`rounded-xl bg-[#111B2D] border border-slate-400/12 p-5 space-y-3 ${className}`}
        role="status"
        aria-live="polite"
        {...props}
      >
        <div className="h-4 w-1/3 rounded sq-skeleton" />
        {Array.from({ length: rows }).map((_, idx) => (
          <div
            key={idx}
            className="h-3 rounded sq-skeleton"
            style={{ width: `${92 - idx * 14}%` }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`rounded-xl bg-[#111B2D] border border-slate-400/12 px-6 py-10 flex flex-col items-center justify-center text-center sq-animate-in ${className}`}
      role="status"
      aria-live="polite"
      {...props}
    >
      <div className="relative h-12 w-12 mb-4 flex items-center justify-center">
        <div className="absolute inset-0 rounded-full border border-[#22D3EE]/25" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#22D3EE] sq-animate-orbit" />
        <div className="absolute inset-2 rounded-full border border-transparent border-b-[#3B82F6] sq-animate-orbit-reverse" />
        <span className="h-2 w-2 rounded-full bg-[#22D3EE] shadow-[0_0_10px_#22D3EE]" />
      </div>
      <p className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
        {title}
      </p>
      {description && (
        <p className="text-xs text-slate-400 mt-1 max-w-sm leading-relaxed">
          {description}
        </p>
      )}
    </div>
  );
}
