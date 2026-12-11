export interface DocumentedModelMetric {
  version: 'V1' | 'V2' | 'V3' | 'V4';
  key: 'v1' | 'v2' | 'v3' | 'v4';
  dataset: string;
  architecture: string;
  classes: number;
  epochs: number;
  top1Accuracy: number;
  top5Accuracy: number;
  valLoss: number | null;
  totalImages: number;
  trainImages: number;
  valImages: number;
  deployedSizeMb: number;
  weightFile: string;
  specialty: string;
}

/**
 * Verified from Model Training Insights PDF and final_model/classifier.py.
 * Documented validation metrics on respective benchmark splits (not live telemetry).
 */
export const DOCUMENTED_YOLO_MODELS: DocumentedModelMetric[] = [
  {
    version: 'V1',
    key: 'v1',
    dataset: 'CLRS + UC Merced',
    architecture: 'YOLO11m-cls',
    classes: 40,
    epochs: 36,
    top1Accuracy: 92.8,
    top5Accuracy: 99.6,
    valLoss: 0.2809,
    totalImages: 17099,
    trainImages: 16099,
    valImages: 1000,
    deployedSizeMb: 20.98,
    weightFile: 'best_v1.pt',
    specialty: 'General aerial scenes (bare_land, port, playground, storage_tank)',
  },
  {
    version: 'V2',
    key: 'v2',
    dataset: 'NWPU-RESISC45',
    architecture: 'YOLO11s-cls',
    classes: 45,
    epochs: 25,
    top1Accuracy: 96.8,
    top5Accuracy: 99.9,
    valLoss: null,
    totalImages: 31500,
    trainImages: 25200,
    valImages: 6300,
    deployedSizeMb: 10.62,
    weightFile: 'best_v2.pt',
    specialty: 'Balanced 700-image/class wide-angle aerial & satellite scenes',
  },
  {
    version: 'V3',
    key: 'v3',
    dataset: 'EuroSAT',
    architecture: 'YOLO11m-cls',
    classes: 10,
    epochs: 50,
    top1Accuracy: 98.78,
    top5Accuracy: 100.0,
    valLoss: 0.0467,
    totalImages: 27000,
    trainImages: 21600,
    valImages: 5400,
    deployedSizeMb: 19.93,
    weightFile: 'best_v3.pt',
    specialty: 'Sentinel-2 land cover (annualcrop, forest, pasture, sealake)',
  },
  {
    version: 'V4',
    key: 'v4',
    dataset: 'PatternNet',
    architecture: 'YOLO11m-cls',
    classes: 38,
    epochs: 26,
    top1Accuracy: 99.62,
    top5Accuracy: 100.0,
    valLoss: 0.0106,
    totalImages: 30400,
    trainImages: 24320,
    valImages: 6080,
    deployedSizeMb: 20.02,
    weightFile: 'best_v4.pt',
    specialty: 'High-resolution close-up infrastructure (solar_panel, airplane, oil_well)',
  },
];

export const DOCUMENTED_TOTAL_TRAINING_IMAGES = 105999; // 87,219 train + 18,780 val

export const DOCUMENTED_TRAINING_CONFIG = {
  framework: 'Ultralytics YOLO11 (classification)',
  hardware: '2 × NVIDIA Tesla T4 (15 GB VRAM each), Kaggle',
  inputResolution: '224 × 224 RGB',
  optimizer: 'AdamW',
  lrSchedule: 'Cosine decay (cos_lr=True)',
  batchSize: 128,
  trainImages: 87219,
  valImages: 18780,
  documentedLatency: '< 30 ms combined ensemble latency',
};

export interface WorkflowModelAvailabilityItem {
  id: string;
  workflow: string;
  modelName: string;
  service: string;
  endpoint: string;
  status: 'trained_available' | 'checkpoint_pending';
  statusLabel: string;
  summary: string;
  route: string;
}

export const DOCUMENTED_WORKFLOW_AVAILABILITY: WorkflowModelAvailabilityItem[] = [
  {
    id: 'scene-classification',
    workflow: 'Satellite Scene Classification',
    modelName: 'SatelliteSceneClassifier (YOLO11 v1–v4)',
    service: 'final_model/api.py',
    endpoint: 'POST /predict',
    status: 'trained_available',
    statusLabel: 'Trained & Available',
    summary:
      'Backed by verified weights (best_v1.pt–best_v4.pt), CORS enabled, and browser multipart upload.',
    route: '/analysis',
  },
  {
    id: 'vqa',
    workflow: 'Visual Question Answering (VQA)',
    modelName: 'RemoteSensingVQAModel / LightweightRSVQAModel',
    service: 'backend/main.py',
    endpoint: 'POST /api/v1/vqa',
    status: 'checkpoint_pending',
    statusLabel: 'Checkpoint Pending',
    summary:
      'Falls back to untrained LightweightRSVQAModel without a GeoChat/LoRA checkpoint; lacks browser upload & CORS.',
    route: '/analysis',
  },
  {
    id: 'grounding',
    workflow: 'Text-Guided Object Grounding',
    modelName: 'SatelliteGroundingModel (ResNet34 + GRU)',
    service: 'backend/main.py',
    endpoint: 'POST /api/v1/grounding',
    status: 'checkpoint_pending',
    statusLabel: 'Checkpoint Pending',
    summary:
      'Architecture and NMS pipeline exist, but no trained grounding weights exist in backend/models/.',
    route: '/grounding',
  },
  {
    id: 'change-detection',
    workflow: 'Bi-Temporal Change Detection',
    modelName: 'SiameseUNet (Shared ResNet18 Encoder)',
    service: 'backend/main.py',
    endpoint: 'POST /api/v1/change',
    status: 'checkpoint_pending',
    statusLabel: 'Checkpoint Pending',
    summary:
      'Bi-temporal comparison UI is ready; SiameseUNet weights are untrained and endpoint lacks CORS/upload/HTTP evidence serving.',
    route: '/change-detection',
  },
  {
    id: 'optical-sar-fusion',
    workflow: 'Optical-SAR Multimodal Fusion',
    modelName: 'DualBranchFusionModel (Cross-Attention)',
    service: 'backend/main.py',
    endpoint: 'POST /api/v1/fusion',
    status: 'checkpoint_pending',
    statusLabel: 'Checkpoint Pending',
    summary:
      'Dual ResNet18 branch model for 19 BigEarthNet classes initializes untrained weights without checkpoints or browser upload.',
    route: '/fusion',
  },
];
