import { useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  HelpCircle,
  MinusCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SessionExecutionTrace, TraceStageStatus } from '../../types/trace';
import { EmptyState } from '../states';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

export interface TraceDetailTimelineProps {
  trace: SessionExecutionTrace | null;
}

function getStageBadge(status: TraceStageStatus) {
  switch (status) {
    case 'completed':
      return { variant: 'success' as const, label: 'Completed' };
    case 'failed':
      return { variant: 'error' as const, label: 'Failed' };
    case 'unavailable':
      return { variant: 'warning' as const, label: 'Not Exposed by Backend' };
    case 'skipped':
      return { variant: 'neutral' as const, label: 'Skipped' };
  }
}

function StageIcon({ status }: { status: TraceStageStatus }) {
  switch (status) {
    case 'completed':
      return <CheckCircle2 className="h-4 w-4 text-emerald-400" />;
    case 'failed':
      return <AlertCircle className="h-4 w-4 text-rose-400" />;
    case 'unavailable':
      return <HelpCircle className="h-4 w-4 text-amber-400" />;
    case 'skipped':
      return <MinusCircle className="h-4 w-4 text-slate-400" />;
  }
}

export function TraceDetailTimeline({ trace }: TraceDetailTimelineProps) {
  const [showRaw, setShowRaw] = useState(false);

  if (!trace) {
    return (
      <Card className="bg-[#111B2D] border-[#26364D] h-full flex flex-col justify-center">
        <CardContent className="py-10">
          <EmptyState
            icon={<Activity className="h-5 w-5" />}
            title="Select an execution trace"
            description="Once an analysis run is recorded in this session, select it from the list to inspect its 7-stage execution timeline, measured timings, and API payload."
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowRaw((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#26364D] bg-[#17243A] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 hover:text-[#22D3EE] transition-colors cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>{showRaw ? 'Hide Payload' : 'Raw Payload'}</span>
              {showRaw ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-2 mb-1">
          <MonoText tone="cyan" className="text-xs">
            {trace.executionId}
          </MonoText>
          <Badge variant={trace.status === 'completed' ? 'success' : 'error'} dot>
            {trace.status === 'completed' ? 'Completed' : 'Failed'}
          </Badge>
        </div>
        <CardTitle className="text-base">{trace.workflow}</CardTitle>
        <CardDescription>
          Target: <code className="text-slate-200">{trace.filename}</code> · Total measured duration:{' '}
          <span className="font-mono text-[#22D3EE]">{trace.totalDurationMs} ms</span>
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Execution Summary Metadata */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div className="rounded-lg bg-[#17243A] border border-[#26364D] p-3">
            <Text variant="muted" className="text-[10px]">
              Endpoint
            </Text>
            <MonoText tone="default" className="text-[11px] block truncate mt-0.5">
              POST {trace.endpoint}
            </MonoText>
          </div>
          <div className="rounded-lg bg-[#17243A] border border-[#26364D] p-3">
            <Text variant="muted" className="text-[10px]">
              Timestamp (UTC)
            </Text>
            <MonoText tone="default" className="text-[11px] block truncate mt-0.5">
              {trace.completedAt}
            </MonoText>
          </div>
          <div className="rounded-lg bg-[#17243A] border border-[#26364D] p-3">
            <Text variant="muted" className="text-[10px]">
              Outcome
            </Text>
            <MonoText tone={trace.result ? 'cyan' : 'muted'} className="text-[11px] block truncate mt-0.5">
              {trace.result
                ? `${trace.result.label} (${(trace.result.confidence * 100).toFixed(2)}%)`
                : trace.errorMessage ?? 'Failed'}
            </MonoText>
          </div>
        </div>

        {/* Vertical Timeline */}
        <div className="relative pl-5 space-y-4">
          <div
            aria-hidden="true"
            className="absolute left-[11px] top-3 bottom-3 w-px bg-[#26364D]"
          />

          {trace.stages.map((stage) => {
            const badge = getStageBadge(stage.status);
            return (
              <div key={stage.id} className="relative flex items-start gap-3">
                <div className="absolute -left-5 top-2.5 h-6 w-6 rounded-full bg-[#090F1D] border border-[#26364D] flex items-center justify-center z-10">
                  <StageIcon status={stage.status} />
                </div>

                <div className="flex-1 rounded-xl bg-[#090F1D]/90 border border-[#26364D] p-3.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] text-slate-500">
                        0{stage.order}
                      </span>
                      <h4 className="font-[var(--sq-font-display)] text-xs sm:text-sm font-semibold text-slate-100">
                        {stage.name}
                      </h4>
                    </div>

                    <div className="flex items-center gap-2">
                      {stage.durationMs !== null && (
                        <MonoText tone="cyan" className="text-[11px]">
                          {stage.durationMs} ms
                        </MonoText>
                      )}
                      <Badge variant={badge.variant}>{badge.label}</Badge>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    {stage.technicalDetail}
                  </p>

                  {stage.errorDetail && (
                    <pre className="mt-2 rounded-lg bg-rose-500/10 border border-rose-500/30 px-3 py-2 text-[11px] font-mono text-rose-300 overflow-x-auto">
                      {stage.errorDetail}
                    </pre>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Expandable Raw Payload */}
        {showRaw && (
          <pre className="rounded-xl bg-[#070B14] border border-[#26364D] p-3.5 text-[11px] font-mono text-cyan-200/90 overflow-x-auto max-h-72">
            {JSON.stringify(
              {
                executionId: trace.executionId,
                workflow: trace.workflow,
                status: trace.status,
                totalDurationMs: trace.totalDurationMs,
                endpoint: trace.endpoint,
                result: trace.result ?? null,
                errorDetail: trace.errorDetail ?? null,
              },
              null,
              2
            )}
          </pre>
        )}

        <div className="pt-2 border-t border-[#26364D] flex flex-wrap items-center justify-between gap-3">
          <Text variant="muted" className="text-[11px]">
            Server-internal stages (model loading &amp; post-processing) are explicitly marked unavailable because <code className="text-slate-300">final_model/api.py</code> does not emit stage timings.
          </Text>
          <Link to="/analysis">
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Run Another Analysis
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
