import type { ReactNode } from 'react';
import { Radar } from 'lucide-react';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <div
      className={`rounded-xl bg-[#111B2D]/80 border border-dashed border-slate-600/50 px-6 py-10 flex flex-col items-center justify-center text-center sq-animate-in ${className}`}
    >
      <div className="h-11 w-11 rounded-xl bg-[#0B1120] border border-slate-700/80 flex items-center justify-center text-[#22D3EE] mb-4">
        {icon ?? <Radar className="h-5 w-5" />}
      </div>
      <h3 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
        {title}
      </h3>
      <p className="text-xs text-slate-400 mt-1.5 max-w-md leading-relaxed">
        {description}
      </p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
