import { Activity } from 'lucide-react';
import type { TemporalSlotState } from './TemporalImagePair';
import type { TemporalMetadata } from './TemporalMetadataPanel';
import type { ServiceStatusSnapshot } from '../../services/apiClient';
import { formatConnectionLabel } from '../../services/apiClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText } from '../ui';

export interface ChangeDetectionExecutionTraceProps {
  t1: TemporalSlotState;
  t2: TemporalSlotState;
  metadata: TemporalMetadata;
  dateValidationError: string | null;
  resolutionValidationError: string | null;
  orchestratorStatus: ServiceStatusSnapshot;
}

type StageStatus = 'completed' | 'pending' | 'blocked' | 'error';

interface TraceStage {
  id: number;
  label: string;
  status: StageStatus;
  detail: string;
}

const DOT_CLASS: Record<StageStatus, string> = {
  completed: 'bg-emerald-400',
  pending: 'bg-slate-600',
  blocked: 'bg-amber-400',
  error: 'bg-rose-400',
};

const LABEL_TEXT: Record<StageStatus, string> = {
  completed: 'COMPLETED',
  pending: 'AWAITING INPUT',
  blocked: 'BLOCKED',
  error: 'ERROR',
};

export function ChangeDetectionExecutionTrace({
  t1,
  t2,
  metadata,
  dateValidationError,
  resolutionValidationError,
  orchestratorStatus,
}: ChangeDetectionExecutionTraceProps) {
  const hasBothImages = t1.file !== null && t2.file !== null;
  const hasUploadError = t1.uploadError !== null || t2.uploadError !== null;
  const imagesValidated = hasBothImages && !hasUploadError;

  const hasAnyDate = metadata.dateT1.length > 0 || metadata.dateT2.length > 0;
  const hasMetadataError = Boolean(dateValidationError || resolutionValidationError);
  const metadataStatus: StageStatus = hasMetadataError
    ? 'error'
    : metadata.dateT1 && metadata.dateT2
      ? 'completed'
      : hasAnyDate || metadata.resolutionMeters.length > 0 || metadata.sensorName.length > 0
        ? 'completed'
        : 'pending';

  const requestPrepared = imagesValidated && !hasMetadataError;

  const stages: TraceStage[] = [
    {
      id: 1,
      label: 'T1 image uploaded',
      status: t1.file ? 'completed' : 'pending',
      detail: t1.file
        ? `Staged "${t1.file.name}" (${(t1.file.size / 1024).toFixed(1)} KB).`
        : 'Waiting for T1 (Before) image.',
    },
    {
      id: 2,
      label: 'T2 image uploaded',
      status: t2.file ? 'completed' : 'pending',
      detail: t2.file
        ? `Staged "${t2.file.name}" (${(t2.file.size / 1024).toFixed(1)} KB).`
        : 'Waiting for T2 (After) image.',
    },
    {
      id: 3,
      label: 'Image validation',
      status: hasUploadError ? 'error' : imagesValidated ? 'completed' : 'pending',
      detail: hasUploadError
        ? t1.uploadError ?? t2.uploadError ?? 'Invalid image file.'
        : imagesValidated
          ? t1.dimensions && t2.dimensions
            ? `Validated MIME & pixel dimensions: T1 (${t1.dimensions.width}×${t1.dimensions.height}), T2 (${t2.dimensions.width}×${t2.dimensions.height}). Server CRS/co-registration pending.`
            : 'Validated MIME types for both observations.'
          : 'Requires valid T1 and T2 image files.',
    },
    {
      id: 4,
      label: 'Temporal metadata validation',
      status: metadataStatus,
      detail: dateValidationError
        ? dateValidationError
        : resolutionValidationError
          ? resolutionValidationError
          : metadata.dateT1 && metadata.dateT2
            ? `Verified temporal ordering (${metadata.dateT1} → ${metadata.dateT2}).`
            : 'Optional acquisition dates and resolution not fully provided.',
    },
    {
      id: 5,
      label: 'Comparison request prepared',
      status: requestPrepared ? 'completed' : 'pending',
      detail: requestPrepared
        ? `Bi-temporal pair ready for visual comparison (threshold=0.50, gsd=${
            metadata.resolutionMeters || 'null'
          }).`
        : 'Requires valid T1 & T2 images without metadata errors.',
    },
    {
      id: 6,
      label: 'Specialist checkpoint checked',
      status: 'blocked',
      detail: `Blocked: SiameseUNet checkpoint unavailable; Orchestrator (${formatConnectionLabel(
        orchestratorStatus.state
      )}) lacks browser CORS, upload endpoints, and HTTP evidence serving.`,
    },
    {
      id: 7,
      label: 'Inference executed',
      status: 'blocked',
      detail: 'Skipped to avoid executing untrained random weights.',
    },
    {
      id: 8,
      label: 'Change evidence received',
      status: 'blocked',
      detail: 'No change_mask.png, overlay, or area statistics returned.',
    },
    {
      id: 9,
      label: 'Results rendered',
      status: 'completed',
      detail: 'Displayed Checkpoint-Pending workspace with zero fabricated change metrics.',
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
          Auditable bi-temporal workflow trace reflecting real browser-verifiable events.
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
                  className={`mt-1.5 h-2 w-2 rounded-full shrink-0 ${DOT_CLASS[stage.status]}`}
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
                {LABEL_TEXT[stage.status]}
              </MonoText>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
