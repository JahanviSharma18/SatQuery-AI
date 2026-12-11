import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import {
  AnalysisResultsPanel,
  ImageDropzoneViewer,
  QueryControlPanel,
  type AnalysisRunRecord,
  type ExecutionTraceStep,
} from '../components/analysis';
import type { AppShellContext } from '../components/layout';
import {
  classifySatelliteImage,
  tryRouteNaturalLanguageQuery,
} from '../services/apiClient';
import { loadWorkspacePreferences } from '../config/preferences';
import { getServiceBaseUrl } from '../config/services';
import type { ClassifierMode } from '../types/api';
import type { TraceTimelineStage } from '../types/trace';

function formatTime(): string {
  return new Date().toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function ImageAnalysisPage() {
  const { services, addSessionTrace } = useOutletContext<AppShellContext>();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<ClassifierMode>(
    () => loadWorkspacePreferences().defaultClassifierMode
  );
  const [topK, setTopK] = useState<number>(
    () => loadWorkspacePreferences().defaultTopK
  );

  const [status, setStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [errorDetail, setErrorDetail] = useState<string | null>(null);
  const [runRecord, setRunRecord] = useState<AnalysisRunRecord | null>(null);

  // Clean up object URLs on replacement or unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const handleSelectFile = useCallback((selected: File) => {
    if (!selected.type || !selected.type.startsWith('image/')) {
      setUploadError(
        `Unsupported file type "${selected.type || 'unknown'}". Please select an image file (PNG, JPEG, WEBP).`
      );
      return;
    }

    setUploadError(null);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
    setStatus('idle');
    setErrorMessage(null);
    setErrorDetail(null);
    setRunRecord(null);
  }, []);

  const handleClearFile = useCallback(() => {
    setFile(null);
    setPreviewUrl(null);
    setUploadError(null);
    setStatus('idle');
    setErrorMessage(null);
    setErrorDetail(null);
    setRunRecord(null);
  }, []);

  const handleRunAnalysis = useCallback(async () => {
    if (!file) return;

    setStatus('loading');
    setErrorMessage(null);
    setErrorDetail(null);

    const startedAtIso = new Date().toISOString();
    const runStartedPerf = performance.now();
    const executionId = `exec-${Date.now().toString(36)}-${Math.random()
      .toString(36)
      .slice(2, 6)}`;
    const classifierEndpoint = `${getServiceBaseUrl('classifier')}/predict?mode=${mode}&top_k=${Math.min(
      10,
      Math.max(1, topK)
    )}`;

    const trace: ExecutionTraceStep[] = [
      {
        id: 'validate',
        step: 'Image Input Validated',
        status: 'completed',
        detail: `Prepared "${file.name}" (${file.type}, ${(file.size / 1024).toFixed(1)} KB) for multipart upload.`,
        timestamp: formatTime(),
      },
      {
        id: 'query',
        step: 'Query Specification Captured',
        status: query.trim() ? 'completed' : 'skipped',
        detail: query.trim()
          ? `User prompt: "${query.trim()}"`
          : 'No natural-language question entered; running direct scene classification.',
        timestamp: formatTime(),
      },
    ];

    const timelineStages: TraceTimelineStage[] = [
      {
        id: 'input-received',
        order: 1,
        name: 'Input received',
        status: 'completed',
        durationMs: null,
        technicalDetail: `File "${file.name}" (${(file.size / 1024).toFixed(1)} KB, ${file.type}) staged in browser.`,
      },
      {
        id: 'input-validation',
        order: 2,
        name: 'Input validation',
        status: 'completed',
        durationMs: null,
        technicalDetail: `Verified browser image/* MIME type (${file.type}) prior to multipart FormData upload.`,
      },
    ];

    try {
      // Only query Orchestrator /api/v1/route if user entered a query AND orchestrator is online;
      // otherwise explicitly record why routing/VQA was skipped rather than fabricating a route.
      let routeOutcome = null;
      if (query.trim().length > 0) {
        if (services.orchestrator.state === 'online') {
          routeOutcome = await tryRouteNaturalLanguageQuery(query.trim());
          trace.push({
            id: 'route',
            step: 'Orchestrator Query Routing',
            status: routeOutcome.available ? 'completed' : 'warning',
            detail: routeOutcome.available
              ? `Routed to "${routeOutcome.data.task}" (${routeOutcome.durationMs} ms): ${routeOutcome.data.reason}`
              : routeOutcome.reason,
            timestamp: formatTime(),
          });
          timelineStages.push({
            id: 'workflow-routing',
            order: 3,
            name: 'Workflow routing',
            status: routeOutcome.available ? 'completed' : 'unavailable',
            durationMs: routeOutcome.available ? routeOutcome.durationMs : null,
            technicalDetail: routeOutcome.available
              ? `POST /api/v1/route → task="${routeOutcome.data.task}" (${routeOutcome.data.reason})`
              : routeOutcome.reason,
          });
        } else {
          routeOutcome = {
            available: false as const,
            endpoint: `${services.orchestrator.baseUrl}/api/v1/route`,
            reason:
              'Orchestrator /api/v1/route & /api/v1/vqa skipped in browser (missing CORS headers and untrained VQA weights).',
          };
          trace.push({
            id: 'route',
            step: 'Orchestrator Routing & VQA Check',
            status: 'warning',
            detail: routeOutcome.reason,
            timestamp: formatTime(),
          });
          timelineStages.push({
            id: 'workflow-routing',
            order: 3,
            name: 'Workflow routing',
            status: 'skipped',
            durationMs: null,
            technicalDetail: routeOutcome.reason,
          });
        }
      } else {
        timelineStages.push({
          id: 'workflow-routing',
          order: 3,
          name: 'Workflow routing',
          status: 'skipped',
          durationMs: null,
          technicalDetail: 'No query text supplied; executed direct YOLO11 scene classification.',
        });
      }

      timelineStages.push({
        id: 'model-loading',
        order: 4,
        name: 'Model loading',
        status: 'unavailable',
        durationMs: null,
        technicalDetail:
          'Models preload on final_model/api.py startup; per-request model load telemetry is not exposed by /predict.',
      });

      const outcome = await classifySatelliteImage(file, mode, topK);

      const selectedModel =
        'best_model' in outcome.data
          ? outcome.data.best_model
          : outcome.data.model_used;

      trace.push({
        id: 'predict',
        step: 'YOLO11 Classification Executed',
        status: 'completed',
        detail: `POST /predict?mode=${mode}&top_k=${topK} returned "${outcome.data.label}" (${(
          outcome.data.confidence * 100
        ).toFixed(2)}%) via ${selectedModel.toUpperCase()} in ${outcome.durationMs} ms.`,
        timestamp: formatTime(),
      });

      trace.push({
        id: 'render',
        step: 'Results & Confidence Consolidated',
        status: 'completed',
        detail: `Rendered Top-${outcome.data.top_predictions.length} uncalibrated softmax probabilities and trace.`,
        timestamp: formatTime(),
      });

      timelineStages.push(
        {
          id: 'inference',
          order: 5,
          name: 'Inference',
          status: 'completed',
          durationMs: outcome.durationMs,
          technicalDetail: `POST ${outcome.endpoint} → HTTP 200 · ${selectedModel.toUpperCase()} predicted "${outcome.data.label}" (${(
            outcome.data.confidence * 100
          ).toFixed(2)}%).`,
        },
        {
          id: 'post-processing',
          order: 6,
          name: 'Post-processing',
          status: 'unavailable',
          durationMs: null,
          technicalDetail:
            'Top-K slicing (probs.top5) and max-confidence selection execute inside classifier.py without separate server timing fields.',
        },
        {
          id: 'result-returned',
          order: 7,
          name: 'Result returned',
          status: 'completed',
          durationMs: null,
          technicalDetail: `Returned ${outcome.data.top_predictions.length} ranked predictions for "${outcome.data.filename}".`,
        }
      );

      const completedAtIso = new Date().toISOString();
      const totalDurationMs = Math.round(performance.now() - runStartedPerf);

      addSessionTrace({
        executionId,
        workflow: 'Image Analysis · YOLO11 Classification',
        filename: file.name,
        fileSizeBytes: file.size,
        fileMimeType: file.type,
        mode,
        requestedTopK: topK,
        query,
        endpoint: outcome.endpoint,
        startedAt: startedAtIso,
        completedAt: completedAtIso,
        totalDurationMs,
        status: 'completed',
        stages: timelineStages,
        result: outcome.data,
      });

      setRunRecord({
        result: outcome.data,
        durationMs: outcome.durationMs,
        endpoint: outcome.endpoint,
        query,
        mode,
        requestedTopK: topK,
        routeOutcome,
        trace,
        completedAt: completedAtIso,
      });
      setStatus('success');
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Failed to reach YOLO11 Scene Classification API.';
      const friendlyError =
        'Could not run scene classification. Verify that the YOLO11 Classifier service is running and reachable.';

      const failedStages: TraceTimelineStage[] = [
        ...timelineStages,
        {
          id: 'inference',
          order: 5,
          name: 'Inference',
          status: 'failed',
          durationMs: Math.round(performance.now() - runStartedPerf),
          technicalDetail: `POST ${classifierEndpoint} failed.`,
          errorDetail: msg,
        },
        {
          id: 'post-processing',
          order: 6,
          name: 'Post-processing',
          status: 'skipped',
          durationMs: null,
          technicalDetail: 'Skipped because inference did not complete.',
        },
        {
          id: 'result-returned',
          order: 7,
          name: 'Result returned',
          status: 'failed',
          durationMs: null,
          technicalDetail: 'Error response displayed to user.',
          errorDetail: friendlyError,
        },
      ];

      addSessionTrace({
        executionId,
        workflow: 'Image Analysis · YOLO11 Classification',
        filename: file.name,
        fileSizeBytes: file.size,
        fileMimeType: file.type,
        mode,
        requestedTopK: topK,
        query,
        endpoint: classifierEndpoint,
        startedAt: startedAtIso,
        completedAt: new Date().toISOString(),
        totalDurationMs: Math.round(performance.now() - runStartedPerf),
        status: 'failed',
        stages: failedStages,
        errorMessage: friendlyError,
        errorDetail: msg,
      });

      setErrorMessage(friendlyError);
      setErrorDetail(msg);
      setStatus('error');
    }
  }, [addSessionTrace, file, mode, query, services.orchestrator.baseUrl, services.orchestrator.state, topK]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start sq-animate-in">
      {/* Main Centerpiece: Interactive Satellite Image Dropzone & Viewer */}
      <div className="xl:col-span-7 xl:sticky xl:top-24">
        <ImageDropzoneViewer
          file={file}
          previewUrl={previewUrl}
          uploadError={uploadError}
          onSelectFile={handleSelectFile}
          onClearFile={handleClearFile}
        />
      </div>

      {/* Right Workspace Column: Query Controls + Results + Trace */}
      <div className="xl:col-span-5 space-y-5">
        <QueryControlPanel
          query={query}
          onQueryChange={setQuery}
          mode={mode}
          onModeChange={setMode}
          topK={topK}
          onTopKChange={setTopK}
          hasFile={file !== null}
          isAnalyzing={status === 'loading'}
          classifierOnline={services.classifier.state === 'online'}
          onRunAnalysis={() => void handleRunAnalysis()}
        />

        <AnalysisResultsPanel
          status={status}
          errorMessage={errorMessage}
          errorDetail={errorDetail}
          runRecord={runRecord}
          isStaleParams={
            runRecord !== null &&
            (runRecord.mode !== mode || runRecord.requestedTopK !== topK)
          }
          hasFile={file !== null}
          onRetry={() => void handleRunAnalysis()}
        />
      </div>
    </div>
  );
}
