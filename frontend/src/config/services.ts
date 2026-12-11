export type ServiceKey = 'classifier' | 'orchestrator';

export type ServiceReadiness = 'trained_ready' | 'scaffold_untrained';

export interface ServiceEndpointMeta {
  method: 'GET' | 'POST';
  path: string;
  description: string;
}

export interface ServiceConfig {
  key: ServiceKey;
  name: string;
  shortName: string;
  sourceLocation: string;
  defaultBaseUrl: string;
  readiness: ServiceReadiness;
  supportsBrowserUpload: boolean;
  corsEnabledInBackend: boolean;
  servesEvidenceImages: boolean;
  endpoints: ServiceEndpointMeta[];
  notes: string;
}

const STORAGE_KEYS: Record<ServiceKey, string> = {
  classifier: 'satquery.api.classifierUrl',
  orchestrator: 'satquery.api.orchestratorUrl',
};

export const SERVICE_CONFIGS: Record<ServiceKey, ServiceConfig> = {
  classifier: {
    key: 'classifier',
    name: 'YOLO11 Scene Classification Service',
    shortName: 'YOLO11 Classifier',
    sourceLocation: 'final_model/api.py',
    defaultBaseUrl:
      import.meta.env.VITE_CLASSIFIER_API_URL || 'http://localhost:8000',
    readiness: 'trained_ready',
    supportsBrowserUpload: true,
    corsEnabledInBackend: true,
    servesEvidenceImages: false,
    endpoints: [
      { method: 'GET', path: '/health', description: 'Server status & loaded YOLO11 models (v1–v4)' },
      { method: 'GET', path: '/classes', description: 'Unique & per-model class taxonomy' },
      { method: 'POST', path: '/predict', description: 'Multipart image upload classification (auto | v1..v4)' },
    ],
    notes:
      'Backed by trained YOLO11 weights (best_v1.pt–best_v4.pt). Supports browser multipart file uploads and CORS.',
  },
  orchestrator: {
    key: 'orchestrator',
    name: 'SatQuery AI Orchestration Service',
    shortName: 'SatQuery Orchestrator',
    sourceLocation: 'backend/main.py',
    defaultBaseUrl:
      import.meta.env.VITE_ORCHESTRATOR_API_URL || 'http://localhost:8001',
    readiness: 'scaffold_untrained',
    supportsBrowserUpload: false,
    corsEnabledInBackend: false,
    servesEvidenceImages: false,
    endpoints: [
      { method: 'GET', path: '/health', description: 'Service & GPU/CPU hardware telemetry' },
      { method: 'POST', path: '/api/v1/route', description: 'Deterministic TaskRouter intent classification' },
      { method: 'POST', path: '/api/v1/vqa', description: 'Path-based VQA (untrained fallback without checkpoint)' },
      { method: 'POST', path: '/api/v1/grounding', description: 'Path-based Grounding (requires trained checkpoint)' },
      { method: 'POST', path: '/api/v1/change', description: 'Path-based Bi-Temporal Change (requires checkpoint)' },
      { method: 'POST', path: '/api/v1/fusion', description: 'Path-based Optical-SAR Fusion (requires checkpoint)' },
    ],
    notes:
      'Expects local filesystem paths instead of browser uploads, lacks CORS middleware, and does not serve generated evidence PNGs over HTTP. Specialist checkpoints are not yet populated.',
  },
};

export function getServiceBaseUrl(key: ServiceKey): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEYS[key]);
    if (saved && saved.trim().length > 0) {
      return saved.trim().replace(/\/+$/, '');
    }
  } catch {
    // Ignore storage access issues
  }
  return SERVICE_CONFIGS[key].defaultBaseUrl.replace(/\/+$/, '');
}

export function setServiceBaseUrl(key: ServiceKey, url: string): void {
  try {
    const cleaned = url.trim().replace(/\/+$/, '');
    if (cleaned.length > 0) {
      window.localStorage.setItem(STORAGE_KEYS[key], cleaned);
    } else {
      window.localStorage.removeItem(STORAGE_KEYS[key]);
    }
  } catch {
    // Ignore storage access issues
  }
}
