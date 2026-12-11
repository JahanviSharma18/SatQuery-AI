import { AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { SERVICE_CONFIGS } from '../../config/services';
import {
  formatConnectionLabel,
  getConnectionBadgeVariant,
  type ServiceStatusSnapshot,
} from '../../services/apiClient';
import { Badge, Button, Card, Modal, MonoText, Text } from '../ui';

export interface ServiceStatusModalProps {
  open: boolean;
  onClose: () => void;
  services: {
    classifier: ServiceStatusSnapshot;
    orchestrator: ServiceStatusSnapshot;
  };
  isRefreshing: boolean;
  onRefresh: () => void;
}

export function ServiceStatusModal({
  open,
  onClose,
  services,
  isRefreshing,
  onRefresh,
}: ServiceStatusModalProps) {
  const entries = [
    { config: SERVICE_CONFIGS.classifier, status: services.classifier },
    { config: SERVICE_CONFIGS.orchestrator, status: services.orchestrator },
  ];

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Dual-Backend Service Diagnostics"
      description="Live health telemetry and verified contract constraints for both independent Python FastAPI services."
      size="lg"
      footer={
        <>
          <Button
            variant="outline"
            size="sm"
            onClick={onRefresh}
            loading={isRefreshing}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Re-check Health
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {entries.map(({ config, status }) => {
          const isOnline = status.state === 'online';
          return (
            <Card key={config.key} variant="elevated" className="space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
                      {config.name}
                    </h3>
                    <Badge
                      variant={
                        config.readiness === 'trained_ready'
                          ? 'cyan'
                          : 'warning'
                      }
                    >
                      {config.readiness === 'trained_ready'
                        ? 'Trained Weights Ready'
                        : 'Scaffold / No Checkpoints'}
                    </Badge>
                  </div>
                  <MonoText tone="muted" className="block mt-1">
                    {status.baseUrl} ({config.sourceLocation})
                  </MonoText>
                </div>

                <Badge variant={getConnectionBadgeVariant(status.state)} dot>
                  {formatConnectionLabel(status.state)}
                  {status.latencyMs !== null ? ` · ${status.latencyMs} ms` : ''}
                </Badge>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-300">
                {isOnline ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                ) : (
                  <AlertCircle className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                <span>{status.detail}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <div className="rounded-lg bg-[#090F1D] border border-slate-400/10 px-3 py-2">
                  <Text variant="muted">Browser Upload</Text>
                  <MonoText tone={config.supportsBrowserUpload ? 'cyan' : 'muted'}>
                    {config.supportsBrowserUpload ? 'Supported (multipart)' : 'Path-based JSON only'}
                  </MonoText>
                </div>
                <div className="rounded-lg bg-[#090F1D] border border-slate-400/10 px-3 py-2">
                  <Text variant="muted">CORS Middleware</Text>
                  <MonoText tone={config.corsEnabledInBackend ? 'cyan' : 'muted'}>
                    {config.corsEnabledInBackend ? 'Enabled (*)' : 'Not configured'}
                  </MonoText>
                </div>
                <div className="rounded-lg bg-[#090F1D] border border-slate-400/10 px-3 py-2">
                  <Text variant="muted">Evidence Image HTTP</Text>
                  <MonoText tone="muted">
                    {config.servesEvidenceImages ? 'Served' : 'Local disk paths only'}
                  </MonoText>
                </div>
              </div>

              <Text variant="caption" className="text-slate-400">
                {config.notes}
              </Text>
            </Card>
          );
        })}
      </div>
    </Modal>
  );
}
