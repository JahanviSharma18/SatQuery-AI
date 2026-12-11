import { useCallback, useEffect, useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { useOutletContext } from 'react-router-dom';
import type { ImageDimensions } from '../components/analysis';
import {
  ChangeDetectionControlPanel,
  ChangeDetectionExecutionTrace,
  ChangeDetectionHeader,
  ChangeDetectionResults,
  ComparisonViewer,
  TemporalImagePair,
  TemporalMetadataPanel,
  type TemporalMetadata,
  type TemporalSlotState,
} from '../components/change_detection';
import type { AppShellContext } from '../components/layout';
import { EmptyState } from '../components/states';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui';

const INITIAL_SLOT: TemporalSlotState = {
  file: null,
  previewUrl: null,
  dimensions: null,
  uploadError: null,
};

const INITIAL_METADATA: TemporalMetadata = {
  dateT1: '',
  dateT2: '',
  sensorName: '',
  resolutionMeters: '',
  notes: '',
};

export function ChangeDetectionPage() {
  const { services } = useOutletContext<AppShellContext>();

  const [t1, setT1] = useState<TemporalSlotState>(INITIAL_SLOT);
  const [t2, setT2] = useState<TemporalSlotState>(INITIAL_SLOT);
  const [metadata, setMetadata] = useState<TemporalMetadata>(INITIAL_METADATA);

  useEffect(() => {
    return () => {
      if (t1.previewUrl) URL.revokeObjectURL(t1.previewUrl);
    };
  }, [t1.previewUrl]);

  useEffect(() => {
    return () => {
      if (t2.previewUrl) URL.revokeObjectURL(t2.previewUrl);
    };
  }, [t2.previewUrl]);

  const handleSelectSlot = useCallback(
    (setter: React.Dispatch<React.SetStateAction<TemporalSlotState>>) =>
      (selected: File) => {
        if (!selected.type || !selected.type.startsWith('image/')) {
          setter((prev) => ({
            ...prev,
            uploadError: `Unsupported file type "${
              selected.type || 'unknown'
            }". Please select a PNG, JPG, JPEG, or WEBP image.`,
          }));
          return;
        }
        setter({
          file: selected,
          previewUrl: URL.createObjectURL(selected),
          dimensions: null,
          uploadError: null,
        });
      },
    []
  );

  const handleClearSlot = useCallback(
    (setter: React.Dispatch<React.SetStateAction<TemporalSlotState>>) => () => {
      setter(INITIAL_SLOT);
    },
    []
  );

  const handleLoadedSlot = useCallback(
    (setter: React.Dispatch<React.SetStateAction<TemporalSlotState>>) =>
      (dims: ImageDimensions) => {
        setter((prev) => ({ ...prev, dimensions: dims }));
      },
    []
  );

  const handleResetAll = useCallback(() => {
    setT1(INITIAL_SLOT);
    setT2(INITIAL_SLOT);
    setMetadata(INITIAL_METADATA);
  }, []);

  const dateValidationError = useMemo(() => {
    if (!metadata.dateT1 || !metadata.dateT2) return null;
    if (metadata.dateT2 <= metadata.dateT1) {
      return 'Acquisition date for T2 (After) must be strictly later than T1 (Before).';
    }
    return null;
  }, [metadata.dateT1, metadata.dateT2]);

  const resolutionValidationError = useMemo(() => {
    if (!metadata.resolutionMeters.trim()) return null;
    const val = Number(metadata.resolutionMeters);
    if (!Number.isFinite(val) || val <= 0) {
      return 'Spatial resolution must be a positive number in meters/pixel.';
    }
    return null;
  }, [metadata.resolutionMeters]);

  return (
    <div className="space-y-6 sq-animate-in">
      {/* 1. Page Header */}
      <ChangeDetectionHeader />

      {/* 2. T1 (Before) & T2 (After) Independent Upload Panels */}
      <TemporalImagePair
        t1={t1}
        t2={t2}
        onSelectT1={handleSelectSlot(setT1)}
        onClearT1={handleClearSlot(setT1)}
        onT1Loaded={handleLoadedSlot(setT1)}
        onSelectT2={handleSelectSlot(setT2)}
        onClearT2={handleClearSlot(setT2)}
        onT2Loaded={handleLoadedSlot(setT2)}
      />

      {/* 3. Visual Comparison Workspace (Side-by-Side, Swipe, Difference Disclosure) */}
      <ComparisonViewer
        t1PreviewUrl={t1.previewUrl}
        t2PreviewUrl={t2.previewUrl}
        t1Name={t1.file?.name ?? null}
        t2Name={t2.file?.name ?? null}
      />

      {/* 4. Metadata, Analysis Controls, Results & Trace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-6 space-y-5">
          <TemporalMetadataPanel
            metadata={metadata}
            onChange={setMetadata}
            dateValidationError={dateValidationError}
            resolutionValidationError={resolutionValidationError}
            t1Dimensions={t1.dimensions}
            t2Dimensions={t2.dimensions}
          />

          <ChangeDetectionControlPanel
            hasT1={t1.file !== null}
            hasT2={t2.file !== null}
            metadata={metadata}
            dateValidationError={dateValidationError}
            resolutionValidationError={resolutionValidationError}
            onResetAll={handleResetAll}
          />
        </div>

        <div className="xl:col-span-6 space-y-5">
          <ChangeDetectionResults
            hasT1={t1.file !== null}
            hasT2={t2.file !== null}
            t1Error={t1.uploadError}
            t2Error={t2.uploadError}
            metadata={metadata}
            orchestratorStatus={services.orchestrator}
          />

          <ChangeDetectionExecutionTrace
            t1={t1}
            t2={t2}
            metadata={metadata}
            dateValidationError={dateValidationError}
            resolutionValidationError={resolutionValidationError}
            orchestratorStatus={services.orchestrator}
          />
        </div>
      </div>

      {/* 5. Recent Change Analyses (Persistence Empty State) */}
      <Card>
        <CardHeader action={<Badge variant="neutral">Persistence Planned</Badge>}>
          <CardTitle className="flex items-center gap-2 text-sm">
            <History className="h-4 w-4 text-[#3B82F6]" />
            <span>Saved Change-Detection Analyses</span>
          </CardTitle>
          <CardDescription>
            Historical bi-temporal change records and exported masks.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <EmptyState
            icon={<History className="h-5 w-5" />}
            title="No saved change-detection history"
            description="Saved bi-temporal change-detection analyses will appear here once backend persistence (PostgreSQL + PostGIS) is implemented."
          />
        </CardContent>
      </Card>
    </div>
  );
}
