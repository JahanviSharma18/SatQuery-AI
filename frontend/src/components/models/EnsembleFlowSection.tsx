import { ArrowRight, GitMerge, Image as ImageIcon, Sliders, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

export function EnsembleFlowSection() {
  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={<Badge variant="cyan">Confidence Max-Selection</Badge>}
      >
        <CardTitle className="flex items-center gap-2">
          <GitMerge className="h-4.5 w-4.5 text-[#22D3EE]" />
          <span>Ensemble Intelligence (`mode=&quot;auto&quot;`)</span>
        </CardTitle>
        <CardDescription>
          How <code className="text-[#22D3EE]">final_model/classifier.py</code> combines the four specialised YOLO11 models at inference time without being a separately trained fifth model.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
        {/* Visual Pipeline Flow */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-3 items-stretch">
          {/* Step 1: Input */}
          <div className="rounded-xl bg-[#17243A] border border-[#26364D] p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <Badge variant="neutral">Step 1</Badge>
              <ImageIcon className="h-4 w-4 text-[#22D3EE]" />
            </div>
            <div>
              <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
                RGB Input Preparation
              </h4>
              <Text variant="muted" className="text-[11px] mt-1">
                Uploaded imagery is decoded via PIL in RGB and resized to 224×224 for Ultralytics YOLO11 inference.
              </Text>
            </div>
          </div>

          {/* Step 2: Parallel Classifiers */}
          <div className="rounded-xl bg-[#17243A] border border-[#26364D] p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <Badge variant="blue">Step 2</Badge>
              <MonoText tone="muted" className="text-[10px]">
                v2 · v4 · v3 · v1
              </MonoText>
            </div>
            <div>
              <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
                4 Independent Predictions
              </h4>
              <Text variant="muted" className="text-[11px] mt-1">
                In <code className="text-slate-200">auto</code> mode, each loaded classifier (<code className="text-slate-200">v2</code>, <code className="text-slate-200">v4</code>, <code className="text-slate-200">v3</code>, <code className="text-slate-200">v1</code>) runs <code className="text-slate-200">predict_single()</code> and outputs its top-1 label &amp; softmax score.
              </Text>
            </div>
          </div>

          {/* Step 3: Max Confidence Selection */}
          <div className="rounded-xl bg-[#17243A] border border-[#22D3EE]/40 p-4 flex flex-col justify-between gap-2 shadow-[0_0_20px_-8px_rgba(34,211,238,0.28)]">
            <div className="flex items-center justify-between">
              <Badge variant="cyan">Step 3</Badge>
              <Trophy className="h-4 w-4 text-[#22D3EE]" />
            </div>
            <div>
              <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-50">
                Highest-Confidence Winner
              </h4>
              <Text variant="muted" className="text-[11px] mt-1">
                Selects <code className="text-[#22D3EE]">max(per_model, key=confidence)</code> and returns the winning model&apos;s Top-K list plus the <code className="text-slate-200">all_models</code> comparison dictionary.
              </Text>
            </div>
          </div>

          {/* Step 4: Manual Override */}
          <div className="rounded-xl bg-[#17243A] border border-[#8B5CF6]/40 p-4 flex flex-col justify-between gap-2">
            <div className="flex items-center justify-between">
              <Badge variant="neutral">Optional</Badge>
              <Sliders className="h-4 w-4 text-[#8B5CF6]" />
            </div>
            <div>
              <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
                Single-Version Override
              </h4>
              <Text variant="muted" className="text-[11px] mt-1">
                Users can bypass Auto Ensemble and target <code className="text-slate-200">v1</code>, <code className="text-slate-200">v2</code>, <code className="text-slate-200">v3</code>, or <code className="text-slate-200">v4</code> directly when domain-specific taxonomy is desired.
              </Text>
            </div>
          </div>
        </div>

        {/* Important Accuracy Note */}
        <div className="rounded-xl bg-[#090F1D] border border-[#26364D] px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Text variant="caption" className="text-slate-300">
            <strong className="text-slate-100">Architecture note:</strong> Auto Ensemble is a deterministic confidence-selection wrapper over the 4 models — it is <strong className="text-slate-100">not</strong> a separately trained fifth neural network.
          </Text>
          <Link to="/analysis" className="shrink-0">
            <Button
              variant="outline"
              size="sm"
              rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            >
              Test in Image Analysis
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
