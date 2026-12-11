/**
 * Verified API contracts matching:
 * 1) final_model/api.py (YOLO11 Scene Classification Service)
 * 2) backend/main.py & backend/api/schemas.py & ml/evidence/result_schema.py
 */

export type ClassifierModelKey = 'v1' | 'v2' | 'v3' | 'v4';
export type ClassifierMode = 'auto' | ClassifierModelKey;

export interface ClassifierModelSpec {
  file: string;
  name: string;
  dataset_size: number;
  accuracy: string;
}

export interface ClassifierHealthResponse {
  status: string;
  loaded_models: string[];
  specs: Record<string, ClassifierModelSpec>;
}

export interface ClassifierClassesResponse {
  total_unique_classes: number;
  unique_classes: string[];
  by_model: Record<string, string[]>;
}

export interface ClassifierPredictionItem {
  label: string;
  confidence: number;
}

export interface ClassifierAutoResponse {
  filename: string;
  label: string;
  confidence: number;
  best_model: ClassifierModelKey;
  model_name: string;
  top_predictions: ClassifierPredictionItem[];
  all_models: Record<string, ClassifierPredictionItem>;
}

export interface ClassifierSingleResponse {
  filename: string;
  model_used: ClassifierModelKey;
  model_name: string;
  label: string;
  confidence: number;
  top_predictions: ClassifierPredictionItem[];
}

export type ClassifierPredictResponse = ClassifierAutoResponse | ClassifierSingleResponse;

/* --- Main SatQuery AI Backend (backend/main.py) --- */

export type SpecialistTask = 'vqa' | 'grounding' | 'temporal_change' | 'optical_sar';

export interface OrchestratorHealthResponse {
  status: string;
  hardware: {
    cuda_available: boolean;
    gpu_name?: string;
    current_device: string;
    total_vram_gb: number;
    allocated_vram_gb: number;
    free_vram_gb: number;
  };
}

export interface QueryRouteRequest {
  query: string;
  has_paired_temporal_images?: boolean;
  has_sar_image?: boolean;
}

export interface QueryRouteResponse {
  task: SpecialistTask;
  reason: string;
  confidence: number;
}

export interface EvidenceArtifacts {
  change_mask: string | null;
  overlay: string | null;
  bounding_box_image: string | null;
  feature_map: string | null;
}

export interface SatQueryResult<TPrediction = unknown> {
  task: SpecialistTask;
  prediction: TPrediction;
  confidence: number;
  is_calibrated: boolean;
  model: string;
  evidence: EvidenceArtifacts;
  metadata: Record<string, unknown>;
  timestamp: string;
}

export interface VQARequest {
  image_path: string;
  question: string;
  max_new_tokens?: number;
}

export interface GroundingRequest {
  image_path: string;
  query: string;
  box_threshold?: number;
  nms_threshold?: number;
}

export interface GroundingDetectionItem {
  label: string;
  confidence: number;
  box_normalized_xyxy: [number, number, number, number];
  box_pixel_xyxy: [number, number, number, number];
}

export interface ChangeDetectionRequest {
  image_t1_path: string;
  image_t2_path: string;
  pixel_resolution_meters?: number | null;
  threshold?: number;
}

export interface FusionRequest {
  optical_path?: string | null;
  sar_path?: string | null;
  mode?: 'both' | 'optical_only' | 'sar_only';
  top_k?: number;
}
