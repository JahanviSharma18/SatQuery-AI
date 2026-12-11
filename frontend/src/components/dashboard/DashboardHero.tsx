import { ArrowRight, Cpu, Database, GitBranch, Layers, ScanSearch } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DOCUMENTED_TOTAL_TRAINING_IMAGES, DOCUMENTED_YOLO_MODELS } from '../../data/documentedModels';
import { Badge, Button, Card, Heading, MonoText, Text } from '../ui';

const OVERVIEW_METRICS = [
  {
    label: 'Classification Models',
    value: String(DOCUMENTED_YOLO_MODELS.length),
    detail: 'YOLO11 v1–v4 ensemble',
    icon: Cpu,
    accent: 'cyan',
  },
  {
    label: 'Training Images',
    value: DOCUMENTED_TOTAL_TRAINING_IMAGES.toLocaleString('en-US'),
    detail: '87,219 train · 18,780 val',
    icon: Database,
    accent: 'blue',
  },
  {
    label: 'Model Versions',
    value: '4',
    detail: 'best_v1.pt – best_v4.pt',
    icon: GitBranch,
    accent: 'cyan',
  },
  {
    label: 'Analysis Workflows',
    value: '4',
    detail: 'VQA, Grounding, Change, Fusion',
    icon: Layers,
    accent: 'blue',
  },
] as const;

export function DashboardHero() {
  return (
    <section aria-labelledby="dashboard-welcome-heading" className="space-y-5">
      {/* Header Banner */}
      <Card variant="accent" className="relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-64 w-64 rounded-full bg-[#22D3EE]/10 blur-3xl"
        />
        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan" dot>
                SIH26167 · Multimodal Earth Observation
              </Badge>
              <Badge variant="neutral">
                Command Centre
              </Badge>
            </div>

            <div className="space-y-1.5">
              <Heading id="dashboard-welcome-heading" as="h2" size="xl">
                Welcome to SatQuery AI
              </Heading>
              <p className="font-[var(--sq-font-display)] text-base sm:text-lg font-medium text-[#22D3EE]">
                Explore Earth. Understand change. Ask anything.
              </p>
            </div>

            <Text variant="secondary" className="max-w-xl">
              An AI-powered satellite imagery analysis workspace uniting a trained
              YOLO11 scene classification ensemble with modular orchestration pathways
              for visual question answering, object grounding, bi-temporal change
              analysis, and Optical-SAR fusion.
            </Text>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link to="/analysis">
              <Button
                variant="primary"
                size="lg"
                leftIcon={<ScanSearch className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Start New Analysis
              </Button>
            </Link>
            <Link to="/models">
              <Button variant="outline" size="lg">
                Model Insights
              </Button>
            </Link>
          </div>
        </div>
      </Card>

      {/* Documented Intelligence Overview */}
      <div className="space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <Text variant="overline">Intelligence Overview</Text>
          <MonoText tone="muted" className="text-[11px]">
            Documented model training &amp; architecture specs (not live inference activity)
          </MonoText>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {OVERVIEW_METRICS.map((metric) => {
            const Icon = metric.icon;
            const isCyan = metric.accent === 'cyan';
            return (
              <Card
                key={metric.label}
                variant="interactive"
                className="flex items-start justify-between gap-3"
              >
                <div className="min-w-0 space-y-1">
                  <Text variant="caption" className="text-slate-400">
                    {metric.label}
                  </Text>
                  <p className="font-[var(--sq-font-display)] text-2xl font-bold tracking-tight text-slate-50">
                    {metric.value}
                  </p>
                  <MonoText tone="muted" className="block text-[11px] truncate">
                    {metric.detail}
                  </MonoText>
                </div>
                <div
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 ${
                    isCyan
                      ? 'bg-[#22D3EE]/10 border-[#22D3EE]/25 text-[#22D3EE]'
                      : 'bg-[#3B82F6]/12 border-[#3B82F6]/30 text-[#3B82F6]'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    </section>
  );
}
