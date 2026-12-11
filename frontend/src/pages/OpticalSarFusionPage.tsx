import { useCallback, useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { ImageDimensions } from '../components/analysis';
import {
  DualModalityViewer,
  FusionConfigPanel,
  FusionExecutionTrace,
  FusionHeader,
  FusionResultsPanel,
  ModalityUploadPair,
  type FusionMode,
  type ModalitySlotState,
} from '../components/fusion';
import type { AppShellContext } from '../components/layout';

const INITIAL_SLOT: ModalitySlotState = {
  file: null,
  previewUrl: null,
  dimensions: null,
  uploadError: null,
};

function nowTime(): string {
  return new Date().toLocaleTimeString([], {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function OpticalSarFusionPage() {
  const { services } = useOutletContext<AppShellContext>();

  const [optical, setOptical] = useState<ModalitySlotState>(INITIAL_SLOT);
  const [sar, setSar] = useState<ModalitySlotState>(INITIAL_SLOT);
  const [opticalUploadedAt, setOpticalUploadedAt] = useState<string | null>(null);
  const [sarUploadedAt, setSarUploadedAt] = useState<string | null>(null);

  const [mode, setMode] = useState<FusionMode>('both');
  const [topK, setTopK] = useState(5);

  useEffect(() => {
    return () => {
      if (optical.previewUrl) URL.revokeObjectURL(optical.previewUrl);
    };
  }, [optical.previewUrl]);

  useEffect(() => {
    return () => {
      if (sar.previewUrl) URL.revokeObjectURL(sar.previewUrl);
    };
  }, [sar.previewUrl]);

  const handleSelectOptical = useCallback((selected: File) => {
    if (!selected.type || !selected.type.startsWith('image/')) {
      setOptical((prev) => ({
        ...prev,
        uploadError: `Unsupported file type "${
          selected.type || 'unknown'
        }". Please select a PNG, JPG, JPEG, or WEBP image.`,
      }));
      return;
    }
    setOptical({
      file: selected,
      previewUrl: URL.createObjectURL(selected),
      dimensions: null,
      uploadError: null,
    });
    setOpticalUploadedAt(nowTime());
  }, []);

  const handleClearOptical = useCallback(() => {
    setOptical(INITIAL_SLOT);
    setOpticalUploadedAt(null);
  }, []);

  const handleOpticalLoaded = useCallback((dims: ImageDimensions) => {
    setOptical((prev) => ({ ...prev, dimensions: dims }));
  }, []);

  const handleSelectSar = useCallback((selected: File) => {
    if (!selected.type || !selected.type.startsWith('image/')) {
      setSar((prev) => ({
        ...prev,
        uploadError: `Unsupported file type "${
          selected.type || 'unknown'
        }". Please select a PNG, JPG, JPEG, or WEBP image.`,
      }));
      return;
    }
    setSar({
      file: selected,
      previewUrl: URL.createObjectURL(selected),
      dimensions: null,
      uploadError: null,
    });
    setSarUploadedAt(nowTime());
  }, []);

  const handleClearSar = useCallback(() => {
    setSar(INITIAL_SLOT);
    setSarUploadedAt(null);
  }, []);

  const handleSarLoaded = useCallback((dims: ImageDimensions) => {
    setSar((prev) => ({ ...prev, dimensions: dims }));
  }, []);

  const handleResetAll = useCallback(() => {
    handleClearOptical();
    handleClearSar();
    setMode('both');
    setTopK(5);
  }, [handleClearOptical, handleClearSar]);

  const modeValidationError = useMemo(() => {
    if (mode === 'both' && (!optical.file || !sar.file)) {
      return "Joint 'both' mode requires both Optical Imagery and SAR Imagery.";
    }
    if (mode === 'optical_only' && !optical.file) {
      return "Mode 'optical_only' requires an Optical image upload.";
    }
    if (mode === 'sar_only' && !sar.file) {
      return "Mode 'sar_only' requires a SAR image upload.";
    }
    return null;
  }, [mode, optical.file, sar.file]);

  return (
    <div className="space-y-6 sq-animate-in">
      {/* 1. Page Header */}
      <FusionHeader />

      {/* 2. Optical & SAR Separate Upload Panels */}
      <ModalityUploadPair
        optical={optical}
        sar={sar}
        onSelectOptical={handleSelectOptical}
        onClearOptical={handleClearOptical}
        onOpticalLoaded={handleOpticalLoaded}
        onSelectSar={handleSelectSar}
        onClearSar={handleClearSar}
        onSarLoaded={handleSarLoaded}
      />

      {/* 3. Dual-Modality Preview & Comparison Viewer */}
      <DualModalityViewer optical={optical} sar={sar} />

      {/* 4. Fusion Config, Results & Trace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5">
          <FusionConfigPanel
            mode={mode}
            onModeChange={setMode}
            topK={topK}
            onTopKChange={setTopK}
            hasOptical={optical.file !== null}
            hasSar={sar.file !== null}
            modeValidationError={modeValidationError}
            onResetAll={handleResetAll}
          />
        </div>

        <div className="xl:col-span-7 space-y-5">
          <FusionResultsPanel
            optical={optical}
            sar={sar}
            mode={mode}
            topK={topK}
            orchestratorStatus={services.orchestrator}
          />

          <FusionExecutionTrace
            optical={optical}
            sar={sar}
            mode={mode}
            modeValidationError={modeValidationError}
            orchestratorStatus={services.orchestrator}
            timestamps={{ opticalUploadedAt, sarUploadedAt }}
          />
        </div>
      </div>
    </div>
  );
}
