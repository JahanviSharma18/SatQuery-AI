import { AlertTriangle, GitCompare, RotateCcw, SlidersHorizontal } from 'lucide-react';
import type { TemporalMetadata } from './TemporalMetadataPanel';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

export interface ChangeDetectionControlPanelProps {
  hasT1: boolean;
  hasT2: boolean;
  metadata: TemporalMetadata;
  dateValidationError: string | null;
  resolutionValidationError: string | null;
  onResetAll: () => void;
}

export function ChangeDetectionControlPanel({
  hasT1,
  hasT2,
  metadata,
  dateValidationError,
  resolutionValidationError,
  onResetAll,
}: ChangeDetectionControlPanelProps) {
  const hasAnyInput =
    hasT1 ||
    hasT2 ||
    metadata.dateT1.length > 0 ||
    metadata.dateT2.length > 0 ||
    metadata.sensorName.length > 0 ||
    metadata.resolutionMeters.length > 0 ||
    metadata.notes.length > 0;

  return (
    <Card>
      <CardHeader
        action={
          <Badge variant="warning" dot>
            Checkpoint Pending
          </Badge>
        }
      >
        <CardTitle className="flex items-center gap-2 text-sm">
          <GitCompare className="h-4 w-4 text-[#22D3EE]" />
          <span>Analysis Controls</span>
        </CardTitle>
        <CardDescription>
          Review bi-temporal readiness and specialist parameters for SiameseUNet.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Temporal Pair Readiness Summary */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3">
            <Text variant="muted">T1 (Before)</Text>
            <MonoText tone={hasT1 ? 'cyan' : 'muted'} className="block mt-0.5">
              {hasT1 ? 'Staged' : 'Missing'}
            </MonoText>
          </div>
          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3">
            <Text variant="muted">T2 (After)</Text>
            <MonoText tone={hasT2 ? 'cyan' : 'muted'} className="block mt-0.5">
              {hasT2 ? 'Staged' : 'Missing'}
            </MonoText>
          </div>
        </div>

        {/* Documented Schema Parameters */}
        <div className="rounded-xl bg-[#090F1D]/85 border border-slate-400/12 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>ChangeDetectionRequest Schema</span>
            </div>
            <MonoText tone="muted" className="text-[10px]">
              SiameseUNet
            </MonoText>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg bg-[#111B2D]/80 border border-slate-400/10 px-3 py-2">
              <Text variant="muted">threshold</Text>
              <MonoText tone="cyan">0.50 (default)</MonoText>
            </div>
            <div className="rounded-lg bg-[#111B2D]/80 border border-slate-400/10 px-3 py-2">
              <Text variant="muted">pixel_resolution_meters</Text>
              <MonoText tone={metadata.resolutionMeters && !resolutionValidationError ? 'cyan' : 'muted'}>
                {metadata.resolutionMeters && !resolutionValidationError
                  ? `${metadata.resolutionMeters} m/px`
                  : 'null (pixel-only)'}
              </MonoText>
            </div>
          </div>
        </div>

        {dateValidationError && (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200"
          >
            Temporal metadata invalid: {dateValidationError}
          </div>
        )}

        {/* Checkpoint-Pending Execution Block Explanation */}
        <div className="rounded-xl bg-amber-500/8 border border-amber-500/30 p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-200">
              Model Execution Disabled — Checkpoint &amp; Upload Pending
            </p>
            <Text variant="muted" className="text-[11px] leading-relaxed text-amber-100/85">
              <code className="text-amber-200">SiameseUNet</code> currently initializes untrained weights
              (no checkpoint in <code className="text-amber-200">backend/models/</code>) and{' '}
              <code className="text-amber-200">POST /api/v1/change</code> requires filesystem paths without browser CORS, upload support, or HTTP serving for change masks.
            </Text>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled
            title="Disabled until trained SiameseUNet checkpoint and browser-compatible upload/evidence endpoints are available"
            leftIcon={<GitCompare className="h-4 w-4" />}
          >
            Run Change Detection (Checkpoint Pending)
          </Button>
          <Button
            variant="outline"
            size="lg"
            disabled={!hasAnyInput}
            onClick={onResetAll}
            leftIcon={<RotateCcw className="h-4 w-4" />}
            title="Clear T1, T2, and metadata"
          >
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
