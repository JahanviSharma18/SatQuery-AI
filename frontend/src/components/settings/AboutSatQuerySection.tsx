import { Info, Layers } from 'lucide-react';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

const VERIFIED_STACK = [
  { layer: 'Frontend UI', tech: 'React 19, TypeScript 5.8, Vite 6, Tailwind CSS v4' },
  { layer: 'Routing & Icons', tech: 'React Router v7, Lucide React' },
  { layer: 'Scene Classification API', tech: 'FastAPI, Uvicorn, Ultralytics YOLO11, PyTorch' },
  { layer: 'Orchestration & ML Backend', tech: 'FastAPI, PyTorch, Transformers, PEFT, Rasterio/tifffile' },
];

export function AboutSatQuerySection() {
  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={<Badge variant="cyan">SIH26167</Badge>}
      >
        <CardTitle className="flex items-center gap-2">
          <Info className="h-4.5 w-4.5 text-[#22D3EE]" />
          <span>About SatQuery AI</span>
        </CardTitle>
        <CardDescription>
          Platform overview, verified workflow status, and technology stack.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-4 space-y-2">
            <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
              Product &amp; Purpose
            </h4>
            <Text variant="muted" className="text-xs leading-relaxed">
              SatQuery AI (Smart India Hackathon problem statement <code className="text-[#22D3EE]">SIH26167</code>, ISRO Space Technology theme) is an interactive multimodal remote-sensing analysis platform designed to make Earth-observation imagery accessible through structured workflows and natural-language interaction.
            </Text>
          </div>

          <div className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-4 space-y-2">
            <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
              Supported Workflows &amp; Limitations
            </h4>
            <Text variant="muted" className="text-xs leading-relaxed">
              <strong className="text-slate-200">Operational:</strong> YOLO11 4-model scene classification (<code className="text-[#22D3EE]">V1</code>–<code className="text-[#22D3EE]">V4</code>, 81 unique classes) with browser image upload.{' '}
              <strong className="text-slate-200">Pending:</strong> VQA, Object Grounding, Change Detection, and Optical-SAR Fusion await trained checkpoints, CORS/upload support, and persistent database history.
            </Text>
          </div>
        </div>

        <div className="rounded-xl bg-[#090F1D] border border-[#26364D] p-4 space-y-3">
          <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
            <Layers className="h-3.5 w-3.5 text-[#3B82F6]" />
            <span>Verified Technology Stack</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {VERIFIED_STACK.map((item) => (
              <div
                key={item.layer}
                className="rounded-lg bg-[#111B2D] border border-[#26364D] px-3 py-2"
              >
                <Text variant="muted" className="text-[10px]">
                  {item.layer}
                </Text>
                <MonoText tone="default" className="text-[11px] block mt-0.5">
                  {item.tech}
                </MonoText>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
