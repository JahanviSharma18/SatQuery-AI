import { AlertTriangle, CheckCircle2, RefreshCw, Server, Settings, XCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { SERVICE_CONFIGS } from '../../config/services';
import {
  formatConnectionLabel,
  getConnectionBadgeVariant,
  type ServiceStatusSnapshot,
} from '../../services/apiClient';
import { Badge, Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, MonoText, Text } from '../ui';

export interface ServiceHealthPanelProps {
  services: {
    classifier: ServiceStatusSnapshot;
    orchestrator: ServiceStatusSnapshot;
  };
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function ServiceHealthPanel({
  services,
  isRefreshing,
  onRefresh,
}: ServiceHealthPanelProps) {
  const rows = [
    { config: SERVICE_CONFIGS.classifier, status: services.classifier },
    { config: SERVICE_CONFIGS.orchestrator, status: services.orchestrator },
  ];

  return (
    <Card className="flex flex-col justify-between h-full">
      <div>
        <CardHeader
          action={
            <Button
              variant="outline"
              size="sm"
              onClick={onRefresh}
              loading={isRefreshing}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Ping
            </Button>
          }
        >
          <CardTitle className="flex items-center gap-2">
            <Server className="h-4 w-4 text-[#22D3EE]" />
            <span>Backend Service Health</span>
          </CardTitle>
          <CardDescription>
            Live browser checks against independent `/health` endpoints.
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-3">
          {rows.map(({ config, status }) => {
            const isOnline = status.state === 'online';
            const isCorsUnverified = status.state === 'unverified_cors';

            return (
              <div
                key={config.key}
                className="rounded-xl bg-[#090F1D]/85 border border-slate-400/12 p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-100">
                      {config.shortName}
                    </p>
                    <MonoText tone="muted" className="text-[11px] block truncate">
                      {status.baseUrl}/health
                    </MonoText>
                  </div>

                  <Badge variant={getConnectionBadgeVariant(status.state)} dot>
                    {formatConnectionLabel(status.state)}
                  </Badge>
                </div>

                <div className="flex items-start gap-2 text-xs">
                  {isOnline ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  ) : isCorsUnverified ? (
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <span className="text-slate-300 leading-relaxed">
                    {status.detail}
                    {status.latencyMs !== null ? ` (${status.latencyMs} ms)` : ''}
                  </span>
                </div>

                {isCorsUnverified && (
                  <Text variant="muted" className="text-[11px] pl-5">
                    Browser cannot verify `:8001/health` directly because `backend/main.py` does not include CORS headers yet.
                  </Text>
                )}
              </div>
            );
          })}
        </CardContent>
      </div>

      <CardFooter>
        <Text variant="muted">Dual-service configuration</Text>
        <Link to="/settings">
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Settings className="h-3.5 w-3.5" />}
          >
            Configure URLs
          </Button>
        </Link>
      </CardFooter>
    </Card>
  );
}
