import type { ReactNode } from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';
import { Button } from '../ui/Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  technicalDetail?: string;
  onRetry?: () => void;
  retryLabel?: string;
  action?: ReactNode;
  className?: string;
}

export function ErrorState({
  title = 'Telemetry request failed',
  message,
  technicalDetail,
  onRetry,
  retryLabel = 'Retry request',
  action,
  className = '',
}: ErrorStateProps) {
  return (
    <div
      className={`rounded-xl bg-rose-500/8 border border-rose-500/30 px-5 py-4 flex items-start gap-3.5 sq-animate-in ${className}`}
      role="alert"
    >
      <div className="h-8 w-8 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 shrink-0 mt-0.5">
        <AlertTriangle className="h-4 w-4" />
      </div>
      <div className="min-w-0 flex-1">
        <p className="font-[var(--sq-font-display)] text-sm font-semibold text-rose-200">
          {title}
        </p>
        <p className="text-xs text-slate-300 mt-1 leading-relaxed">{message}</p>
        {technicalDetail && (
          <pre className="mt-2.5 rounded-lg bg-[#070B14]/80 border border-rose-500/20 px-3 py-2 text-[11px] font-mono text-rose-300/90 overflow-x-auto">
            {technicalDetail}
          </pre>
        )}
        {(onRetry || action) && (
          <div className="mt-3 flex items-center gap-2.5">
            {onRetry && (
              <Button
                variant="danger"
                size="sm"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={onRetry}
              >
                {retryLabel}
              </Button>
            )}
            {action}
          </div>
        )}
      </div>
    </div>
  );
}
