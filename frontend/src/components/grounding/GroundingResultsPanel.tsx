import { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Code2,
  Eye,
  EyeOff,
  Layers,
  ShieldAlert,
} from 'lucide-react';
import type { ServiceStatusSnapshot } from '../../services/apiClient';
import { formatConnectionLabel, getConnectionBadgeVariant } from '../../services/apiClient';
import type { GroundingDetectionItem } from '../../types/api';
import { EmptyState } from '../states';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

const CATEGORY_COLORS = ['#22D3EE', '#3B82F6', '#10B981', '#F59E0B'] as const;

export interface GroundingResultsPanelProps {
  query: string;
  hasFile: boolean;
  uploadError: string | null;
  orchestratorStatus: ServiceStatusSnapshot;
  detections: GroundingDetectionItem[];
  selectedDetectionIndex: number | null;
  onSelectDetection: (index: number | null) => void;
  showOverlays: boolean;
  onToggleOverlays: () => void;
}

export function GroundingResultsPanel({
  query,
  hasFile,
  uploadError,
  orchestratorStatus,
  detections,
  selectedDetectionIndex,
  onSelectDetection,
  showOverlays,
  onToggleOverlays,
}: GroundingResultsPanelProps) {
  const [showInspector, setShowInspector] = useState(false);

  const selectedDetection =
    selectedDetectionIndex !== null ? detections[selectedDetectionIndex] ?? null : null;

  return (
    <Card>
      <CardHeader
        action={
          <div className="flex items-center gap-2">
            {detections.length > 0 && (
              <button
                type="button"
                onClick={onToggleOverlays}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#090F1D] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-[#22D3EE] transition-colors cursor-pointer"
              >
                {showOverlays ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
                <span>{showOverlays ? 'Hide Boxes' : 'Show Boxes'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowInspector((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#090F1D] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-[#22D3EE] transition-colors cursor-pointer"
            >
              <Code2 className="h-3.5 w-3.5" />
              <span>{showInspector ? 'Hide Contract' : 'API Contract'}</span>
              {showInspector ? (
                <ChevronUp className="h-3 w-3" />
              ) : (
                <ChevronDown className="h-3 w-3" />
              )}
            </button>
          </div>
        }
      >
        <CardTitle className="flex items-center gap-2 text-sm">
          <Layers className="h-4 w-4 text-[#3B82F6]" />
          <span>Results &amp; Spatial Evidence</span>
        </CardTitle>
        <CardDescription>
          Structured bounding-box evidence, confidence scores, and checkpoint status.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Execution Status & Submitted Description Summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3 space-y-1">
            <Text variant="muted">Execution Status</Text>
            <div className="flex items-center gap-2">
              <Badge variant="warning" dot>
                Checkpoint Pending
              </Badge>
            </div>
            <MonoText tone="muted" className="text-[10px] block">
              Orchestrator: {formatConnectionLabel(orchestratorStatus.state)}
            </MonoText>
          </div>

          <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 p-3 space-y-1">
            <Text variant="muted">Model &amp; Checkpoint</Text>
            <p className="text-xs font-semibold text-slate-100">
              SatelliteGroundingModel
            </p>
            <MonoText tone="muted" className="text-[10px] block">
              ResNet34 + GRU · Weights: Not Loaded
            </MonoText>
          </div>
        </div>

        {/* Submitted Object Description */}
        <div className="rounded-lg bg-[#090F1D] border border-slate-400/12 px-3.5 py-2.5">
          <Text variant="overline" className="text-[10px]">
            Submitted Object Description
          </Text>
          <p className="text-xs text-slate-200 mt-1">
            {query.trim().length > 0 ? (
              <span className="italic">&ldquo;{query.trim()}&rdquo;</span>
            ) : (
              <span className="text-slate-500">
                No object description entered yet. Select an example prompt or type a query above.
              </span>
            )}
          </p>
        </div>

        {/* Upload Error vs Checkpoint-Pending vs Verified Detections */}
        {uploadError ? (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/8 border border-rose-500/30 p-4 text-xs text-rose-200 space-y-1"
          >
            <p className="font-semibold">Input Validation Error</p>
            <p className="text-slate-300">{uploadError}</p>
          </div>
        ) : detections.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-slate-200">
                Detected Objects: {detections.length}
              </span>
              <Badge variant={getConnectionBadgeVariant(orchestratorStatus.state)}>
                Coordinate Format: xyxy
              </Badge>
            </div>

            <div className="space-y-2">
              {detections.map((det, idx) => {
                const color = CATEGORY_COLORS[idx % CATEGORY_COLORS.length];
                const isSelected = selectedDetectionIndex === idx;
                return (
                  <button
                    key={`${det.label}-${idx}`}
                    type="button"
                    onClick={() => onSelectDetection(isSelected ? null : idx)}
                    className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#22D3EE]/10 border-[#22D3EE]/45'
                        : 'bg-[#090F1D] border-slate-400/12 hover:border-slate-500/40'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: color }}
                        />
                        <span className="text-xs font-semibold text-slate-100 truncate">
                          {det.label}
                        </span>
                      </div>
                      <MonoText tone="cyan">
                        {(det.confidence * 100).toFixed(1)}%
                      </MonoText>
                    </div>
                    <MonoText tone="muted" className="text-[10px] mt-1 block">
                      Pixel xyxy: [{det.box_pixel_xyxy.join(', ')}]
                    </MonoText>
                  </button>
                );
              })}
            </div>

            {selectedDetection && (
              <div className="rounded-lg bg-[#090F1D] border border-[#22D3EE]/30 p-3 text-xs space-y-1">
                <Text variant="overline" className="text-[10px] text-[#22D3EE]">
                  Selected Region Metadata
                </Text>
                <MonoText className="block">
                  Normalized xyxy: [{selectedDetection.box_normalized_xyxy.join(', ')}]
                </MonoText>
                <MonoText tone="muted" className="block">
                  Pixel xyxy: [{selectedDetection.box_pixel_xyxy.join(', ')}]
                </MonoText>
              </div>
            )}
          </div>
        ) : (
          <EmptyState
            icon={<ShieldAlert className="h-5 w-5 text-amber-400" />}
            title="Grounding Model — Checkpoint Pending"
            description={
              hasFile
                ? 'Your imagery and prompt are staged, but inference cannot run until trained SatelliteGroundingModel weights and browser upload/CORS support are available. No simulated bounding boxes or confidence scores are shown.'
                : 'Upload satellite imagery on the left and enter an object description. Valid object-grounding detections will appear here once trained specialist weights are integrated.'
            }
          />
        )}

        {/* Honest Capability & Schema Reference */}
        <div className="rounded-lg bg-[#090F1D]/80 border border-slate-400/10 px-3.5 py-2.5 space-y-1">
          <Text variant="overline" className="text-[10px]">
            Verified Backend Output Schema Note
          </Text>
          <Text variant="muted" className="text-[11px] leading-relaxed">
            <code className="text-slate-300">GroundingInference</code> returns bounding boxes (<code className="text-slate-300">box_normalized_xyxy</code>, <code className="text-slate-300">box_pixel_xyxy</code>), confidence scores, and a local overlay PNG path. It does not output pixel segmentation masks.
          </Text>
        </div>

        {/* Toggleable API Contract Inspector (no fabricated inference response) */}
        {showInspector && (
          <pre className="rounded-xl bg-[#070B14] border border-slate-400/15 p-3 text-[11px] font-mono text-cyan-200/90 overflow-x-auto max-h-64">
            {JSON.stringify(
              {
                endpoint: `${orchestratorStatus.baseUrl}/api/v1/grounding`,
                method: 'POST',
                browser_status: orchestratorStatus.state,
                checkpoint_loaded: false,
                expected_request_schema: {
                  image_path: 'string (local filesystem path — no browser UploadFile)',
                  query: query.trim() || 'string',
                  box_threshold: 0.3,
                  nms_threshold: 0.5,
                },
                actual_inference_executed: false,
                detections: [],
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
