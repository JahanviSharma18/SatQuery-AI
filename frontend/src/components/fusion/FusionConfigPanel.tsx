import { AlertTriangle, Layers, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Select, Text } from '../ui';

export type FusionMode = 'both' | 'optical_only' | 'sar_only';

export interface FusionConfigPanelProps {
  mode: FusionMode;
  onModeChange: (mode: FusionMode) => void;
  topK: number;
  onTopKChange: (topK: number) => void;
  hasOptical: boolean;
  hasSar: boolean;
  modeValidationError: string | null;
  onResetAll: () => void;
}

export function FusionConfigPanel({
  mode,
  onModeChange,
  topK,
  onTopKChange,
  hasOptical,
  hasSar,
  modeValidationError,
  onResetAll,
}: FusionConfigPanelProps) {
  const canReset = hasOptical || hasSar || mode !== 'both' || topK !== 5;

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
          <Layers className="h-4 w-4 text-[#22D3EE]" />
          <span>Fusion Configuration</span>
        </CardTitle>
        <CardDescription>
          Parameters exposed from `FusionRequest` (`backend/api/schemas.py`).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Select
            label="Fusion Mode (FusionRequest.mode)"
            value={mode}
            onChange={(e) => onModeChange(e.target.value as FusionMode)}
            helperText="Pipeline note: backend/ml/orchestration/pipeline.py auto-selects 'both' when SAR is provided."
          >
            <option value="both">both — Optical + SAR Joint Fusion</option>
            <option value="optical_only">optical_only — Optical Branch Only</option>
            <option value="sar_only">sar_only — SAR Branch Only</option>
          </Select>

          <Select
            label="Top-K Classes (FusionRequest.top_k)"
            value={String(topK)}
            onChange={(e) => onTopKChange(Number(e.target.value))}
          >
            <option value="3">Top 3 land-cover classes</option>
            <option value="5">Top 5 land-cover classes (default)</option>
            <option value="10">Top 10 land-cover classes</option>
            <option value="19">All 19 BigEarthNet classes</option>
          </Select>
        </div>

        {/* Modality Input Validation Status */}
        {modeValidationError ? (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3.5 py-2.5 text-xs text-rose-200 flex items-start gap-2.5"
          >
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{modeValidationError}</span>
          </div>
        ) : (
          <div className="rounded-xl bg-emerald-500/8 border border-emerald-500/25 px-3.5 py-2.5 text-xs text-emerald-200">
            Required inputs for <code className="text-emerald-300">{mode}</code> mode are staged in the browser.
          </div>
        )}

        {/* Fixed Backend Architecture Specs */}
        <div className="rounded-xl bg-[#090F1D]/85 border border-slate-400/12 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>DualBranchFusionModel Defaults</span>
            </div>
            <MonoText tone="muted" className="text-[10px]">
              Read-only in API
            </MonoText>
          </div>
          <div className="grid grid-cols-3 gap-2 text-xs">
            <div className="rounded-lg bg-[#111B2D]/80 border border-slate-400/10 px-2.5 py-2">
              <Text variant="muted">fusion_type</Text>
              <MonoText tone="cyan">cross_attention</MonoText>
            </div>
            <div className="rounded-lg bg-[#111B2D]/80 border border-slate-400/10 px-2.5 py-2">
              <Text variant="muted">encoders</Text>
              <MonoText tone="default">ResNet18 ×2</MonoText>
            </div>
            <div className="rounded-lg bg-[#111B2D]/80 border border-slate-400/10 px-2.5 py-2">
              <Text variant="muted">classes</Text>
              <MonoText tone="default">19 (BigEarthNet)</MonoText>
            </div>
          </div>
        </div>

        {/* Honest Blocker Notice */}
        <div className="rounded-xl bg-amber-500/8 border border-amber-500/30 p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-200">
              Execution Disabled — Checkpoint &amp; Integration Pending
            </p>
            <Text variant="muted" className="text-[11px] leading-relaxed text-amber-100/85">
              <code className="text-amber-200">DualBranchFusionModel</code> currently initializes untrained weights, and{' '}
              <code className="text-amber-200">POST /api/v1/fusion</code> expects local filesystem paths without browser CORS or multipart uploads. Inference is disabled to prevent running untrained weights.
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
            title="Disabled until trained DualBranchFusionModel weights and browser upload/CORS support are available"
            leftIcon={<Layers className="h-4 w-4" />}
          >
            Run Fusion Analysis (Checkpoint Pending)
          </Button>
          <Button
            variant="outline"
            size="lg"
            disabled={!canReset}
            onClick={onResetAll}
            leftIcon={<RotateCcw className="h-4 w-4" />}
          >
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
