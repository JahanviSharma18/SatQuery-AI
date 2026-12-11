import { ImageDropzoneViewer, type ImageDimensions } from '../analysis';

export interface TemporalSlotState {
  file: File | null;
  previewUrl: string | null;
  dimensions: ImageDimensions | null;
  uploadError: string | null;
}

export interface TemporalImagePairProps {
  t1: TemporalSlotState;
  t2: TemporalSlotState;
  onSelectT1: (file: File) => void;
  onClearT1: () => void;
  onT1Loaded: (dims: ImageDimensions) => void;
  onSelectT2: (file: File) => void;
  onClearT2: () => void;
  onT2Loaded: (dims: ImageDimensions) => void;
}

export function TemporalImagePair({
  t1,
  t2,
  onSelectT1,
  onClearT1,
  onT1Loaded,
  onSelectT2,
  onClearT2,
  onT2Loaded,
}: TemporalImagePairProps) {
  return (
    <section aria-label="Bi-temporal satellite image inputs" className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      <ImageDropzoneViewer
        file={t1.file}
        previewUrl={t1.previewUrl}
        uploadError={t1.uploadError}
        onSelectFile={onSelectT1}
        onClearFile={onClearT1}
        onImageLoaded={onT1Loaded}
        headerTitle="Image T1 — Before"
        loadedBadgeLabel="T1 Loaded"
        emptyBadgeLabel="T1 Before"
        emptyTitle="Drop earlier observation (T1 — Before)"
        emptyDescription="Drag & drop a PNG, JPG, JPEG, or WEBP satellite image representing the earlier baseline observation, or click to browse."
        emptyBadges={['T1 Baseline', 'PNG / JPG / WEBP', 'Zoom & Pan']}
      />

      <ImageDropzoneViewer
        file={t2.file}
        previewUrl={t2.previewUrl}
        uploadError={t2.uploadError}
        onSelectFile={onSelectT2}
        onClearFile={onClearT2}
        onImageLoaded={onT2Loaded}
        headerTitle="Image T2 — After"
        loadedBadgeLabel="T2 Loaded"
        emptyBadgeLabel="T2 After"
        emptyTitle="Drop later observation (T2 — After)"
        emptyDescription="Drag & drop a PNG, JPG, JPEG, or WEBP satellite image representing the later observation for visual comparison."
        emptyBadges={['T2 Later', 'PNG / JPG / WEBP', 'Zoom & Pan']}
      />
    </section>
  );
}
