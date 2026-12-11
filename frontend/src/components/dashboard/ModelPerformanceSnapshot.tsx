import { ArrowRight, BarChart3 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DOCUMENTED_YOLO_MODELS } from '../../data/documentedModels';
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, MonoText, Text } from '../ui';

export function ModelPerformanceSnapshot() {
  return (
    <Card className="flex flex-col justify-between h-full">
      <div>
        <CardHeader
          action={
            <Badge variant="blue" icon={<BarChart3 className="h-3 w-3" />}>
              Validation Benchmarks
            </Badge>
          }
        >
          <CardTitle>Model Performance Snapshot</CardTitle>
          <CardDescription>
            Documented YOLO11 classification validation metrics across 4 benchmark datasets (not guaranteed real-world accuracy).
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          {DOCUMENTED_YOLO_MODELS.map((model) => {
            const barWidth = `${model.top1Accuracy}%`;
            return (
              <div
                key={model.version}
                className="rounded-xl bg-[#090F1D]/85 border border-slate-400/10 px-3.5 py-3 space-y-2 hover:border-[#22D3EE]/30 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="inline-flex items-center justify-center rounded-md bg-[#22D3EE]/12 border border-[#22D3EE]/30 px-2 py-0.5 font-mono text-[11px] font-semibold text-[#22D3EE]">
                      {model.version}
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-slate-100 truncate">
                        {model.dataset}
                      </p>
                      <MonoText tone="muted" className="text-[10px]">
                        {model.architecture} · {model.classes} classes
                      </MonoText>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-sm font-semibold text-slate-50">
                      {model.top1Accuracy.toFixed(2)}%
                    </span>
                    <span className="block font-mono text-[10px] text-slate-500">
                      Top-1 Val
                    </span>
                  </div>
                </div>

                {/* Precision Track Bar */}
                <div
                  className="h-2 w-full rounded-full bg-slate-800/90 overflow-hidden"
                  role="progressbar"
                  aria-valuenow={model.top1Accuracy}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={`${model.version} ${model.dataset} validation Top-1 accuracy ${model.top1Accuracy}%`}
                >
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#3B82F6] to-[#22D3EE] transition-all duration-500"
                    style={{ width: barWidth }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </div>

      <CardFooter>
        <Text variant="muted">
          Combined inference latency &lt; 30 ms documented
        </Text>
        <Link to="/models">
          <Button
            variant="ghost"
            size="sm"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
          >
            Model Insights
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
