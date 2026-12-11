import { Activity } from 'lucide-react';
import type { ImageDimensions } from '../analysis';
import type { ServiceStatusSnapshot } from '../../services/apiClient';
import { formatConnectionLabel } from '../../services/apiClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText } from '../ui';

export interface GroundingExecutionTraceProps {
  file: File | null;
  dimensions: ImageDimensions | null;
  uploadError: string | null;
  query: string;
  orchestratorStatus: ServiceStatusSnapshot;
}

type TraceStageStatus = 'completed' | 'pending' | 'blocked' | 'error';

interface TraceStage {
  id: number;
  label: string;
  status: TraceStageStatus;
  detail: string;
}

const STATUS_DOT: Record<TraceStageStatus, string> = {
  completed: 'bg-emerald-400',
  pending: 'bg-slate-600',
  blocked: 'bg-amber-400',
  error: 'bg-rose-400',
};

const STATUS_TEXT: Record<TraceStageStatus, string> = {
  completed: 'COMPLETED',
  pending: 'AWAITING INPUT',
  blocked: 'BLOCKED',
  error: 'ERROR',
};

export function GroundingExecutionTrace({
  file,
  dimensions,
  uploadError,
  query,
  orchestratorStatus,
}: GroundingExecutionTraceProps) {
  const hasQuery = query.trim().length > 0;
  const isImageValidated = file !== null && !uploadError;
  const isRequestPrepared = isImageValidated && hasQuery;

  const stages: TraceStage[] = [
    {
      id: 1,
      label: 'Image uploaded',
      status: file ? 'completed' : 'pending',
      detail: file
        ? `Staged "${file.name}" (${(file.size / 1024).toFixed(1)} KB) in browser viewer.`
        : 'Waiting for satellite image selection or drag-and-drop.',
    },
    {
      id: 2,
      label: 'Image validation',
      status: uploadError ? 'error' : isImageValidated ? 'completed' : 'pending',
      detail: uploadError
        ? uploadError
        : isImageValidated
          ? dimensions
            ? `Validated ${file?.type || 'image'} (${dimensions.width} × ${dimensions.height} px).`
            : `Validated MIME type (${file?.type || 'image'}).`
          : 'Awaiting valid image input.',
    },
    {
      id: 3,
      label: 'Grounding request prepared',
      status: isRequestPrepared ? 'completed' : 'pending',
      detail: isRequestPrepared
        ? `Prepared target query "${query.trim()}" with schema defaults (box=0.30, nms=0.50).`
        : 'Requires both a valid image and a natural-language object description.',
    },
    {
      id: 4,
      label: 'Specialist availability checked',
      status: 'blocked',
      detail: `Blocked: SatelliteGroundingModel checkpoint unavailable; Orchestrator (${formatConnectionLabel(
        orchestratorStatus.state
      )}) requires path-based JSON without browser upload or CORS.`,
    },
    {
      id: 5,
      label: 'Inference executed',
      status: 'blocked',
      detail: 'Skipped to avoid running untrained random weights.',
    },
    {
      id: 6,
      label: 'Spatial evidence received',
      status: 'blocked',
      detail: 'No bounding boxes or evidence overlay returned.',
    },
    {
      id: 7,
      label: 'Results rendered',
      status: 'completed',
      detail: 'Displayed Checkpoint-Pending workspace state with zero fabricated detections.',
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Activity className="h-4 w-4 text-[#22D3EE]" />
          <span>Execution Trace</span>
        </CardTitle>
        <CardDescription>
          Observable pipeline readiness and execution checkpoints (no synthetic trace steps).
        </CardDescription>
      </CardHeader>

      <CardContent>
        <ol className="space-y-2">
          {stages.map((stage) => (
            <li
              key={stage.id}
              className="rounded-lg bg-[#090F1D]/90 border border-slate-400/10 px-3 py-2.5 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-2.5 min-w-0">
                <span
                  className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${STATUS_DOT[stage.status]}`}
                />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-100">
                    {stage.id}. {stage.label}
                  </p>
                  <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                    {stage.detail}
                  </p>
                </div>
              </div>
              <MonoText
                tone={
                  stage.status === 'completed'
                    ? 'cyan'
                    : stage.status === 'blocked'
                      ? 'default'
                      : 'muted'
                }
                className="text-[10px] shrink-0"
              >
                {STATUS_TEXT[stage.status]}
              </MonoText>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
