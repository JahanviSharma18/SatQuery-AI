import { useState } from 'react';
import { ChevronDown, ChevronUp, Code2, Layers, ShieldAlert } from 'lucide-react';
import type { ServiceStatusSnapshot } from '../../services/apiClient';
import { formatConnectionLabel } from '../../services/apiClient';
import { EmptyState } from '../states';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';
import type { TemporalMetadata } from './TemporalMetadataPanel';

export interface ChangeDetectionResultsProps {
  hasT1: boolean;
  hasT2: boolean;
  t1Error: string | null;
  t2Error: string | null;
  metadata: TemporalMetadata;
  orchestratorStatus: ServiceStatusSnapshot;
}

export function ChangeDetectionResults({
  hasT1,
  hasT2,
  t1Error,
  t2Error,
  metadata,
  orchestratorStatus,
}: ChangeDetectionResultsProps) {
  const [showContract, setShowContract] = useState(false);

  return (
    <Card>
      <CardHeader
        action={
          <button
            type="button"
            onClick={() => setShowContract((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#090F1D] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-[#22D3EE] transition-colors cursor-pointer"
          >
            <Code2 className="h-3.5 w-3.5" />
            <span>{showContract ? 'Hide Contract' : 'API Contract'}</span>
            {showContract ? (
              <ChevronUp className="h-3 w-3" />
            ) : (
              <ChevronDown className="h-3 w-3" />
            )}
          </button>
        }
      >
        <CardTitle className="flex items-center gap-2 text-sm">
          <Layers className="h-4 w-4 text-[#3B82F6]" />
          <span>Change Detection Results</span>
        </CardTitle>
        <CardDescription>
          Binary change masks, area statistics, and evidence paths when a trained model is active.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3 space-y-1">
            <Text variant="muted">Execution Status</Text>
            <Badge variant="warning" dot>
              Checkpoint Pending
            </Badge>
            <MonoText tone="muted" className="text-[10px] block">
              Orchestrator: {formatConnectionLabel(orchestratorStatus.state)}
            </MonoText>
          </div>

          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3 space-y-1">
            <Text variant="muted">Model &amp; Weights</Text>
            <p className="text-xs font-semibold text-slate-100">SiameseUNet</p>
            <MonoText tone="muted" className="text-[10px] block">
              ResNet18 Shared Encoder · Untrained
            </MonoText>
          </div>
        </div>

        {t1Error || t2Error ? (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/8 border border-rose-500/30 p-4 text-xs text-rose-200 space-y-1"
          >
            <p className="font-semibold">Input Validation Error</p>
            {t1Error && <p className="text-slate-300">T1: {t1Error}</p>}
            {t2Error && <p className="text-slate-300">T2: {t2Error}</p>}
          </div>
        ) : (
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5 text-amber-400" />}
            title="Change Detection Model — Checkpoint Pending"
            description={
              hasT1 && hasT2
                ? 'Both T1 and T2 observations are loaded for visual side-by-side and swipe inspection. Valid change masks, changed pixel percentages, and area calculations require trained SiameseUNet weights and browser-compatible upload/evidence endpoints.'
                : 'Upload both T1 (Before) and T2 (After) imagery to compare visually. Automated change detection statistics remain disabled until trained specialist weights are integrated.'
            }
          />
        )}

        <div className="rounded-lg bg-[#090F1D]/80 border border-slate-400/10 px-3.5 py-2.5 space-y-1">
          <Text variant="overline" className="text-[10px]">
            Verified Backend Output Schema (Not Executed)
          </Text>
          <Text variant="muted" className="text-[11px] leading-relaxed">
            When trained and connected, <code className="text-slate-300">ChangeDetectionInference</code> returns{' '}
            <code className="text-slate-300">changed_pixel_count</code>,{' '}
            <code className="text-slate-300">changed_percentage</code>,{' '}
            <code className="text-slate-300">changed_area_sq_meters</code>,{' '}
            <code className="text-slate-300">changed_area_hectares</code>, and local PNGs{' '}
            <code className="text-slate-300">change_mask</code> / <code className="text-slate-300">overlay</code> (binary change only; no multi-class change categories).
          </Text>
        </div>

        {showContract && (
          <pre className="rounded-xl bg-[#070B14] border border-slate-400/15 p-3 text-[11px] font-mono text-cyan-200/90 overflow-x-auto max-h-64">
            {JSON.stringify(
              {
                endpoint: `${orchestratorStatus.baseUrl}/api/v1/change`,
                method: 'POST',
                browser_status: orchestratorStatus.state,
                checkpoint_loaded: false,
                expected_request_schema: {
                  image_t1_path: 'string (local filesystem path — no browser UploadFile)',
                  image_t2_path: 'string (local filesystem path — no browser UploadFile)',
                  pixel_resolution_meters: metadata.resolutionMeters
                    ? Number(metadata.resolutionMeters)
                    : null,
                  threshold: 0.5,
                },
                actual_inference_executed: false,
                prediction: null,
              },
              null,
              2
            )}
          </pre>
        )}
      </CardContent>
    </Card>
  );
}
