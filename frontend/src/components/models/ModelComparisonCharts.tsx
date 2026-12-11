import { useState } from 'react';
import { BarChart3, Database } from 'lucide-react';
import {
  DOCUMENTED_TOTAL_TRAINING_IMAGES,
  DOCUMENTED_TRAINING_CONFIG,
  DOCUMENTED_YOLO_MODELS,
} from '../../data/documentedModels';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

export function ModelComparisonCharts() {
  const [zoomedScale, setZoomedScale] = useState(true);

  const minScale = zoomedScale ? 88 : 0;
  const scaleSpan = 100 - minScale;
  const maxImages = Math.max(...DOCUMENTED_YOLO_MODELS.map((m) => m.totalImages));

  return (
    <section aria-label="Documented model performance and dataset charts" className="grid grid-cols-1 xl:grid-cols-12 gap-5">
      {/* 1. Top-1 vs Top-5 Validation Accuracy Comparison */}
      <Card className="xl:col-span-7 bg-[#111B2D] border-[#26364D]">
        <CardHeader
          action={
            <button
              type="button"
              onClick={() => setZoomedScale((prev) => !prev)}
              className="rounded-lg border border-[#26364D] bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-slate-300 hover:text-[#22D3EE] hover:border-[#22D3EE]/40 transition-colors cursor-pointer"
            >
              Scale: {zoomedScale ? '88%–100%' : '0%–100%'}
            </button>
          }
        >
          <CardTitle className="flex items-center gap-2 text-sm">
            <BarChart3 className="h-4 w-4 text-[#22D3EE]" />
            <span>Documented Validation Accuracy Comparison</span>
          </CardTitle>
          <CardDescription>
            Benchmark Top-1 and Top-5 validation accuracy across V1–V4 (documented validation metrics, not live guarantees).
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Legend */}
          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#22D3EE]" />
              <span className="text-slate-300">Top-1 Accuracy</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#8B5CF6]" />
              <span className="text-slate-300">Top-5 Accuracy</span>
            </div>
          </div>

          <div className="space-y-3.5">
            {DOCUMENTED_YOLO_MODELS.map((model) => {
              const top1Pct = Math.max(2, ((model.top1Accuracy - minScale) / scaleSpan) * 100);
              const top5Pct = Math.max(2, ((model.top5Accuracy - minScale) / scaleSpan) * 100);

              return (
                <div
                  key={model.version}
                  className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-3 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-mono font-bold text-[#22D3EE]">
                        {model.version}
                      </span>
                      <span className="font-medium text-slate-100 truncate">
                        {model.dataset}
                      </span>
                    </div>
                    <MonoText tone="muted" className="text-[11px] shrink-0">
                      Top-1: <span className="text-[#22D3EE]">{model.top1Accuracy.toFixed(2)}%</span> · Top-5:{' '}
                      <span className="text-[#8B5CF6]">{model.top5Accuracy.toFixed(2).replace('.00', '')}%</span>
                    </MonoText>
                  </div>

                  {/* Top-1 Bar */}
                  <div className="h-2.5 w-full rounded-full bg-[#090F1D] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#22D3EE] transition-all duration-300"
                      style={{ width: `${top1Pct}%` }}
                    />
                  </div>

                  {/* Top-5 Bar */}
                  <div className="h-2 w-full rounded-full bg-[#090F1D] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#8B5CF6] transition-all duration-300"
                      style={{ width: `${top5Pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* 2. Dataset Volume & Training Setup */}
      <Card className="xl:col-span-5 bg-[#111B2D] border-[#26364D] flex flex-col justify-between">
        <div>
          <CardHeader
            action={
              <Badge variant="cyan">
                {DOCUMENTED_TOTAL_TRAINING_IMAGES.toLocaleString()} Total
              </Badge>
            }
          >
            <CardTitle className="flex items-center gap-2 text-sm">
              <Database className="h-4 w-4 text-[#3B82F6]" />
              <span>Training Data &amp; Configuration</span>
            </CardTitle>
            <CardDescription>
              Image distribution (87,219 train / 18,780 validation) and Kaggle training setup.
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-3.5">
            {DOCUMENTED_YOLO_MODELS.map((model) => {
              const totalWidth = (model.totalImages / maxImages) * 100;
              const trainShare = (model.trainImages / model.totalImages) * 100;

              return (
                <div key={model.version} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-200 font-medium">
                      <span className="font-mono text-[#22D3EE] mr-1.5">{model.version}</span>
                      {model.dataset}
                    </span>
                    <MonoText tone="muted" className="text-[11px]">
                      {model.totalImages.toLocaleString()} imgs
                    </MonoText>
                  </div>
                  <div className="h-3 w-full rounded-full bg-[#090F1D] overflow-hidden">
                    <div
                      className="h-full flex rounded-full overflow-hidden"
                      style={{ width: `${totalWidth}%` }}
                    >
                      <div
                        className="h-full bg-[#3B82F6]"
                        style={{ width: `${trainShare}%` }}
                        title={`Train: ${model.trainImages.toLocaleString()}`}
                      />
                      <div
                        className="h-full bg-[#8B5CF6]"
                        style={{ width: `${100 - trainShare}%` }}
                        title={`Validation: ${model.valImages.toLocaleString()}`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}

            <div className="flex items-center gap-4 text-[11px] pt-1">
              <div className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-sm bg-[#3B82F6]" />
                <span>Train Split (87,219)</span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-300">
                <span className="h-2 w-2 rounded-sm bg-[#8B5CF6]" />
                <span>Val Split (18,780)</span>
              </div>
            </div>
          </CardContent>
        </div>

        {/* Documented Training Environment */}
        <div className="mt-5 rounded-xl bg-[#17243A] border border-[#26364D] p-3.5 space-y-2">
          <Text variant="overline" className="text-[10px]">
            Documented Training Environment
          </Text>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-[11px]">
            <div>
              <span className="text-slate-400">Hardware: </span>
              <span className="text-slate-200">2 × Tesla T4 (Kaggle)</span>
            </div>
            <div>
              <span className="text-slate-400">Input: </span>
              <span className="font-mono text-slate-200">{DOCUMENTED_TRAINING_CONFIG.inputResolution}</span>
            </div>
            <div>
              <span className="text-slate-400">Optimizer: </span>
              <span className="font-mono text-slate-200">{DOCUMENTED_TRAINING_CONFIG.optimizer}</span>
            </div>
            <div>
              <span className="text-slate-400">Batch / LR: </span>
              <span className="font-mono text-slate-200">128 · cosine</span>
            </div>
          </div>
        </div>
      </Card>
    </section>
  );
}
