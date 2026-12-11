import { Activity } from 'lucide-react';
import type { ServiceStatusSnapshot } from '../../services/apiClient';
import { formatConnectionLabel } from '../../services/apiClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText } from '../ui';
import type { FusionMode } from './FusionConfigPanel';
import type { ModalitySlotState } from './ModalityUploadPair';

export interface FusionExecutionTraceProps {
  optical: ModalitySlotState;
  sar: ModalitySlotState;
  mode: FusionMode;
  modeValidationError: string | null;
  orchestratorStatus: ServiceStatusSnapshot;
  timestamps: {
    opticalUploadedAt: string | null;
    sarUploadedAt: string | null;
  };
}

type StageStatus = 'completed' | 'pending' | 'blocked' | 'error';

interface TraceStage {
  id: number;
  label: string;
  status: StageStatus;
  detail: string;
  timestamp: string | null;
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

export function FusionExecutionTrace({
  optical,
  sar,
  mode,
  modeValidationError,
  orchestratorStatus,
  timestamps,
}: FusionExecutionTraceProps) {
  const hasUploadError = Boolean(optical.uploadError || sar.uploadError);
  const inputValidated = !hasUploadError && !modeValidationError;
  const hasRequiredModalities =
    mode === 'both'
      ? optical.file !== null && sar.file !== null
      : mode === 'optical_only'
        ? optical.file !== null
        : sar.file !== null;

  const stages: TraceStage[] = [
    {
      id: 1,
      label: 'Optical image uploaded',
      status: optical.file ? 'completed' : 'pending',
      detail: optical.file
        ? `Staged "${optical.file.name}" (${(optical.file.size / 1024).toFixed(1)} KB).`
        : 'No optical image uploaded.',
      timestamp: timestamps.opticalUploadedAt,
    },
    {
      id: 2,
      label: 'SAR image uploaded',
      status: sar.file ? 'completed' : 'pending',
      detail: sar.file
        ? `Staged "${sar.file.name}" (${(sar.file.size / 1024).toFixed(1)} KB).`
        : 'No SAR image uploaded.',
      timestamp: timestamps.sarUploadedAt,
    },
    {
      id: 3,
      label: 'Input validation',
      status: hasUploadError || modeValidationError
        ? 'error'
        : hasRequiredModalities && inputValidated
          ? 'completed'
          : 'pending',
      detail: hasUploadError
        ? optical.uploadError ?? sar.uploadError ?? 'Invalid image format.'
        : modeValidationError
          ? modeValidationError
          : 'All required modality files for the selected mode passed browser MIME checks (spatial co-registration unverified).',
      timestamp: null,
    },
    {
      id: 4,
      label: 'Fusion request prepared',
      status: hasRequiredModalities && inputValidated ? 'completed' : 'pending',
      detail: hasRequiredModalities && inputValidated
        ? `Fusion configuration ready (mode="${mode}", fusion_type="cross_attention").`
        : 'Waiting for required Optical/SAR inputs for the selected mode.',
      timestamp: null,
    },
    {
      id: 5,
      label: 'Specialist availability checked',
      status: 'blocked',
      detail: `Blocked: DualBranchFusionModel checkpoint missing; Orchestrator (${formatConnectionLabel(
        orchestratorStatus.state
      )}) lacks browser CORS & multipart upload support.`,
      timestamp: orchestratorStatus.checkedAt
        ? new Date(orchestratorStatus.checkedAt).toLocaleTimeString([], {
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        : null,
    },
    {
      id: 6,
      label: 'Inference executed or blocked',
      status: 'blocked',
      detail: 'Blocked prior to execution to avoid running untrained random weights.',
      timestamp: null,
    },
    {
      id: 7,
      label: 'Fused evidence received or unavailable',
      status: 'blocked',
      detail: 'Unavailable — no class probabilities or evidence artifacts returned.',
      timestamp: null,
    },
    {
      id: 8,
      label: 'Results rendered',
      status: 'completed',
      detail: 'Rendered honest Checkpoint-Pending workspace with zero fabricated results.',
      timestamp: null,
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
          Observable Optical-SAR pipeline events and blocker diagnostics.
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
              <div className="text-right shrink-0">
                <MonoText
                  tone={
                    stage.status === 'completed'
                      ? 'cyan'
                      : stage.status === 'blocked'
                        ? 'default'
                        : 'muted'
                  }
                  className="text-[10px] block"
                >
                  {LABEL_TEXT[stage.status]}
                </MonoText>
                {stage.timestamp && (
                  <MonoText tone="muted" className="text-[10px] block mt-0.5">
                    {stage.timestamp}
                  </MonoText>
                )}
              </div>
            </li>
          ))}
        </ol>
      </CardContent>
    </Card>
  );
}
