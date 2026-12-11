import { CheckCircle2, FileBox, Sparkles } from 'lucide-react';
import { DOCUMENTED_YOLO_MODELS } from '../../data/documentedModels';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Heading, MonoText, Text } from '../ui';

export interface ModelOverviewCardsProps {
  loadedModelKeys: string[];
  classifierOnline: boolean;
}

export function ModelOverviewCards({
  loadedModelKeys,
  classifierOnline,
}: ModelOverviewCardsProps) {
  return (
    <section aria-labelledby="model-cards-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Heading id="model-cards-heading" as="h3" size="md">
            YOLO11 Classifier Versions (V1–V4)
          </Heading>
          <Text variant="muted">
            All metrics below are <strong className="text-slate-300 font-medium">documented validation metrics</strong> from benchmark splits, not guaranteed real-world accuracy.
          </Text>
        </div>
        <Badge variant="blue">Static Documented Specs + Live Load Check</Badge>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {DOCUMENTED_YOLO_MODELS.map((model) => {
          const isLoadedLive = classifierOnline && loadedModelKeys.includes(model.key);

          return (
            <Card
              key={model.version}
              variant="interactive"
              className="bg-[#111B2D] border-[#26364D] flex flex-col justify-between"
            >
              <div>
                <CardHeader
                  action={
                    isLoadedLive ? (
                      <Badge variant="success" dot>
                        Loaded
                      </Badge>
                    ) : (
                      <Badge variant="neutral">Documented</Badge>
                    )
                  }
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="inline-flex items-center justify-center rounded-md bg-[#22D3EE]/12 border border-[#22D3EE]/30 px-2 py-0.5 font-mono text-xs font-bold text-[#22D3EE]">
                      {model.version}
                    </span>
                    <MonoText tone="muted" className="text-[11px]">
                      {model.architecture}
                    </MonoText>
                  </div>
                  <CardTitle className="text-base">{model.dataset}</CardTitle>
                  <CardDescription className="text-[11px]">
                    {model.specialty}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-3">
                  {/* Top-1 & Top-5 Documented Validation Metrics */}
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-lg bg-[#17243A] border border-[#26364D] p-2.5">
                      <Text variant="muted" className="text-[10px]">
                        Top-1 Val Acc
                      </Text>
                      <p className="font-mono text-lg font-bold text-[#22D3EE] mt-0.5">
                        {model.top1Accuracy.toFixed(2)}%
                      </p>
                    </div>
                    <div className="rounded-lg bg-[#17243A] border border-[#26364D] p-2.5">
                      <Text variant="muted" className="text-[10px]">
                        Top-5 Val Acc
                      </Text>
                      <p className="font-mono text-lg font-bold text-[#8B5CF6] mt-0.5">
                        {model.top5Accuracy.toFixed(2).replace('.00', '')}%
                      </p>
                    </div>
                  </div>

                  {/* Detailed Specs Table */}
                  <dl className="space-y-1.5 text-xs pt-1">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-400">Classes</dt>
                      <dd className="font-mono text-slate-200">{model.classes}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-400">Epochs</dt>
                      <dd className="font-mono text-slate-200">{model.epochs}</dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-400">Val Loss</dt>
                      <dd className="font-mono text-slate-200">
                        {model.valLoss !== null ? model.valLoss.toFixed(4) : '—'}
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-400">Train / Val</dt>
                      <dd className="font-mono text-slate-200">
                        {model.trainImages.toLocaleString()} / {model.valImages.toLocaleString()}
                      </dd>
                    </div>
                  </dl>
                </CardContent>
              </div>

              <div className="mt-4 pt-3 border-t border-[#26364D] flex items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5 text-slate-400 min-w-0">
                  <FileBox className="h-3.5 w-3.5 text-[#3B82F6] shrink-0" />
                  <MonoText tone="muted" className="truncate">
                    {model.weightFile}
                  </MonoText>
                </div>
                <span className="inline-flex items-center gap-1 font-mono text-slate-300 shrink-0">
                  {isLoadedLive ? (
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" />
                  ) : (
                    <Sparkles className="h-3 w-3 text-[#22D3EE]" />
                  )}
                  {model.deployedSizeMb} MB
                </span>
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
