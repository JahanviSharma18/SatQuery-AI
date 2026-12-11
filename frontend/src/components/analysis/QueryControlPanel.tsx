import { AlertTriangle, Play, Sparkles } from 'lucide-react';
import type { ClassifierMode } from '../../types/api';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Select, Text, Textarea } from '../ui';

const SUGGESTED_PROMPTS = [
  'Classify primary land-cover or infrastructure scene',
  'Check scene across EuroSAT, PatternNet, and NWPU-RESISC45',
  'Identify port, storage tank, bridge, or urban scene class',
  'Classify forest, pasture, or agricultural land cover',
];

export interface QueryControlPanelProps {
  query: string;
  onQueryChange: (value: string) => void;
  mode: ClassifierMode;
  onModeChange: (mode: ClassifierMode) => void;
  topK: number;
  onTopKChange: (topK: number) => void;
  hasFile: boolean;
  isAnalyzing: boolean;
  classifierOnline: boolean;
  onRunAnalysis: () => void;
}

export function QueryControlPanel({
  query,
  onQueryChange,
  mode,
  onModeChange,
  topK,
  onTopKChange,
  hasFile,
  isAnalyzing,
  classifierOnline,
  onRunAnalysis,
}: QueryControlPanelProps) {
  return (
    <Card>
      <CardHeader
        action={
          <Badge variant={classifierOnline ? 'success' : 'warning'} dot>
            {classifierOnline ? 'YOLO11 Ready' : 'Check Classifier'}
          </Badge>
        }
      >
        <CardTitle className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[#22D3EE]" />
          <span>Scene Classification &amp; Query Controls</span>
        </CardTitle>
        <CardDescription>
          Execute trained YOLO11 scene classification (`final_model`). Open-ended VQA is currently disabled.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Natural-Language Query Input with Unmistakable VQA Limitation Notice */}
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-300">
              Query / Routing Note (Optional)
            </span>
            <Badge variant="warning">VQA Disabled · Classification Only</Badge>
          </div>

          <Textarea
            aria-label="Natural-language query input (VQA disabled)"
            placeholder="Optional prompt for routing preview — YOLO11 executes scene classification only, not open-ended VQA."
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            rows={2}
          />

          <div className="rounded-xl bg-amber-500/8 border border-amber-500/30 p-3 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <Text variant="muted" className="text-[11px] leading-relaxed text-amber-100/90">
              <strong className="text-amber-300 font-semibold">
                Scene Classification Only (VQA Not Operational):
              </strong>{' '}
              YOLO11 (<code className="text-[#22D3EE]">POST /predict</code>) outputs dataset class labels, not free-form answers to questions. The VQA specialist (<code className="text-slate-200">/api/v1/vqa</code>) has no trained weights or browser upload/CORS support yet.
            </Text>
          </div>
        </div>

        {/* Suggested Prompts */}
        <div className="space-y-2">
          <Text variant="overline" className="text-[10px]">
            Example Classification Prompts
          </Text>
          <div className="flex flex-wrap gap-1.5">
            {SUGGESTED_PROMPTS.map((suggestion) => {
              const isSelected = query.trim() === suggestion;
              return (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => onQueryChange(suggestion)}
                  className={`text-left rounded-lg border px-2.5 py-1.5 text-[11px] leading-snug transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#22D3EE]/12 border-[#22D3EE]/40 text-[#22D3EE]'
                      : 'bg-[#090F1D] border-slate-400/15 text-slate-300 hover:border-[#22D3EE]/35 hover:text-slate-100'
                  }`}
                >
                  {suggestion}
                </button>
              );
            })}
          </div>
        </div>

        {/* Model Mode & Top-K Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select
            label="YOLO11 Model Mode"
            value={mode}
            onChange={(e) => onModeChange(e.target.value as ClassifierMode)}
          >
            <option value="auto">Auto Ensemble (v1–v4 best)</option>
            <option value="v4">V4 · PatternNet (38 cls)</option>
            <option value="v3">V3 · EuroSAT (10 cls)</option>
            <option value="v2">V2 · NWPU-RESISC45 (45 cls)</option>
            <option value="v1">V1 · CLRS + UC Merced (40 cls)</option>
          </Select>

          <Select
            label="Top-K Predictions"
            value={String(topK)}
            onChange={(e) => onTopKChange(Number(e.target.value))}
            helperText={
              topK > 5
                ? 'API accepts top_k=10, but classifier.py caps output at 5 via probs.top5.'
                : undefined
            }
          >
            <option value="3">Top 3 classes</option>
            <option value="5">Top 5 classes</option>
            <option value="10">Top 10 requested (max 5 returned)</option>
          </Select>
        </div>

        {/* Primary Action */}
        <Button
          variant="primary"
          size="lg"
          fullWidth
          disabled={!hasFile}
          loading={isAnalyzing}
          onClick={onRunAnalysis}
          leftIcon={<Play className="h-4 w-4" />}
        >
          {isAnalyzing ? 'Running YOLO11 Classification...' : 'Run Analysis'}
        </Button>
      </CardContent>
    </Card>
  );
}
