import { useMemo, useState } from 'react';
import { Globe, RefreshCw, RotateCcw, Save, Server } from 'lucide-react';
import {
  getServiceBaseUrl,
  SERVICE_CONFIGS,
  setServiceBaseUrl,
} from '../../config/services';
import {
  formatConnectionLabel,
  getConnectionBadgeVariant,
  type ServiceStatusSnapshot,
} from '../../services/apiClient';
import { ErrorState, LoadingState, SuccessState } from '../states';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, MonoText, Text } from '../ui';

export interface ServiceConfigSectionProps {
  services: {
    classifier: ServiceStatusSnapshot;
    orchestrator: ServiceStatusSnapshot;
  };
  isRefreshing: boolean;
  onRefreshServices: () => Promise<void>;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const u = new URL(value.trim());
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}

function formatCheckedAt(iso: string | null): string {
  if (!iso) return 'Not yet measured';
  return new Date(iso).toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function ServiceConfigSection({
  services,
  isRefreshing,
  onRefreshServices,
}: ServiceConfigSectionProps) {
  const [savedClassifierUrl, setSavedClassifierUrl] = useState(() =>
    getServiceBaseUrl('classifier')
  );
  const [savedOrchestratorUrl, setSavedOrchestratorUrl] = useState(() =>
    getServiceBaseUrl('orchestrator')
  );

  const [classifierUrl, setClassifierUrl] = useState(savedClassifierUrl);
  const [orchestratorUrl, setOrchestratorUrl] = useState(savedOrchestratorUrl);
  const [feedback, setFeedback] = useState<string | null>(null);

  const classifierUrlError = useMemo(() => {
    if (!classifierUrl.trim()) return 'Classifier API URL is required.';
    if (!isValidHttpUrl(classifierUrl)) {
      return 'Enter a valid http:// or https:// URL.';
    }
    return null;
  }, [classifierUrl]);

  const orchestratorUrlError = useMemo(() => {
    if (!orchestratorUrl.trim()) return 'Orchestrator API URL is required.';
    if (!isValidHttpUrl(orchestratorUrl)) {
      return 'Enter a valid http:// or https:// URL.';
    }
    return null;
  }, [orchestratorUrl]);

  const isDirty =
    classifierUrl.trim().replace(/\/+$/, '') !== savedClassifierUrl ||
    orchestratorUrl.trim().replace(/\/+$/, '') !== savedOrchestratorUrl;

  const isDefaultUrls =
    classifierUrl.trim().replace(/\/+$/, '') ===
      SERVICE_CONFIGS.classifier.defaultBaseUrl.replace(/\/+$/, '') &&
    orchestratorUrl.trim().replace(/\/+$/, '') ===
      SERVICE_CONFIGS.orchestrator.defaultBaseUrl.replace(/\/+$/, '');

  const handleSaveEndpoints = async () => {
    if (classifierUrlError || orchestratorUrlError || !isDirty) return;
    const cleanCls = classifierUrl.trim().replace(/\/+$/, '');
    const cleanOrch = orchestratorUrl.trim().replace(/\/+$/, '');
    setServiceBaseUrl('classifier', cleanCls);
    setServiceBaseUrl('orchestrator', cleanOrch);
    setSavedClassifierUrl(cleanCls);
    setSavedOrchestratorUrl(cleanOrch);
    setClassifierUrl(cleanCls);
    setOrchestratorUrl(cleanOrch);
    setFeedback('API base URLs saved locally and health checks re-run.');
    await onRefreshServices();
  };

  const handleResetEndpoints = async () => {
    setServiceBaseUrl('classifier', '');
    setServiceBaseUrl('orchestrator', '');
    const defCls = getServiceBaseUrl('classifier');
    const defOrch = getServiceBaseUrl('orchestrator');
    setSavedClassifierUrl(defCls);
    setSavedOrchestratorUrl(defOrch);
    setClassifierUrl(defCls);
    setOrchestratorUrl(defOrch);
    setFeedback('Service URLs restored to configured defaults.');
    await onRefreshServices();
  };

  const frontendOrigin =
    typeof window !== 'undefined' ? window.location.origin : 'Browser SPA';

  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={
          <Button
            variant="outline"
            size="sm"
            loading={isRefreshing}
            onClick={() => void onRefreshServices()}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Ping Services
          </Button>
        }
      >
        <CardTitle className="flex items-center gap-2">
          <Server className="h-4.5 w-4.5 text-[#22D3EE]" />
          <span>Service Configuration</span>
        </CardTitle>
        <CardDescription>
          Live health checks and browser-local base URL overrides for both independent backend services.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Frontend SPA Card */}
        <div className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <Globe className="h-4 w-4 text-[#22D3EE] shrink-0" />
            <div className="min-w-0">
              <p className="text-xs font-semibold text-slate-100">
                Frontend Application (Vite + React SPA)
              </p>
              <MonoText tone="muted" className="text-[11px] block truncate">
                Origin: {frontendOrigin}
              </MonoText>
            </div>
          </div>
          <Badge variant="success" dot>
            Online
          </Badge>
        </div>

        {isRefreshing && (
          <LoadingState
            variant="orbital"
            title="Pinging backend /health endpoints..."
            description="Checking YOLO11 Classifier and SatQuery Orchestrator availability."
          />
        )}

        {/* Dual Backend Service Cards + Safe Base URL Inputs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Classifier */}
          <div className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-100">
                  {SERVICE_CONFIGS.classifier.name}
                </p>
                <MonoText tone="muted" className="text-[10px] block mt-0.5">
                  Last checked: {formatCheckedAt(services.classifier.checkedAt)}
                  {services.classifier.latencyMs !== null
                    ? ` · ${services.classifier.latencyMs} ms`
                    : ''}
                </MonoText>
              </div>
              <Badge variant={getConnectionBadgeVariant(services.classifier.state)} dot>
                {formatConnectionLabel(services.classifier.state)}
              </Badge>
            </div>

            <Input
              type="url"
              label="Classifier API Base URL"
              value={classifierUrl}
              onChange={(e) => {
                setClassifierUrl(e.target.value);
                setFeedback(null);
              }}
              error={classifierUrlError ?? undefined}
            />

            <Text variant="muted" className="text-[11px]">
              {services.classifier.detail}
            </Text>

            {services.classifier.state === 'offline' && (
              <ErrorState
                title="Classifier Unreachable"
                message={services.classifier.detail}
                onRetry={() => void onRefreshServices()}
              />
            )}
          </div>

          {/* Orchestrator */}
          <div className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-4 space-y-3">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="text-xs font-semibold text-slate-100">
                  {SERVICE_CONFIGS.orchestrator.name}
                </p>
                <MonoText tone="muted" className="text-[10px] block mt-0.5">
                  Last checked: {formatCheckedAt(services.orchestrator.checkedAt)}
                  {services.orchestrator.latencyMs !== null
                    ? ` · ${services.orchestrator.latencyMs} ms`
                    : ''}
                </MonoText>
              </div>
              <Badge variant={getConnectionBadgeVariant(services.orchestrator.state)} dot>
                {formatConnectionLabel(services.orchestrator.state)}
              </Badge>
            </div>

            <Input
              type="url"
              label="Orchestrator API Base URL"
              value={orchestratorUrl}
              onChange={(e) => {
                setOrchestratorUrl(e.target.value);
                setFeedback(null);
              }}
              error={orchestratorUrlError ?? undefined}
            />

            <Text variant="muted" className="text-[11px]">
              {services.orchestrator.detail}
            </Text>
          </div>
        </div>

        {feedback && (
          <SuccessState title="Service Endpoints Updated" description={feedback} />
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <Button
            variant="outline"
            size="md"
            disabled={isDefaultUrls && !isDirty}
            onClick={() => void handleResetEndpoints()}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset URLs
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={!isDirty || Boolean(classifierUrlError || orchestratorUrlError)}
            onClick={() => void handleSaveEndpoints()}
            leftIcon={<Save className="h-3.5 w-3.5" />}
          >
            Save &amp; Test URLs
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
