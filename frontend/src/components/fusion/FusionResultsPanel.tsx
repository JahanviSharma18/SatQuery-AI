import { useState } from 'react';
import { ChevronDown, ChevronUp, Code2, Layers, Radio, ShieldAlert, Sun } from 'lucide-react';
import type { ServiceStatusSnapshot } from '../../services/apiClient';
import { formatConnectionLabel } from '../../services/apiClient';
import { EmptyState } from '../states';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';
import type { FusionMode } from './FusionConfigPanel';
import type { ModalitySlotState } from './ModalityUploadPair';

export interface FusionResultsPanelProps {
  optical: ModalitySlotState;
  sar: ModalitySlotState;
  mode: FusionMode;
  topK: number;
  orchestratorStatus: ServiceStatusSnapshot;
}

export function FusionResultsPanel({
  optical,
  sar,
  mode,
  topK,
  orchestratorStatus,
}: FusionResultsPanelProps) {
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
          <span>Fusion Results &amp; Output Visualisation</span>
        </CardTitle>
        <CardDescription>
          Optical input, SAR input, and fused classification output when trained inference is active.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Status Summary */}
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
            <Text variant="muted">Model &amp; Output Type</Text>
            <p className="text-xs font-semibold text-slate-100">
              DualBranchFusionModel
            </p>
            <MonoText tone="muted" className="text-[10px] block">
              19-Class Land-Cover Probabilities
            </MonoText>
          </div>
        </div>

        {/* Visual Comparison Layout: Optical | SAR | Fused Output */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rounded-xl bg-[#090F1D] border border-[#22D3EE]/25 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#22D3EE]">
              <Sun className="h-3.5 w-3.5" />
              <span>Optical Input</span>
            </div>
            <div className="h-24 rounded-lg bg-[#070B14] border border-slate-400/10 flex items-center justify-center overflow-hidden">
              {optical.previewUrl ? (
                <img
                  src={optical.previewUrl}
                  alt="Optical input thumbnail"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Text variant="muted" className="text-[11px]">
                  Not staged
                </Text>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#090F1D] border border-[#3B82F6]/30 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-blue-300">
              <Radio className="h-3.5 w-3.5" />
              <span>SAR Input</span>
            </div>
            <div className="h-24 rounded-lg bg-[#070B14] border border-slate-400/10 flex items-center justify-center overflow-hidden">
              {sar.previewUrl ? (
                <img
                  src={sar.previewUrl}
                  alt="SAR input thumbnail"
                  className="h-full w-full object-cover"
                />
              ) : (
                <Text variant="muted" className="text-[11px]">
                  Not staged
                </Text>
              )}
            </div>
          </div>

          <div className="rounded-xl bg-[#090F1D] border border-amber-500/25 p-2.5 space-y-2">
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-amber-300">
              <Layers className="h-3.5 w-3.5" />
              <span>Fused Output</span>
            </div>
            <div className="h-24 rounded-lg bg-[#070B14] border border-dashed border-amber-500/30 flex flex-col items-center justify-center px-2 text-center">
              <ShieldAlert className="h-4 w-4 text-amber-400 mb-1" />
              <span className="text-[10px] font-mono text-amber-200">
                Checkpoint Pending
              </span>
            </div>
          </div>
        </div>

        {/* Honest Empty / Pending Explanation */}
        {optical.uploadError || sar.uploadError ? (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/8 border border-rose-500/30 p-4 text-xs text-rose-200 space-y-1"
          >
            <p className="font-semibold">Input Validation Error</p>
            {optical.uploadError && <p className="text-slate-300">Optical: {optical.uploadError}</p>}
            {sar.uploadError && <p className="text-slate-300">SAR: {sar.uploadError}</p>}
          </div>
        ) : (
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5 text-amber-400" />}
            title="Fusion Inference Unavailable — Checkpoint Pending"
            description="Valid Optical-SAR fusion results require trained DualBranchFusionModel weights and a browser-compatible upload/CORS endpoint on backend/main.py. No fused images, land-cover classes, or confidence scores are fabricated."
          />
        )}

        {/* Backend Output Clarifier */}
        <div className="rounded-lg bg-[#090F1D]/80 border border-slate-400/10 px-3.5 py-2.5 space-y-1">
          <Text variant="overline" className="text-[10px]">
            Verified Backend Output Schema Note
          </Text>
          <Text variant="muted" className="text-[11px] leading-relaxed">
            <code className="text-slate-300">MultimodalFusionInference</code> produces multilabel land-cover probabilities (<code className="text-slate-300">top_k</code> items with <code className="text-slate-300">class</code> and <code className="text-slate-300">probability</code> across 19 BigEarthNet classes). It does <strong className="text-slate-300 font-medium">not</strong> synthesize a new fused raster image (<code className="text-slate-300">evidence</code> fields are null).
          </Text>
        </div>

        {showContract && (
          <pre className="rounded-xl bg-[#070B14] border border-slate-400/15 p-3 text-[11px] font-mono text-cyan-200/90 overflow-x-auto max-h-64">
            {JSON.stringify(
              {
                endpoint: `${orchestratorStatus.baseUrl}/api/v1/fusion`,
                method: 'POST',
                browser_status: orchestratorStatus.state,
                checkpoint_loaded: false,
                expected_request_schema: {
                  optical_path: optical.file ? 'local_path_required' : null,
                  sar_path: sar.file ? 'local_path_required' : null,
                  mode,
                  top_k: topK,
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
