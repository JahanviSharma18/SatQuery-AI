import { ArrowUpRight, CheckCircle2, Clock3, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { DOCUMENTED_WORKFLOW_AVAILABILITY } from '../../data/documentedModels';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

export function WorkflowAvailabilityMatrix() {
  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={<Badge variant="cyan">Checkpoint Verification</Badge>}
      >
        <CardTitle className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-[#22D3EE]" />
          <span>Model &amp; Workflow Availability</span>
        </CardTitle>
        <CardDescription>
          Actual operational status verified against saved checkpoints and browser-accessible endpoints. An API route existing in code does not mark a workflow operational without trained weights.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3">
        {DOCUMENTED_WORKFLOW_AVAILABILITY.map((item) => {
          const isReady = item.status === 'trained_available';

          return (
            <div
              key={item.id}
              className={`rounded-xl border p-4 flex flex-col md:flex-row md:items-center justify-between gap-4 transition-colors ${
                isReady
                  ? 'bg-[#17243A] border-[#22D3EE]/35'
                  : 'bg-[#090F1D]/85 border-[#26364D]'
              }`}
            >
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  {isReady ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  ) : (
                    <Clock3 className="h-4 w-4 text-amber-400 shrink-0" />
                  )}
                  <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
                    {item.workflow}
                  </h4>
                  <Badge variant={isReady ? 'success' : 'warning'} dot>
                    {item.statusLabel}
                  </Badge>
                </div>

                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <MonoText tone={isReady ? 'cyan' : 'muted'} className="text-[11px]">
                    {item.modelName}
                  </MonoText>
                  <MonoText tone="muted" className="text-[11px]">
                    {item.service} · {item.endpoint}
                  </MonoText>
                </div>

                <Text variant="muted" className="text-xs leading-relaxed">
                  {item.summary}
                </Text>
              </div>

              <Link
                to={item.route}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#26364D] bg-[#111B2D] hover:border-[#22D3EE]/40 hover:text-[#22D3EE] px-3 py-2 text-xs font-medium text-slate-200 transition-colors shrink-0 self-start md:self-center"
              >
                <span>Open Workspace</span>
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          );
        })}
      </CardContent>
    </Card>
  );
}
