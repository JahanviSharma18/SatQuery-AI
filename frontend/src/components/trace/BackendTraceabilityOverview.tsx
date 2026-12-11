import { CheckCircle2, Info, XCircle } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

const CAPABILITIES = [
  {
    name: 'Live Image Analysis Session Trace',
    supported: true,
    detail:
      'Captures client-observed stages, endpoint URLs, measured round-trip duration, routing attempt, and YOLO11 /predict response for runs executed in this browser session.',
  },
  {
    name: 'Orchestrator Result Metadata (SatQueryResult)',
    supported: true,
    detail:
      'backend/ml/evidence/result_schema.py defines timestamp, model, confidence, is_calibrated, and routing_reason fields per request (when CORS & checkpoints are available).',
  },
  {
    name: 'Persistent Execution History & /api/v1/trace',
    supported: false,
    detail:
      'Neither final_model/api.py nor backend/main.py implements a persistent database (PostgreSQL + PostGIS) or GET /trace endpoint yet.',
  },
  {
    name: 'Server-Side Stage Duration Telemetry',
    supported: false,
    detail:
      'Per-stage backend timings (preprocessing, model loading, post-processing) are not returned in HTTP responses.',
  },
];

export function BackendTraceabilityOverview() {
  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-sm">
          <Info className="h-4 w-4 text-[#8B5CF6]" />
          <span>Backend Traceability Capabilities &amp; Limits</span>
        </CardTitle>
        <CardDescription>
          Exact distinction between observable browser session telemetry and unimplemented backend persistence.
        </CardDescription>
      </CardHeader>

      <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {CAPABILITIES.map((cap) => (
          <div
            key={cap.name}
            className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-3.5 flex items-start gap-3"
          >
            {cap.supported ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-slate-100">{cap.name}</p>
                <MonoText tone={cap.supported ? 'cyan' : 'muted'} className="text-[10px]">
                  {cap.supported ? 'AVAILABLE' : 'NOT IMPLEMENTED'}
                </MonoText>
              </div>
              <Text variant="muted" className="text-[11px] leading-relaxed">
                {cap.detail}
              </Text>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}
