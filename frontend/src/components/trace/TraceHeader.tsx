import { Activity, Database, Radio, Trash2 } from 'lucide-react';
import { Badge, Button, Card, Heading, MonoText, Text } from '../ui';

export interface TraceHeaderProps {
  sessionCount: number;
  completedCount: number;
  failedCount: number;
  onClearTraces: () => void;
}

export function TraceHeader({
  sessionCount,
  completedCount,
  failedCount,
  onClearTraces,
}: TraceHeaderProps) {
  return (
    <section aria-labelledby="execution-trace-heading" className="space-y-4">
      <Card variant="accent" className="relative overflow-hidden border-[#26364D]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#22D3EE]/10 blur-3xl"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan" dot>
                Session Telemetry
              </Badge>
              <Badge variant="neutral">
                No Persistent Trace API
              </Badge>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#090F1D] border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] shrink-0">
                <Activity className="h-5 w-5" />
              </div>
              <div>
                <Heading id="execution-trace-heading" as="h2" size="xl">
                  Execution Trace
                </Heading>
                <p className="font-[var(--sq-font-display)] text-sm sm:text-base font-medium text-[#22D3EE]">
                  Follow every stage of an analysis request, from input to result.
                </p>
              </div>
            </div>

            <Text variant="secondary">
              Inspect observable request stages, measured round-trip durations, and routing outcomes captured during your current browser session.
            </Text>
          </div>

          {sessionCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={onClearTraces}
              leftIcon={<Trash2 className="h-3.5 w-3.5" />}
              className="shrink-0"
            >
              Clear Session Traces
            </Button>
          )}
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-[#111B2D] border-[#26364D] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Text variant="caption" className="text-slate-400">
              Session Executions
            </Text>
            <p className="font-[var(--sq-font-display)] text-2xl font-bold text-slate-50">
              {sessionCount}
            </p>
            <MonoText tone="muted" className="text-[10px] block">
              {completedCount} completed · {failedCount} failed
            </MonoText>
          </div>
          <div className="h-9 w-9 rounded-lg bg-[#17243A] border border-[#26364D] flex items-center justify-center text-[#22D3EE]">
            <Activity className="h-4 w-4" />
          </div>
        </Card>

        <Card className="bg-[#111B2D] border-[#26364D] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Text variant="caption" className="text-slate-400">
              Backend Persistence
            </Text>
            <p className="font-[var(--sq-font-display)] text-lg font-semibold text-amber-200">
              Not Implemented
            </p>
            <MonoText tone="muted" className="text-[10px] block">
              No /api/v1/trace or DB history
            </MonoText>
          </div>
          <div className="h-9 w-9 rounded-lg bg-[#17243A] border border-[#26364D] flex items-center justify-center text-amber-400">
            <Database className="h-4 w-4" />
          </div>
        </Card>

        <Card className="bg-[#111B2D] border-[#26364D] flex items-start justify-between gap-3">
          <div className="space-y-1">
            <Text variant="caption" className="text-slate-400">
              Traceability Mode
            </Text>
            <p className="font-[var(--sq-font-display)] text-lg font-semibold text-slate-100">
              In-Memory Session
            </p>
            <MonoText tone="muted" className="text-[10px] block">
              Resets on page reload
            </MonoText>
          </div>
          <div className="h-9 w-9 rounded-lg bg-[#17243A] border border-[#26364D] flex items-center justify-center text-[#3B82F6]">
            <Radio className="h-4 w-4" />
          </div>
        </Card>
      </div>
    </section>
  );
}
