import { AlertTriangle, Calendar, Info } from 'lucide-react';
import type { ImageDimensions } from '../analysis';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, MonoText, Text, Textarea } from '../ui';

export interface TemporalMetadata {
  dateT1: string;
  dateT2: string;
  sensorName: string;
  resolutionMeters: string;
  notes: string;
}

export interface TemporalMetadataPanelProps {
  metadata: TemporalMetadata;
  onChange: (next: TemporalMetadata) => void;
  dateValidationError: string | null;
  resolutionValidationError: string | null;
  t1Dimensions: ImageDimensions | null;
  t2Dimensions: ImageDimensions | null;
}

export function TemporalMetadataPanel({
  metadata,
  onChange,
  dateValidationError,
  resolutionValidationError,
  t1Dimensions,
  t2Dimensions,
}: TemporalMetadataPanelProps) {
  const updateField = <K extends keyof TemporalMetadata>(
    key: K,
    value: TemporalMetadata[K]
  ) => {
    onChange({
      ...metadata,
      [key]: value,
    });
  };

  const bothDimsLoaded = t1Dimensions !== null && t2Dimensions !== null;
  const dimsMatch =
    bothDimsLoaded &&
    t1Dimensions.width === t2Dimensions.width &&
    t1Dimensions.height === t2Dimensions.height;

  return (
    <Card>
      <CardHeader
        action={
          <Badge
            variant={dateValidationError ? 'error' : metadata.dateT1 && metadata.dateT2 ? 'cyan' : 'neutral'}
            dot
          >
            {dateValidationError
              ? 'Invalid Date Order'
              : metadata.dateT1 && metadata.dateT2
                ? 'Dates Validated'
                : 'Optional Metadata'}
          </Badge>
        }
      >
        <CardTitle className="flex items-center gap-2 text-sm">
          <Calendar className="h-4 w-4 text-[#22D3EE]" />
          <span>Acquisition Metadata</span>
        </CardTitle>
        <CardDescription>
          Record optional acquisition dates, sensor platform, and spatial resolution without inventing values.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            type="date"
            label="Acquisition Date (T1 — Before)"
            value={metadata.dateT1}
            onChange={(e) => updateField('dateT1', e.target.value)}
          />
          <Input
            type="date"
            label="Acquisition Date (T2 — After)"
            value={metadata.dateT2}
            onChange={(e) => updateField('dateT2', e.target.value)}
            error={dateValidationError ?? undefined}
          />
        </div>

        {dateValidationError && (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/10 border border-rose-500/35 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-rose-200"
          >
            <AlertTriangle className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
            <span>{dateValidationError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Input
            type="text"
            label="Sensor / Platform (Optional)"
            placeholder="e.g., Sentinel-2, Cartosat-2S, UAV"
            value={metadata.sensorName}
            onChange={(e) => updateField('sensorName', e.target.value)}
          />
          <Input
            type="number"
            step="any"
            min="0.01"
            label="Spatial Resolution (m/pixel)"
            placeholder="e.g., 10.0 or 0.65"
            value={metadata.resolutionMeters}
            onChange={(e) => updateField('resolutionMeters', e.target.value)}
            error={resolutionValidationError ?? undefined}
            helperText="Maps to pixel_resolution_meters in ChangeDetectionRequest."
          />
        </div>

        <Textarea
          label="Additional Observation Notes"
          placeholder="Optional context on cloud cover, seasonal differences, or expected change region..."
          value={metadata.notes}
          onChange={(e) => updateField('notes', e.target.value)}
          rows={2}
        />

        {/* Honest Dimension & Spatial Co-Registration Note */}
        <div className="rounded-xl bg-[#090F1D]/85 border border-slate-400/12 px-3.5 py-2.5 flex items-start gap-2.5">
          <Info className="h-4 w-4 text-[#3B82F6] shrink-0 mt-0.5" />
          <div className="space-y-0.5">
            {bothDimsLoaded && (
              <MonoText
                tone={dimsMatch ? 'cyan' : 'default'}
                className="block text-[11px]"
              >
                Pixel dimensions: T1 ({t1Dimensions.width}×{t1Dimensions.height}) vs T2 ({t2Dimensions.width}×{t2Dimensions.height})
                {dimsMatch ? ' — Dimensions match.' : ' — Dimension mismatch.'}
              </MonoText>
            )}
            <Text variant="muted" className="text-[11px] leading-relaxed">
              Matching pixel dimensions do <strong className="text-slate-300 font-medium">not</strong> prove spatial co-registration or CRS compatibility. True geospatial alignment is validated server-side via <code className="text-slate-300">RasterLoader.validate_spatial_compatibility()</code>.
            </Text>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
