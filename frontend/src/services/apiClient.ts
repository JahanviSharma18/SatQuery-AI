import { getServiceBaseUrl, SERVICE_CONFIGS, type ServiceKey } from '../config/services';
import type { BadgeVariant } from '../components/ui/Badge';
import type {
  ClassifierClassesResponse,
  ClassifierHealthResponse,
  ClassifierMode,
  ClassifierPredictResponse,
  OrchestratorHealthResponse,
  QueryRouteResponse,
} from '../types/api';

export type ConnectionState = 'checking' | 'online' | 'unverified_cors' | 'offline';

export interface ServiceStatusSnapshot {
  key: ServiceKey;
  baseUrl: string;
  state: ConnectionState;
  latencyMs: number | null;
  detail: string;
  checkedAt: string | null;
  payload?: ClassifierHealthResponse | OrchestratorHealthResponse;
}

export function formatConnectionLabel(state: ConnectionState): string {
  switch (state) {
    case 'online':
      return 'Online';
    case 'checking':
      return 'Checking';
    case 'unverified_cors':
      return 'Unverified (CORS)';
    case 'offline':
      return 'Offline';
  }
}

export function getConnectionBadgeVariant(state: ConnectionState): BadgeVariant {
  switch (state) {
    case 'online':
      return 'success';
    case 'checking':
      return 'cyan';
    case 'unverified_cors':
      return 'warning';
    case 'offline':
      return 'error';
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = 3500
): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } finally {
    window.clearTimeout(timer);
  }
}

export async function pingServiceHealth(
  key: ServiceKey
): Promise<ServiceStatusSnapshot> {
  const baseUrl = getServiceBaseUrl(key);
  const config = SERVICE_CONFIGS[key];
  const started = performance.now();

  try {
    const response = await fetchWithTimeout(`${baseUrl}/health`);
    const latencyMs = Math.round(performance.now() - started);

    if (!response.ok) {
      return {
        key,
        baseUrl,
        state: 'offline',
        latencyMs,
        detail: `HTTP ${response.status} ${response.statusText}`,
        checkedAt: new Date().toISOString(),
      };
    }

    const data = (await response.json()) as
      | ClassifierHealthResponse
      | OrchestratorHealthResponse;

    const detail =
      key === 'classifier' && 'loaded_models' in data
        ? `${data.loaded_models.length} YOLO11 models loaded (${data.loaded_models.join(', ')})`
        : key === 'orchestrator' && 'hardware' in data
          ? `Device: ${data.hardware.current_device}`
          : 'Service reachable';

    return {
      key,
      baseUrl,
      state: 'online',
      latencyMs,
      detail,
      checkedAt: new Date().toISOString(),
      payload: data,
    };
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    const isCorsUnverified = !isTimeout && !config.corsEnabledInBackend;

    return {
      key,
      baseUrl,
      state: isCorsUnverified ? 'unverified_cors' : 'offline',
      latencyMs: null,
      detail: isTimeout
        ? 'Request timed out'
        : isCorsUnverified
          ? 'Browser check blocked by missing backend CORS headers'
          : 'Service unreachable',
      checkedAt: new Date().toISOString(),
    };
  }
}

export interface ClassifyImageOutcome {
  data: ClassifierPredictResponse;
  durationMs: number;
  endpoint: string;
}

export async function fetchClassifierClasses(): Promise<{
  data: ClassifierClassesResponse;
  durationMs: number;
  endpoint: string;
}> {
  const baseUrl = getServiceBaseUrl('classifier');
  const endpoint = `${baseUrl}/classes`;
  const started = performance.now();

  let response: Response;
  try {
    response = await fetchWithTimeout(endpoint, {}, 6000);
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Timed out fetching class taxonomy from ${endpoint}`);
    }
    throw new Error(
      `Could not reach YOLO11 Classifier /classes at ${baseUrl}. Confirm the service is running.`
    );
  }

  const durationMs = Math.round(performance.now() - started);
  if (!response.ok) {
    throw new Error(`HTTP ${response.status} ${response.statusText} from ${endpoint}`);
  }

  const data = (await response.json()) as ClassifierClassesResponse;
  return { data, durationMs, endpoint };
}

export async function classifySatelliteImage(
  file: File,
  mode: ClassifierMode = 'auto',
  topK = 5
): Promise<ClassifyImageOutcome> {
  const baseUrl = getServiceBaseUrl('classifier');
  const params = new URLSearchParams({
    mode,
    top_k: String(Math.min(10, Math.max(1, topK))),
  });
  const endpoint = `${baseUrl}/predict?${params.toString()}`;

  const formData = new FormData();
  formData.append('file', file);

  const started = performance.now();
  let response: Response;
  try {
    response = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        body: formData,
      },
      30000
    );
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new Error(`Request timed out after 30s calling ${endpoint}`);
    }
    throw new Error(
      `Network error reaching YOLO11 Classifier at ${baseUrl}. Confirm the service is running.`
    );
  }
  const durationMs = Math.round(performance.now() - started);

  if (!response.ok) {
    let detail = `${response.status} ${response.statusText}`;
    try {
      const errBody = (await response.json()) as { detail?: string };
      if (errBody?.detail) {
        detail = errBody.detail;
      }
    } catch {
      // Fall back to HTTP status string
    }
    throw new Error(detail);
  }

  const data = (await response.json()) as ClassifierPredictResponse;
  return { data, durationMs, endpoint };
}

export type RouteAttemptOutcome =
  | { available: true; data: QueryRouteResponse; durationMs: number; endpoint: string }
  | { available: false; reason: string; endpoint: string };

export async function tryRouteNaturalLanguageQuery(
  query: string
): Promise<RouteAttemptOutcome> {
  const baseUrl = getServiceBaseUrl('orchestrator');
  const endpoint = `${baseUrl}/api/v1/route`;
  const started = performance.now();

  try {
    const response = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          query,
          has_paired_temporal_images: false,
          has_sar_image: false,
        }),
      },
      3000
    );

    if (!response.ok) {
      return {
        available: false,
        endpoint,
        reason: `Orchestrator returned HTTP ${response.status}`,
      };
    }

    const data = (await response.json()) as QueryRouteResponse;
    return {
      available: true,
      data,
      durationMs: Math.round(performance.now() - started),
      endpoint,
    };
  } catch {
    return {
      available: false,
      endpoint,
      reason:
        'Orchestrator /api/v1/route could not be reached from the browser (missing backend CORS headers or service offline).',
    };
  }
}
