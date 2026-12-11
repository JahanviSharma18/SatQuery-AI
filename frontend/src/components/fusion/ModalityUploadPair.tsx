import { Radio, Sun } from 'lucide-react';
import { ImageDropzoneViewer, type ImageDimensions } from '../analysis';
import { Badge, Card, Text } from '../ui';

export interface ModalitySlotState {
  file: File | null;
  previewUrl: string | null;
  dimensions: ImageDimensions | null;
  uploadError: string | null;
}

export interface ModalityUploadPairProps {
  optical: ModalitySlotState;
  sar: ModalitySlotState;
  onSelectOptical: (file: File) => void;
  onClearOptical: () => void;
  onOpticalLoaded: (dims: ImageDimensions) => void;
  onSelectSar: (file: File) => void;
  onClearSar: () => void;
  onSarLoaded: (dims: ImageDimensions) => void;
}

export function ModalityUploadPair({
  optical,
  sar,
  onSelectOptical,
  onClearOptical,
  onOpticalLoaded,
  onSelectSar,
  onClearSar,
  onSarLoaded,
}: ModalityUploadPairProps) {
  return (
    <section aria-label="Optical and SAR modality uploads" className="grid grid-cols-1 xl:grid-cols-2 gap-5">
      {/* Optical Imagery Slot */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="h-7 w-7 rounded-lg bg-[#22D3EE]/12 border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE]">
              <Sun className="h-4 w-4" />
            </span>
            <span className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
              Optical Imagery
            </span>
          </div>
          <Badge variant="cyan">Spectral / RGB (3 ch default)</Badge>
        </div>

        <ImageDropzoneViewer
          file={optical.file}
          previewUrl={optical.previewUrl}
          uploadError={optical.uploadError}
          onSelectFile={onSelectOptical}
          onClearFile={onClearOptical}
          onImageLoaded={onOpticalLoaded}
          accentTone="cyan"
          headerTitle="Optical"
          loadedBadgeLabel="Optical Loaded"
          emptyBadgeLabel="Optical Input"
          emptyTitle="Drop Optical satellite imagery"
          emptyDescription="Drag & drop a PNG, JPG, JPEG, or WEBP optical preview, or click to browse. Backend OpticalPreprocessor applies 2–98% percentile stretch across 3 channels."
          emptyBadges={['Optical · Spectral', 'PNG / JPG / WEBP', 'OpticalEncoder']}
        />

        <Card className="px-3.5 py-2.5 bg-[#0B1120]/80">
          <Text variant="muted" className="text-[11px] leading-relaxed">
            <strong className="text-slate-300 font-medium">Backend spec:</strong>{' '}
            <code className="text-[#22D3EE]">RasterLoader</code> supports GeoTIFF/TIFF/PNG/JPEG on disk; browser preview supports PNG/JPG/JPEG/WEBP.
          </Text>
        </Card>
      </div>

      {/* SAR Imagery Slot */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <span className="h-7 w-7 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/35 flex items-center justify-center text-[#3B82F6]">
              <Radio className="h-4 w-4" />
            </span>
            <span className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
              SAR Imagery
            </span>
          </div>
          <Badge variant="blue">Radar Backscatter (VV/VH · 2 ch)</Badge>
        </div>

        <ImageDropzoneViewer
          file={sar.file}
          previewUrl={sar.previewUrl}
          uploadError={sar.uploadError}
          onSelectFile={onSelectSar}
          onClearFile={onClearSar}
          onImageLoaded={onSarLoaded}
          accentTone="blue"
          headerTitle="SAR"
          loadedBadgeLabel="SAR Loaded"
          emptyBadgeLabel="SAR Input"
          emptyTitle="Drop SAR radar backscatter imagery"
          emptyDescription="Drag & drop a PNG, JPG, JPEG, or WEBP SAR backscatter render, or click to browse. Backend SARPreprocessor applies dB transform and [-35, 5] dB clipping."
          emptyBadges={['SAR · Microwave', 'PNG / JPG / WEBP', 'SAREncoder']}
        />

        <Card className="px-3.5 py-2.5 bg-[#0B1120]/80">
          <Text variant="muted" className="text-[11px] leading-relaxed">
            <strong className="text-slate-300 font-medium">Backend spec:</strong>{' '}
            Dual-pol VV/VH or HH/HV GeoTIFFs require backend path ingestion; standard browsers preview exported PNG/JPG/WEBP grayscale or composite renders.
          </Text>
        </Card>
      </div>
    </section>
  );
}
