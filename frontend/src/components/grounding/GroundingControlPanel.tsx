import { AlertTriangle, Crosshair, RotateCcw, SlidersHorizontal } from 'lucide-react';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text, Textarea } from '../ui';

export const GROUNDING_EXAMPLE_PROMPTS = [
  'Locate all buildings.',
  'Highlight water bodies.',
  'Find roads and transportation infrastructure.',
  'Identify ships and vessels.',
  'Locate agricultural fields.',
  'Highlight industrial facilities.',
] as const;

export interface GroundingControlPanelProps {
  query: string;
  onQueryChange: (value: string) => void;
  hasFile: boolean;
  onClearAll: () => void;
}

export function GroundingControlPanel({
  query,
  onQueryChange,
  hasFile,
  onClearAll,
}: GroundingControlPanelProps) {
  const canClear = query.trim().length > 0 || hasFile;

  return (
    <Card>
      <CardHeader
        action={
          <Badge variant="warning" dot>
            Checkpoint Pending
          </Badge>
        }
      >
        <CardTitle className="flex items-center gap-2">
          <Crosshair className="h-4 w-4 text-[#22D3EE]" />
          <span>Grounding Controls</span>
        </CardTitle>
        <CardDescription>
          Enter a referring expression to localize targets once trained grounding weights and upload/CORS integration are connected.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Natural-Language Object Description */}
        <Textarea
          label="Object Description Prompt"
          placeholder="Describe the target object or feature to localize (e.g., 'Locate all buildings.')..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          rows={3}
          helperText="Mapped to GroundingRequest.query in backend/api/schemas.py."
        />

        {/* Example Prompts */}
        <div className="space-y-2">
          <Text variant="overline" className="text-[10px]">
            Example Grounding Prompts
          </Text>
          <div className="flex flex-wrap gap-1.5">
            {GROUNDING_EXAMPLE_PROMPTS.map((prompt) => {
              const isSelected = query.trim() === prompt;
              return (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onQueryChange(prompt)}
                  className={`text-left rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#22D3EE]/12 border-[#22D3EE]/40 text-[#22D3EE]'
                      : 'bg-[#090F1D] border-slate-400/15 text-slate-300 hover:border-[#22D3EE]/35 hover:text-slate-100'
                  }`}
                >
                  {prompt}
                </button>
              );
            })}
          </div>
        </div>

        {/* Documented Schema Parameters (Read-Only Pending Checkpoint) */}
        <div className="rounded-xl bg-[#090F1D]/85 border border-slate-400/12 p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <SlidersHorizontal className="h-3.5 w-3.5 text-[#3B82F6]" />
              <span>Specialist Defaults (backend/api/schemas.py)</span>
            </div>
            <MonoText tone="muted" className="text-[10px]">
              SatelliteGroundingModel
            </MonoText>
          </div>
          <div className="grid grid-cols-2 gap-2.5 text-xs">
            <div className="rounded-lg bg-[#111B2D]/80 border border-slate-400/10 px-3 py-2">
              <Text variant="muted">box_threshold</Text>
              <MonoText tone="cyan">0.30 (default)</MonoText>
            </div>
            <div className="rounded-lg bg-[#111B2D]/80 border border-slate-400/10 px-3 py-2">
              <Text variant="muted">nms_threshold</Text>
              <MonoText tone="cyan">0.50 (default)</MonoText>
            </div>
          </div>
        </div>

        {/* Honest Checkpoint-Pending Execution Block Explanation */}
        <div className="rounded-xl bg-amber-500/8 border border-amber-500/30 p-3.5 flex items-start gap-2.5">
          <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-200">
              Inference Execution Disabled — Checkpoint &amp; Upload Pending
            </p>
            <Text variant="muted" className="text-[11px] leading-relaxed text-amber-100/85">
              Although the interface is ready to accept imagery and descriptions,{' '}
              <code className="text-amber-200">SatelliteGroundingModel</code> currently initializes
              untrained weights and <code className="text-amber-200">POST /api/v1/grounding</code>{' '}
              requires a local filesystem path without CORS. Grounding execution is disabled to prevent fabricated detections.
            </Text>
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2.5 pt-1">
          <Button
            variant="primary"
            size="lg"
            fullWidth
            disabled
            title="Disabled until a trained grounding checkpoint and browser upload endpoint are verified"
            leftIcon={<Crosshair className="h-4 w-4" />}
          >
            Run Grounding (Checkpoint Pending)
          </Button>
          <Button
            variant="outline"
            size="lg"
            disabled={!canClear}
            onClick={onClearAll}
            leftIcon={<RotateCcw className="h-4 w-4" />}
            title="Clear prompt and uploaded image"
          >
            Clear
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
