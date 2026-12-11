import { Cpu, Database, GitBranch, Layers, RefreshCw, Tag } from 'lucide-react';
import {
  DOCUMENTED_TOTAL_TRAINING_IMAGES,
  DOCUMENTED_YOLO_MODELS,
} from '../../data/documentedModels';
import { Badge, Button, Card, Heading, MonoText, Text } from '../ui';

export interface ModelInsightsHeaderProps {
  liveUniqueClasses: number | null;
  liveClassesLoading: boolean;
  classifierOnline: boolean;
  onRefreshLive: () => void;
}

export function ModelInsightsHeader({
  liveUniqueClasses,
  liveClassesLoading,
  classifierOnline,
  onRefreshLive,
}: ModelInsightsHeaderProps) {
  const stats = [
    {
      label: 'Trained Classifier Versions',
      value: String(DOCUMENTED_YOLO_MODELS.length),
      sub: 'YOLO11 v1–v4 weights verified',
      badge: 'Live Weights',
      badgeVariant: 'cyan' as const,
      icon: Cpu,
    },
    {
      label: 'Total Training Images',
      value: DOCUMENTED_TOTAL_TRAINING_IMAGES.toLocaleString('en-US'),
      sub: '87,219 train · 18,780 val',
      badge: 'Documented',
      badgeVariant: 'blue' as const,
      icon: Database,
    },
    {
      label: 'Unique Scene Classes',
      value:
        liveUniqueClasses !== null
          ? String(liveUniqueClasses)
          : liveClassesLoading
            ? '...'
            : 'Unavailable',
      sub:
        liveUniqueClasses !== null
          ? 'Verified via GET /classes'
          : 'Requires live YOLO11 /classes',
      badge: liveUniqueClasses !== null ? 'Live API' : 'Offline',
      badgeVariant: (liveUniqueClasses !== null ? 'success' : 'warning') as
        | 'success'
        | 'warning',
      icon: Tag,
    },
    {
      label: 'Specialist Pathways',
      value: '4',
      sub: 'VQA, Grounding, Change, Fusion',
      badge: 'Checkpoint Pending',
      badgeVariant: 'warning' as const,
      icon: Layers,
    },
  ];

  return (
    <section aria-labelledby="model-intelligence-heading" className="space-y-4">
      <Card variant="accent" className="relative overflow-hidden border-[#26364D]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#8B5CF6]/12 blur-3xl"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan" dot>
                YOLO11 Classification Suite
              </Badge>
              <Badge variant={classifierOnline ? 'success' : 'warning'} dot>
                {classifierOnline ? 'Classifier API Online' : 'Classifier API Offline'}
              </Badge>
            </div>

            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-xl bg-[#090F1D] border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] shrink-0">
                <GitBranch className="h-5 w-5" />
              </div>
              <div>
                <Heading id="model-intelligence-heading" as="h2" size="xl">
                  Model Intelligence
                </Heading>
                <p className="font-[var(--sq-font-display)] text-sm sm:text-base font-medium text-[#22D3EE]">
                  Understand the models powering SatQuery AI.
                </p>
              </div>
            </div>

            <Text variant="secondary">
              Inspect the four trained YOLO11 scene classifiers, their benchmark datasets and documented validation performance, how Auto Ensemble selection operates, and which specialist pathways still await trained weights.
            </Text>
          </div>

          <Button
            variant="outline"
            size="md"
            loading={liveClassesLoading}
            onClick={onRefreshLive}
            leftIcon={<RefreshCw className="h-4 w-4" />}
            className="shrink-0"
          >
            Refresh Live Metadata
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {stats.map((item) => {
          const Icon = item.icon;
          return (
            <Card
              key={item.label}
              className="bg-[#111B2D] border-[#26364D] flex items-start justify-between gap-3"
            >
              <div className="min-w-0 space-y-1.5">
                <div className="flex items-center gap-2">
                  <Text variant="caption" className="text-slate-400">
                    {item.label}
                  </Text>
                </div>
                <p className="font-[var(--sq-font-display)] text-2xl font-bold text-slate-50 tracking-tight">
                  {item.value}
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge variant={item.badgeVariant}>{item.badge}</Badge>
                  <MonoText tone="muted" className="text-[10px] truncate">
                    {item.sub}
                  </MonoText>
                </div>
              </div>
              <div className="h-10 w-10 rounded-xl bg-[#17243A] border border-[#26364D] flex items-center justify-center text-[#22D3EE] shrink-0">
                <Icon className="h-5 w-5" />
              </div>
            </Card>
          );
        })}
      </div>
    </section>
  );
}
