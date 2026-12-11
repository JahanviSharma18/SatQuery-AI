import { ArrowUpRight, Crosshair, GitCompare, Layers, ScanSearch } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Badge, Card, Heading, Text } from '../ui';

const WORKFLOWS = [
  {
    id: 'image-analysis',
    title: 'Image Analysis',
    path: '/analysis',
    icon: ScanSearch,
    statusLabel: 'Ready for Testing',
    statusVariant: 'cyan' as const,
    engine: 'YOLO11 Ensemble (v1–v4) + VQA Scaffold',
    description:
      'Run trained multi-benchmark scene classification across 81 unique classes via browser upload, alongside the VQA scaffold pathway.',
  },
  {
    id: 'object-grounding',
    title: 'Object Grounding',
    path: '/grounding',
    icon: Crosshair,
    statusLabel: 'Checkpoint Pending',
    statusVariant: 'warning' as const,
    engine: 'SatelliteGroundingModel',
    description:
      'Localize infrastructure or terrain features from natural-language prompts into normalized bounding boxes once trained weights are loaded.',
  },
  {
    id: 'change-detection',
    title: 'Change Detection',
    path: '/change-detection',
    icon: GitCompare,
    statusLabel: 'Checkpoint Pending',
    statusVariant: 'warning' as const,
    engine: 'SiameseUNet (Bi-Temporal)',
    description:
      'Compare spatially compatible T1/T2 observations for binary change masks and area estimates once trained checkpoints are available.',
  },
  {
    id: 'optical-sar-fusion',
    title: 'Optical-SAR Fusion',
    path: '/fusion',
    icon: Layers,
    statusLabel: 'Checkpoint Pending',
    statusVariant: 'warning' as const,
    engine: 'DualBranchFusionModel',
    description:
      'Combine optical multispectral and SAR radar representations across joint, optical-only, or SAR-only modes once trained weights are added.',
  },
];

export function WorkflowGrid() {
  return (
    <section aria-labelledby="workflows-heading" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <Heading id="workflows-heading" as="h3" size="md">
            Quick Access Workflows
          </Heading>
          <Text variant="muted">
            Select an analysis pathway. Specialist pathways remain marked as pending until trained checkpoints are verified.
          </Text>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {WORKFLOWS.map((wf) => {
          const Icon = wf.icon;
          const isReady = wf.statusVariant === 'cyan';
          return (
            <Link
              key={wf.id}
              to={wf.path}
              className="group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#22D3EE]/60 rounded-xl"
            >
              <Card
                variant="interactive"
                className="h-full flex flex-col justify-between gap-4 group-hover:-translate-y-0.5 transition-transform duration-200"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`h-10 w-10 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${
                        isReady
                          ? 'bg-[#22D3EE]/12 border-[#22D3EE]/30 text-[#22D3EE]'
                          : 'bg-[#090F1D] border-slate-700/80 text-slate-300 group-hover:text-[#22D3EE] group-hover:border-[#22D3EE]/30'
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <Badge variant={wf.statusVariant} dot>
                      {wf.statusLabel}
                    </Badge>
                  </div>

                  <div>
                    <h4 className="font-[var(--sq-font-display)] text-base font-semibold text-slate-100 group-hover:text-[#22D3EE] transition-colors">
                      {wf.title}
                    </h4>
                    <p className="font-mono text-[11px] text-slate-500 mt-0.5">
                      {wf.engine}
                    </p>
                  </div>

                  <Text variant="caption" className="text-slate-400">
                    {wf.description}
                  </Text>
                </div>

                <div className="pt-3 border-t border-slate-400/10 flex items-center justify-between text-xs font-medium text-slate-300 group-hover:text-[#22D3EE] transition-colors">
                  <span>Open {wf.title}</span>
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </div>
              </Card>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
