import type { ReactNode } from 'react';
import { CheckCircle2 } from 'lucide-react';

export interface SuccessStateProps {
  title: string;
  description?: string;
  metadata?: ReactNode;
  action?: ReactNode;
  className?: string;
}

export function SuccessState({
  title,
  description,
  metadata,
  action,
  className = '',
}: SuccessStateProps) {
  return (
    <div
      className={`rounded-xl bg-emerald-500/8 border border-emerald-500/30 px-5 py-4 flex items-start gap-3.5 sq-animate-in ${className}`}
      role="status"
    >
      <div className="h-8 w-8 rounded-lg bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 mt-0.5">
        <CheckCircle2 className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-[var(--sq-font-display)] text-sm font-semibold text-emerald-200">
          {title}
        </p>
        {description && (
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
            {description}
          </p>
        )}
        {metadata && <div className="mt-2.5">{metadata}</div>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
