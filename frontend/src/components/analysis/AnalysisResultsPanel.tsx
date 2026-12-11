import { useState } from 'react';
import {
  Activity,
  ChevronDown,
  ChevronUp,
  Code2,
  Cpu,
  Layers,
  ScanSearch,
  ShieldAlert,
  Target,
} from 'lucide-react';
import type { RouteAttemptOutcome } from '../../services/apiClient';
import type { ClassifierAutoResponse, ClassifierPredictResponse } from '../../types/api';
import { EmptyState, ErrorState, LoadingState, SuccessState } from '../states';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

export interface ExecutionTraceStep {
  id: string;
  step: string;
  status: 'completed' | 'skipped' | 'warning';
  detail: string;
  timestamp: string;
}

export interface AnalysisRunRecord {
  result: ClassifierPredictResponse;
  durationMs: number;
  endpoint: string;
  query: string;
  mode: string;
  requestedTopK: number;
  routeOutcome: RouteAttemptOutcome | null;
  trace: ExecutionTraceStep[];
  completedAt: string;
}

export interface AnalysisResultsPanelProps {
  status: 'idle' | 'loading' | 'success' | 'error';
  errorMessage: string | null;
  errorDetail: string | null;
  runRecord: AnalysisRunRecord | null;
  isStaleParams?: boolean;
  hasFile: boolean;
  onRetry: () => void;
}

function formatLabel(raw: string): string {
  return raw.replace(/_/g, ' ');
}

function isAutoResponse(
  res: ClassifierPredictResponse
): res is ClassifierAutoResponse {
  return 'all_models' in res && 'best_model' in res;
}

export function AnalysisResultsPanel({
  status,
  errorMessage,
  errorDetail,
  runRecord,
  isStaleParams = false,
  hasFile,
  onRetry,
}: AnalysisResultsPanelProps) {
  const [showRawJson, setShowRawJson] = useState(false);

  if (status === 'loading') {
    return (
      <LoadingState
        variant="orbital"
        title="Executing YOLO11 Scene Classification..."
        description="Uploading imagery to final_model /predict and collecting Top-K softmax probabilities."
      />
    );
  }

  if (status === 'error') {
    return (
      <ErrorState
        title="Analysis Execution Failed"
        message={
          errorMessage ??
          'Could not complete inference against the YOLO11 Classification Service.'
        }
        technicalDetail={errorDetail ?? undefined}
        onRetry={hasFile ? onRetry : undefined}
      />
    );
  }

  if (status === 'idle' || !runRecord) {
    return (
      <EmptyState
        icon={<ScanSearch className="h-5 w-5" />}
        title={hasFile ? 'Ready to Run Analysis' : 'No Analysis Results Yet'}
        description={
          hasFile
            ? 'Your satellite image is loaded in the viewer. Optionally enter a query and click Run Analysis to classify the scene using the YOLO11 ensemble.'
            : 'Upload a satellite or aerial image in the left viewport, then run analysis to view scene predictions, Top-K probabilities, model comparison, and the execution trace.'
        }
      />
    );
  }

  const { result, durationMs, endpoint, query, requestedTopK, routeOutcome, trace } = runRecord;
  const isAuto = isAutoResponse(result);
  const winningModelKey = isAuto ? result.best_model : result.model_used;
  const confidencePct = (result.confidence * 100).toFixed(2);

  return (
    <div className="space-y-4 sq-animate-in">
      {isStaleParams && (
        <div
          role="status"
          className="rounded-xl bg-amber-500/10 border border-amber-500/35 px-4 py-2.5 text-xs text-amber-200 flex items-center justify-between gap-2"
        >
          <span>Model mode or Top-K changed since this run. Click Run Analysis to refresh.</span>
          <Badge variant="warning">Stale Parameters</Badge>
        </div>
      )}

      {/* 1. Success Banner */}
      <SuccessState
        title="Scene Classification Complete"
        description={`Predicted "${formatLabel(result.label)}" with ${confidencePct}% raw softmax confidence via ${winningModelKey.toUpperCase()}.`}
        metadata={
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan">{result.model_name}</Badge>
            <MonoText tone="muted" className="text-[11px]">
              Latency: {durationMs} ms · File: {result.filename}
            </MonoText>
          </div>
        }
      />

      {/* 2. Detected Task & Query Info */}
      <Card>
        <CardHeader
          action={<Badge variant="cyan">Executed: Scene Classification</Badge>}
        >
          <CardTitle className="flex items-center gap-2 text-sm">
            <Target className="h-4 w-4 text-[#22D3EE]" />
            <span>Detected Task &amp; Capability Scope</span>
          </CardTitle>
        </CardHeader>

        <CardContent className="space-y-3">
          {query.trim().length > 0 && (
            <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 px-3.5 py-2.5">
              <Text variant="overline" className="text-[10px]">
                Submitted Query
              </Text>
              <p className="text-xs text-slate-200 mt-1 italic">
                &ldquo;{query.trim()}&rdquo;
              </p>
            </div>
          )}

          {routeOutcome && routeOutcome.available ? (
            <div className="rounded-lg bg-[#090F1D] border border-[#3B82F6]/30 px-3.5 py-2.5 space-y-1">
              <div className="flex items-center justify-between gap-2">
                <Text variant="overline" className="text-[10px] text-[#3B82F6]">
                  Orchestrator /api/v1/route Response
                </Text>
                <Badge variant="blue">
                  Routed: {routeOutcome.data.task} ({Math.round(routeOutcome.data.confidence * 100)}%)
                </Badge>
              </div>
              <Text variant="caption">{routeOutcome.data.reason}</Text>
            </div>
          ) : (
            <div className="rounded-lg bg-amber-500/8 border border-amber-500/25 px-3.5 py-2.5 flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-0.5">
                <p className="text-xs font-medium text-amber-200">
                  VQA &amp; Specialist Routing Unavailable in Browser
                </p>
                <Text variant="muted" className="text-[11px]">
                  {routeOutcome
                    ? routeOutcome.reason
                    : 'Only YOLO11 scene classification ran. Open-ended VQA requires trained weights and CORS/upload support on backend/main.py.'}
                </Text>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 3. Scene Classification Results (Top-1 + Top-K) */}
      <Card variant="accent">
        <CardHeader
          action={
            <Badge variant="blue">
              Top-{result.top_predictions.length} Returned
            </Badge>
          }
        >
          <CardTitle className="flex items-center gap-2 text-sm">
            <Cpu className="h-4 w-4 text-[#22D3EE]" />
            <span>Scene Classification Results</span>
          </CardTitle>
          <CardDescription>
            Winning class and ranked probabilities from {result.model_name}.
            {requestedTopK > result.top_predictions.length &&
              ` Requested top_k=${requestedTopK}; backend returns up to ${result.top_predictions.length} via Ultralytics probs.top5.`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Top-1 Highlight */}
          <div className="rounded-xl bg-[#090F1D]/90 border border-[#22D3EE]/30 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <Text variant="overline" className="text-[10px] text-[#22D3EE]">
                Top-1 Prediction ({winningModelKey.toUpperCase()})
              </Text>
              <p className="font-[var(--sq-font-display)] text-xl font-bold text-slate-50 capitalize">
                {formatLabel(result.label)}
              </p>
              <MonoText tone="muted" className="text-[11px]">
                Raw label: {result.label}
              </MonoText>
            </div>

            <div className="text-right">
              <p className="font-mono text-2xl font-bold text-[#22D3EE]">
                {confidencePct}%
              </p>
              <MonoText tone="muted" className="text-[10px]">
                Raw softmax score
              </MonoText>
            </div>
          </div>

          {/* Top-K Breakdown */}
          <div className="space-y-2.5">
            {result.top_predictions.map((item, idx) => {
              const pct = item.confidence * 100;
              const isTop = idx === 0;
              return (
                <div key={`${item.label}-${idx}`} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono text-[11px] text-slate-500 w-5">
                        #{idx + 1}
                      </span>
                      <span
                        className={`font-medium truncate capitalize ${
                          isTop ? 'text-slate-50' : 'text-slate-300'
                        }`}
                      >
                        {formatLabel(item.label)}
                      </span>
                      <MonoText tone="muted" className="text-[10px] hidden sm:inline">
                        ({item.label})
                      </MonoText>
                    </div>
                    <span className="font-mono text-xs font-semibold text-slate-200 shrink-0">
                      {pct.toFixed(2)}%
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-800/90 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isTop
                          ? 'bg-gradient-to-r from-[#3B82F6] to-[#22D3EE]'
                          : 'bg-slate-600/80'
                      }`}
                      style={{ width: `${Math.max(2, Math.min(100, pct))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 4. Confidence Information */}
      <Card>
        <CardHeader
          action={<Badge variant="warning">Uncalibrated Softmax</Badge>}
        >
          <CardTitle className="text-sm">Confidence Information</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3">
            <Text variant="muted">Reported Score</Text>
            <MonoText tone="cyan" className="text-sm font-semibold mt-0.5 block">
              {result.confidence.toFixed(4)} ({confidencePct}%)
            </MonoText>
          </div>
          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3">
            <Text variant="muted">Calibration Status</Text>
            <MonoText tone="default" className="text-xs mt-0.5 block">
              False · Raw YOLO11 class probability
            </MonoText>
          </div>
          <Text variant="muted" className="sm:col-span-2 text-[11px]">
            In <code className="text-slate-300">auto</code> mode, <code className="text-slate-300">classifier.py</code> selects the model whose top-1 softmax probability is highest. High softmax confidence on out-of-distribution imagery does not guarantee ground-truth accuracy.
          </Text>
        </CardContent>
      </Card>

      {/* 5. Evidence & Per-Model Comparison */}
      <Card>
        <CardHeader
          action={
            <button
              type="button"
              onClick={() => setShowRawJson((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#090F1D] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-[#22D3EE] transition-colors cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>{showRawJson ? 'Hide JSON' : 'Raw JSON'}</span>
              {showRawJson ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          }
        >
          <CardTitle className="flex items-center gap-2 text-sm">
            <Layers className="h-4 w-4 text-[#3B82F6]" />
            <span>Evidence &amp; Model Breakdown</span>
          </CardTitle>
          <CardDescription>
            {isAuto
              ? 'Cross-model comparison across loaded YOLO11 backbones.'
              : `Single-model output from ${result.model_used.toUpperCase()}.`}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {isAuto ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {Object.entries(result.all_models).map(([modelKey, item]) => {
                const isWinner = modelKey === result.best_model;
                return (
                  <div
                    key={modelKey}
                    className={`rounded-xl border p-3 ${
                      isWinner
                        ? 'bg-[#22D3EE]/8 border-[#22D3EE]/35'
                        : 'bg-[#090F1D] border-slate-400/12'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-200 uppercase">
                        {modelKey}
                      </span>
                      {isWinner && <Badge variant="cyan">Selected</Badge>}
                    </div>
                    <p className="text-xs font-medium text-slate-100 mt-1.5 capitalize truncate">
                      {formatLabel(item.label)}
                    </p>
                    <MonoText tone="muted" className="text-[11px]">
                      Confidence: {(item.confidence * 100).toFixed(2)}%
                    </MonoText>
                  </div>
                );
              })}
            </div>
          ) : (
            <Text variant="muted" className="text-xs">
              Single-model mode (<code className="text-slate-300">{result.model_used}</code>) executed without cross-model ensemble breakdown. Switch to <code className="text-slate-300">auto</code> mode to compare all four models.
            </Text>
          )}

          <Text variant="muted" className="text-[11px]">
            Spatial evidence overlays (bounding boxes and binary change masks) are produced by the Grounding and Change Detection specialists, which remain disabled until trained checkpoints are available.
          </Text>

          {showRawJson && (
            <pre className="rounded-xl bg-[#070B14] border border-slate-400/15 p-3 text-[11px] font-mono text-cyan-200/90 overflow-x-auto max-h-64">
              {JSON.stringify(result, null, 2)}
            </pre>
          )}
        </CardContent>
      </Card>

      {/* 6. Auditable Execution Trace Summary */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Activity className="h-4 w-4 text-[#22D3EE]" />
            <span>Execution Trace Summary</span>
          </CardTitle>
          <CardDescription>
            Auditable log of operations actually executed during this run.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-2.5">
          <MonoText tone="muted" className="block text-[10px] truncate pb-1">
            Endpoint: POST {endpoint}
          </MonoText>

          <ol className="space-y-2">
            {trace.map((step, index) => (
              <li
                key={step.id}
                className="rounded-lg bg-[#090F1D]/90 border border-slate-400/10 px-3 py-2.5 flex items-start justify-between gap-3"
              >
                <div className="flex items-start gap-2.5 min-w-0">
                  <span
                    className={`mt-1 h-2 w-2 rounded-full shrink-0 ${
                      step.status === 'completed'
                        ? 'bg-emerald-400'
                        : step.status === 'warning'
                          ? 'bg-amber-400'
                          : 'bg-slate-500'
                    }`}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-slate-100">
                      {index + 1}. {step.step}
                    </p>
                    <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                      {step.detail}
                    </p>
                  </div>
                </div>
                <MonoText tone="muted" className="text-[10px] shrink-0">
                  {step.timestamp}
                </MonoText>
              </li>
            ))}
          </ol>
        </CardContent>
      </Card>
    </div>
  );
}
