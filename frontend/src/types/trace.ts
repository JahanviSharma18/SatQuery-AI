import type { ClassifierMode, ClassifierPredictResponse } from './api';

export type TraceStageStatus = 'completed' | 'failed' | 'unavailable' | 'skipped';

export interface TraceTimelineStage {
  id: string;
  order: number;
  name: string;
  status: TraceStageStatus;
  durationMs: number | null;
  technicalDetail: string;
  errorDetail?: string;
}

export interface SessionExecutionTrace {
  executionId: string;
  workflow: string;
  filename: string;
  fileSizeBytes: number;
  fileMimeType: string;
  mode: ClassifierMode;
  requestedTopK: number;
  query: string;
  endpoint: string;
  startedAt: string;
  completedAt: string;
  totalDurationMs: number;
  status: 'completed' | 'failed';
  stages: TraceTimelineStage[];
  result?: ClassifierPredictResponse;
  errorMessage?: string;
  errorDetail?: string;
}
