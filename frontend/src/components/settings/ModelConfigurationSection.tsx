import { Cpu, Lock } from 'lucide-react';
import {
  DOCUMENTED_WORKFLOW_AVAILABILITY,
  DOCUMENTED_YOLO_MODELS,
} from '../../data/documentedModels';
import type { ClassifierHealthResponse } from '../../types/api';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

export interface ModelConfigurationSectionProps {
  classifierOnline: boolean;
  classifierPayload?: ClassifierHealthResponse;
}

export function ModelConfigurationSection({
  classifierOnline,
  classifierPayload,
}: ModelConfigurationSectionProps) {
  const loadedKeys = classifierPayload?.loaded_models ?? [];

  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={
          <Badge variant="neutral" icon={<Lock className="h-3 w-3" />}>
            Read-Only
          </Badge>
        }
      >
        <CardTitle className="flex items-center gap-2">
          <Cpu className="h-4.5 w-4.5 text-[#8B5CF6]" />
          <span>Model Configuration</span>
        </CardTitle>
        <CardDescription>
          Trained YOLO11 classifier versions and specialist checkpoint availability (no filesystem paths or secrets exposed).
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Four Trained Classification Models */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {DOCUMENTED_YOLO_MODELS.map((model) => {
            const isLoaded = classifierOnline && loadedKeys.includes(model.key);

            return (
              <div
                key={model.version}
                className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-3.5 flex items-start justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-[#22D3EE]">
                      {model.version}
                    </span>
                    <span className="text-xs font-semibold text-slate-100 truncate">
                      {model.dataset}
                    </span>
                  </div>
                  <MonoText tone="muted" className="text-[11px] block">
                    {model.architecture} · {model.classes} classes · Top-1 {model.top1Accuracy.toFixed(2)}% (doc)
                  </MonoText>
                </div>

                <Badge variant={isLoaded ? 'success' : 'neutral'} dot>
                  {isLoaded ? 'Loaded' : 'Trained'}
                </Badge>
              </div>
            );
          })}
        </div>

        {/* Specialist Workflows Summary */}
        <div className="rounded-xl bg-[#090F1D] border border-[#26364D] p-3.5 space-y-2.5">
          <Text variant="overline" className="text-[10px]">
            Specialist Model Availability
          </Text>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DOCUMENTED_WORKFLOW_AVAILABILITY.filter(
              (item) => item.status === 'checkpoint_pending'
            ).map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 rounded-lg bg-[#111B2D] border border-[#26364D] px-3 py-2"
              >
                <span className="text-xs text-slate-200 truncate">
                  {item.workflow}
                </span>
                <Badge variant="warning">Checkpoint Pending</Badge>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
