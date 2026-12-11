import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { ImageDropzoneViewer, type ImageDimensions } from '../components/analysis';
import {
  GroundingControlPanel,
  GroundingExecutionTrace,
  GroundingHeader,
  GroundingResultsPanel,
} from '../components/grounding';
import type { AppShellContext } from '../components/layout';
import type { GroundingDetectionItem } from '../types/api';

const EMPTY_DETECTIONS: GroundingDetectionItem[] = [];

export function ObjectGroundingPage() {
  const { services } = useOutletContext<AppShellContext>();

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState<ImageDimensions | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  // State hooks ready for verified detections once trained grounding endpoint is connected
  const [selectedDetectionIndex, setSelectedDetectionIndex] = useState<number | null>(null);
  const [showOverlays, setShowOverlays] = useState(true);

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
        `Unsupported file type "${selected.type || 'unknown'}". Please select a PNG, JPG, JPEG, or WEBP image.`
      );
      return;
    }

    setUploadError(null);
    setDimensions(null);
    setSelectedDetectionIndex(null);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  }, []);

  const handleClearFile = useCallback(() => {
    setFile(null);
    setPreviewUrl(null);
    setDimensions(null);
    setUploadError(null);
    setSelectedDetectionIndex(null);
  }, []);

  const handleClearAll = useCallback(() => {
    handleClearFile();
    setQuery('');
  }, [handleClearFile]);

  return (
    <div className="space-y-6 sq-animate-in">
      {/* 1. Grounding Page Header */}
      <GroundingHeader />

      {/* 2. Responsive Two-Column Grounding Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Column: Reusable Interactive Satellite Image Viewer */}
        <div className="xl:col-span-7 xl:sticky xl:top-24">
          <ImageDropzoneViewer
            file={file}
            previewUrl={previewUrl}
            uploadError={uploadError}
            onSelectFile={handleSelectFile}
            onClearFile={handleClearFile}
            onImageLoaded={setDimensions}
            emptyTitle="Drop satellite imagery for grounding"
            emptyDescription="Drag & drop a PNG, JPG, JPEG, or WEBP image, or click to browse. You can inspect, zoom, pan, and stage queries while grounding weights remain pending."
            emptyBadges={[
              'PNG / JPG / WEBP',
              'SatelliteGroundingModel',
              'Checkpoint Pending',
            ]}
          />
        </div>

        {/* Right Column: Grounding Controls, Results & Evidence, Execution Trace */}
        <div className="xl:col-span-5 space-y-5">
          <GroundingControlPanel
            query={query}
            onQueryChange={setQuery}
            hasFile={file !== null}
            onClearAll={handleClearAll}
          />

          <GroundingResultsPanel
            query={query}
            hasFile={file !== null}
            uploadError={uploadError}
            orchestratorStatus={services.orchestrator}
            detections={EMPTY_DETECTIONS}
            selectedDetectionIndex={selectedDetectionIndex}
            onSelectDetection={setSelectedDetectionIndex}
            showOverlays={showOverlays}
            onToggleOverlays={() => setShowOverlays((prev) => !prev)}
          />

          <GroundingExecutionTrace
            file={file}
            dimensions={dimensions}
            uploadError={uploadError}
            query={query}
            orchestratorStatus={services.orchestrator}
          />
        </div>
      </div>
    </div>
  );
}
