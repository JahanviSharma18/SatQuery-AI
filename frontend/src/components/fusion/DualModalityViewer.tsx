import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  AlertTriangle,
  Columns2,
  Maximize,
  Minimize,
  MoveHorizontal,
  Radio,
  RotateCcw,
  Sun,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EmptyState } from '../states';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';
import type { ModalitySlotState } from './ModalityUploadPair';

type DualViewerMode = 'side_by_side' | 'swipe';

export interface DualModalityViewerProps {
  optical: ModalitySlotState;
  sar: ModalitySlotState;
}

export function DualModalityViewer({ optical, sar }: DualModalityViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const swipeBoxRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<DualViewerMode>('side_by_side');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [swipePercent, setSwipePercent] = useState(50);
  const [isDraggingSwipe, setIsDraggingSwipe] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const panOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const hasAny = optical.previewUrl !== null || sar.previewUrl !== null;
  const hasBoth = optical.previewUrl !== null && sar.previewUrl !== null;

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setSwipePercent(50);
  };

  const toggleFullscreen = async () => {
    if (!containerRef.current) return;
    try {
      if (document.fullscreenElement === containerRef.current) {
        await document.exitFullscreen();
      } else {
        await containerRef.current.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const handlePanDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!hasAny || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    panOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePanMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !panOriginRef.current) return;
    setPan({
      x: panOriginRef.current.panX + (event.clientX - panOriginRef.current.x),
      y: panOriginRef.current.panY + (event.clientY - panOriginRef.current.y),
    });
  };

  const handlePanUp = (event: PointerEvent<HTMLDivElement>) => {
    if (isPanning) {
      setIsPanning(false);
      panOriginRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const updateSwipe = (clientX: number) => {
    if (!swipeBoxRef.current) return;
    const rect = swipeBoxRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSwipePercent(Math.min(98, Math.max(2, Number(pct.toFixed(1)))));
  };

  const handleSwipeDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDraggingSwipe(true);
    updateSwipe(event.clientX);
  };

  const handleSwipeMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingSwipe) return;
    updateSwipe(event.clientX);
  };

  const handleSwipeUp = (event: PointerEvent<HTMLDivElement>) => {
    if (isDraggingSwipe) {
      setIsDraggingSwipe(false);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const bothDimsKnown = optical.dimensions !== null && sar.dimensions !== null;
  const dimsMatch =
    bothDimsKnown &&
    optical.dimensions!.width === sar.dimensions!.width &&
    optical.dimensions!.height === sar.dimensions!.height;

  return (
    <div ref={containerRef} className={isFullscreen ? 'bg-[#070B14] p-4 h-screen flex flex-col' : ''}>
      <Card noPadding variant="accent" className={`overflow-hidden flex flex-col ${isFullscreen ? 'flex-1' : ''}`}>
        <CardHeader className="px-4 sm:px-5 pt-4 pb-3 mb-0 border-b border-slate-400/12 bg-[#0B1120]/90">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Columns2 className="h-4 w-4 text-[#22D3EE]" />
                <span>Dual-Modality Preview &amp; Comparison</span>
              </CardTitle>
              <CardDescription>
                Inspect Optical spectral and SAR radar backscatter observations together with synchronized zoom.
              </CardDescription>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasBoth && (
                <div
                  role="tablist"
                  aria-label="Dual modality comparison mode"
                  className="inline-flex rounded-xl bg-[#090F1D] border border-slate-400/15 p-1 gap-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'side_by_side'}
                    onClick={() => setMode('side_by_side')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      mode === 'side_by_side'
                        ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/35'
                        : 'text-slate-400 hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    <Columns2 className="h-3.5 w-3.5" />
                    <span>Side-by-Side</span>
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={mode === 'swipe'}
                    onClick={() => setMode('swipe')}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                      mode === 'swipe'
                        ? 'bg-[#3B82F6]/20 text-blue-300 border border-[#3B82F6]/40'
                        : 'text-slate-400 hover:text-slate-100 border border-transparent'
                    }`}
                  >
                    <MoveHorizontal className="h-3.5 w-3.5" />
                    <span>Swipe Overlay</span>
                  </button>
                </div>
              )}

              {hasAny && (
                <>
                  <div className="inline-flex items-center rounded-lg bg-[#111B2D] border border-slate-400/15 p-0.5">
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))}
                      disabled={zoom <= 0.5}
                      aria-label="Zoom out dual viewer"
                      className="p-1.5 text-slate-300 hover:text-[#22D3EE] disabled:opacity-40 cursor-pointer"
                    >
                      <ZoomOut className="h-3.5 w-3.5" />
                    </button>
                    <span className="px-2 font-mono text-[11px] text-slate-200 min-w-[44px] text-center">
                      {Math.round(zoom * 100)}%
                    </span>
                    <button
                      type="button"
                      onClick={() => setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))}
                      disabled={zoom >= 3}
                      aria-label="Zoom in dual viewer"
                      className="p-1.5 text-slate-300 hover:text-[#22D3EE] disabled:opacity-40 cursor-pointer"
                    >
                      <ZoomIn className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={resetView}
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    Fit
                  </Button>

                  <button
                    type="button"
                    onClick={() => void toggleFullscreen()}
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                    className="h-8 w-8 rounded-lg border border-slate-700/80 bg-[#111B2D] text-slate-300 hover:text-[#22D3EE] hover:border-[#22D3EE]/35 inline-flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {isFullscreen ? (
                      <Minimize className="h-3.5 w-3.5" />
                    ) : (
                      <Maximize className="h-3.5 w-3.5" />
                    )}
                  </button>
                </>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className={`p-4 sm:p-5 bg-[#070B14] space-y-4 ${isFullscreen ? 'flex-1 overflow-y-auto' : ''}`}>
          {!hasAny ? (
            <EmptyState
              icon={<Columns2 className="h-5 w-5" />}
              title="Upload Optical and/or SAR imagery above"
              description="Load either modality (or both) to inspect spectral and radar views side-by-side with synchronized zoom, pan, fit-to-screen, and swipe comparison."
            />
          ) : mode === 'swipe' && hasBoth ? (
            <div className="space-y-3">
              <div
                ref={swipeBoxRef}
                onPointerDown={handleSwipeDown}
                onPointerMove={handleSwipeMove}
                onPointerUp={handleSwipeUp}
                onPointerCancel={handleSwipeUp}
                className="relative h-[320px] sm:h-[420px] w-full rounded-xl bg-[#0B1120] border border-slate-400/15 overflow-hidden select-none touch-none cursor-ew-resize"
              >
                <div className="absolute inset-0 flex items-center justify-center p-2">
                  <img
                    src={sar.previewUrl!}
                    alt="SAR radar observation"
                    draggable={false}
                    className="max-h-full max-w-full object-contain transition-transform duration-100 ease-out"
                    style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                  />
                </div>
                <div
                  className="absolute inset-0 flex items-center justify-center p-2"
                  style={{ clipPath: `inset(0 ${100 - swipePercent}% 0 0)` }}
                >
                  <img
                    src={optical.previewUrl!}
                    alt="Optical observation"
                    draggable={false}
                    className="max-h-full max-w-full object-contain transition-transform duration-100 ease-out"
                    style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                  />
                </div>

                <div className="pointer-events-none absolute top-3 left-3 z-10">
                  <Badge variant="cyan" icon={<Sun className="h-3 w-3" />}>
                    Optical
                  </Badge>
                </div>
                <div className="pointer-events-none absolute top-3 right-3 z-10">
                  <Badge variant="blue" icon={<Radio className="h-3 w-3" />}>
                    SAR
                  </Badge>
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 z-20 w-0.5 bg-[#22D3EE] shadow-[0_0_12px_#22D3EE]"
                  style={{ left: `${swipePercent}%` }}
                >
                  <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-9 w-9 rounded-full bg-[#0B1120] border-2 border-[#22D3EE] text-[#22D3EE] flex items-center justify-center shadow-[0_0_18px_rgba(34,211,238,0.45)]">
                    <MoveHorizontal className="h-4 w-4" />
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 px-1">
                <MonoText tone="cyan" className="text-[11px] shrink-0">
                  Optical ({Math.round(swipePercent)}%)
                </MonoText>
                <input
                  type="range"
                  min={2}
                  max={98}
                  step={1}
                  value={Math.round(swipePercent)}
                  onChange={(e) => setSwipePercent(Number(e.target.value))}
                  aria-label="Swipe split between Optical and SAR"
                  className="w-full accent-[#22D3EE] cursor-pointer"
                />
                <MonoText tone="blue" className="text-[11px] shrink-0">
                  SAR ({Math.round(100 - swipePercent)}%)
                </MonoText>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Optical Pane */}
              <div className="rounded-xl bg-[#0B1120] border border-[#22D3EE]/25 overflow-hidden flex flex-col">
                <div className="px-3.5 py-2 border-b border-slate-400/12 flex items-center justify-between gap-2">
                  <Badge variant="cyan" icon={<Sun className="h-3 w-3" />}>
                    Optical
                  </Badge>
                  <MonoText tone="muted" className="text-[11px] truncate">
                    {optical.file?.name ?? 'Not uploaded'}
                  </MonoText>
                </div>
                <div
                  onPointerDown={handlePanDown}
                  onPointerMove={handlePanMove}
                  onPointerUp={handlePanUp}
                  onPointerCancel={handlePanUp}
                  className={`h-[260px] sm:h-[320px] overflow-hidden flex items-center justify-center p-2 select-none ${
                    optical.previewUrl ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
                  }`}
                >
                  {optical.previewUrl ? (
                    <img
                      src={optical.previewUrl}
                      alt="Optical satellite preview"
                      draggable={false}
                      className="max-h-full max-w-full object-contain transition-transform duration-75 ease-out"
                      style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                    />
                  ) : (
                    <Text variant="muted">Optical image not uploaded</Text>
                  )}
                </div>
                {optical.dimensions && (
                  <div className="px-3.5 py-1.5 border-t border-slate-400/10 bg-[#090F1D]/80">
                    <MonoText tone="muted" className="text-[10px]">
                      {optical.dimensions.width} × {optical.dimensions.height} px
                    </MonoText>
                  </div>
                )}
              </div>

              {/* SAR Pane */}
              <div className="rounded-xl bg-[#0B1120] border border-[#3B82F6]/30 overflow-hidden flex flex-col">
                <div className="px-3.5 py-2 border-b border-slate-400/12 flex items-center justify-between gap-2">
                  <Badge variant="blue" icon={<Radio className="h-3 w-3" />}>
                    SAR
                  </Badge>
                  <MonoText tone="muted" className="text-[11px] truncate">
                    {sar.file?.name ?? 'Not uploaded'}
                  </MonoText>
                </div>
                <div
                  onPointerDown={handlePanDown}
                  onPointerMove={handlePanMove}
                  onPointerUp={handlePanUp}
                  onPointerCancel={handlePanUp}
                  className={`h-[260px] sm:h-[320px] overflow-hidden flex items-center justify-center p-2 select-none ${
                    sar.previewUrl ? (isPanning ? 'cursor-grabbing' : 'cursor-grab') : ''
                  }`}
                >
                  {sar.previewUrl ? (
                    <img
                      src={sar.previewUrl}
                      alt="SAR backscatter preview"
                      draggable={false}
                      className="max-h-full max-w-full object-contain transition-transform duration-75 ease-out"
                      style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
                    />
                  ) : (
                    <Text variant="muted">SAR image not uploaded</Text>
                  )}
                </div>
                {sar.dimensions && (
                  <div className="px-3.5 py-1.5 border-t border-slate-400/10 bg-[#090F1D]/80">
                    <MonoText tone="muted" className="text-[10px]">
                      {sar.dimensions.width} × {sar.dimensions.height} px
                    </MonoText>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Honest Geospatial Alignment Notice */}
          <div className="rounded-xl bg-[#0B1120] border border-amber-500/25 px-3.5 py-2.5 flex items-start gap-2.5">
            <AlertTriangle className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-amber-200">
                Geospatial Alignment Not Verified
              </p>
              <Text variant="muted" className="text-[11px] leading-relaxed">
                {bothDimsKnown && (
                  <span className="block font-mono text-slate-300 mb-0.5">
                    Pixel dimensions: Optical ({optical.dimensions!.width}×{optical.dimensions!.height}) vs SAR ({sar.dimensions!.width}×{sar.dimensions!.height})
                    {dimsMatch ? ' — Dimensions match (CRS not checked).' : ' — Dimensions differ.'}
                  </span>
                )}
                <code className="text-slate-300">MultimodalFusionInference.predict()</code> in{' '}
                <code className="text-slate-300">backend/ml/fusion/inference.py</code> does not execute spatial co-registration or CRS alignment checks, and browser uploads lack GeoTIFF CRS metadata.
              </Text>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
