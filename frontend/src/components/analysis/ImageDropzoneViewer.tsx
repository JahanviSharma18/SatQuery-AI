import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';
import {
  FolderOpen,
  Grid,
  ImagePlus,
  Maximize,
  Minimize,
  Move,
  RotateCcw,
  Trash2,
  UploadCloud,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { Badge, Button, Card, MonoText, Text } from '../ui';
import { loadWorkspacePreferences } from '../../config/preferences';

export interface ImageDimensions {
  width: number;
  height: number;
}

export interface ImageDropzoneViewerProps {
  file: File | null;
  previewUrl: string | null;
  uploadError: string | null;
  onSelectFile: (file: File) => void;
  onClearFile: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyBadges?: string[];
  headerTitle?: string;
  loadedBadgeLabel?: string;
  emptyBadgeLabel?: string;
  accentTone?: 'cyan' | 'blue';
  toolbarExtra?: ReactNode;
  imageOverlay?: ReactNode;
  onImageLoaded?: (dims: ImageDimensions) => void;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function ImageDropzoneViewer({
  file,
  previewUrl,
  uploadError,
  onSelectFile,
  onClearFile,
  emptyTitle = 'Drop satellite or aerial imagery here',
  emptyDescription,
  emptyBadges = ['PNG / JPG / WEBP', '224×224 Auto-Resized', '81 Scene Classes'],
  headerTitle = 'Satellite Image Viewport',
  loadedBadgeLabel = 'Image Loaded',
  emptyBadgeLabel = 'Awaiting Imagery',
  accentTone = 'cyan',
  toolbarExtra,
  imageOverlay,
  onImageLoaded,
}: ImageDropzoneViewerProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const viewerContainerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [showReticle, setShowReticle] = useState(
    () => loadWorkspacePreferences().showReticleByDefault
  );
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [dimensions, setDimensions] = useState<ImageDimensions | null>(null);
  const [previewBroken, setPreviewBroken] = useState(false);

  const dragOriginRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  const resetView = useCallback(() => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }, []);

  useEffect(() => {
    resetView();
    setDimensions(null);
    setPreviewBroken(false);
  }, [previewUrl, resetView]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === viewerContainerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = event.target.files?.[0];
    if (chosen) {
      onSelectFile(chosen);
    }
    event.target.value = '';
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    if (!isDragging) setIsDragging(true);
  };

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragging(false);
    const dropped = event.dataTransfer.files?.[0];
    if (dropped) {
      onSelectFile(dropped);
    }
  };

  const adjustZoom = useCallback((delta: number) => {
    setZoom((prev) => {
      const next = Math.min(4, Math.max(0.5, Number((prev + delta).toFixed(2))));
      return next;
    });
  }, []);

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || !previewUrl) return;

    const handleNativeWheel = (event: globalThis.WheelEvent) => {
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.15 : -0.15;
      adjustZoom(delta);
    };

    el.addEventListener('wheel', handleNativeWheel, { passive: false });
    return () => {
      el.removeEventListener('wheel', handleNativeWheel);
    };
  }, [adjustZoom, previewUrl]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!previewUrl || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsPanning(true);
    dragOriginRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isPanning || !dragOriginRef.current) return;
    const dx = event.clientX - dragOriginRef.current.x;
    const dy = event.clientY - dragOriginRef.current.y;
    setPan({
      x: dragOriginRef.current.panX + dx,
      y: dragOriginRef.current.panY + dy,
    });
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (isPanning) {
      setIsPanning(false);
      dragOriginRef.current = null;
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const toggleFullscreen = async () => {
    if (!viewerContainerRef.current) return;
    try {
      if (document.fullscreenElement === viewerContainerRef.current) {
        await document.exitFullscreen();
      } else {
        await viewerContainerRef.current.requestFullscreen();
      }
    } catch {
      // Ignore fullscreen denial in restricted contexts
    }
  };

  return (
    <div ref={viewerContainerRef} className={isFullscreen ? 'bg-[#070B14] p-4 h-screen flex flex-col' : ''}>
      <Card
        noPadding
        variant="accent"
        className={`overflow-hidden flex flex-col ${isFullscreen ? 'flex-1' : ''}`}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp,image/bmp,image/*"
          onChange={handleFileInput}
          className="hidden"
          aria-label="Upload satellite image"
        />

        {/* Viewer Top Control Bar */}
        <div className="px-4 py-3 bg-[#0B1120]/95 border-b border-slate-400/12 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <Badge variant={file ? accentTone : 'neutral'} dot>
              {file ? loadedBadgeLabel : emptyBadgeLabel}
            </Badge>
            <span className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100 truncate">
              {file ? `${headerTitle} · ${file.name}` : headerTitle}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 shrink-0">
            {file && (
              <>
                <div className="inline-flex items-center rounded-lg bg-[#111B2D] border border-slate-400/15 p-0.5">
                  <button
                    type="button"
                    onClick={() => adjustZoom(-0.25)}
                    disabled={zoom <= 0.5}
                    title="Zoom out"
                    aria-label="Zoom out"
                    className="p-1.5 rounded-md text-slate-300 hover:text-[#22D3EE] disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-mono text-[11px] text-slate-200 min-w-[46px] text-center">
                    {Math.round(zoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() => adjustZoom(0.25)}
                    disabled={zoom >= 4}
                    title="Zoom in"
                    aria-label="Zoom in"
                    className="p-1.5 rounded-md text-slate-300 hover:text-[#22D3EE] disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={resetView}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  title="Fit to screen and reset pan"
                >
                  <span className="hidden sm:inline">Fit</span>
                </Button>

                <button
                  type="button"
                  onClick={() => setShowReticle((prev) => !prev)}
                  title="Toggle telemetry reticle"
                  aria-pressed={showReticle}
                  className={`h-8 px-2.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    showReticle
                      ? 'bg-[#22D3EE]/12 border-[#22D3EE]/35 text-[#22D3EE]'
                      : 'bg-[#111B2D] border-slate-700/80 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Grid className="h-3.5 w-3.5" />
                </button>

                {toolbarExtra}

                <button
                  type="button"
                  onClick={() => void toggleFullscreen()}
                  title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  className="h-8 w-8 rounded-lg border border-slate-700/80 bg-[#111B2D] text-slate-300 hover:text-[#22D3EE] hover:border-[#22D3EE]/35 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  {isFullscreen ? (
                    <Minimize className="h-3.5 w-3.5" />
                  ) : (
                    <Maximize className="h-3.5 w-3.5" />
                  )}
                </button>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  leftIcon={<ImagePlus className="h-3.5 w-3.5" />}
                >
                  <span className="hidden md:inline">Replace</span>
                </Button>

                <button
                  type="button"
                  onClick={onClearFile}
                  title="Clear image"
                  aria-label="Clear uploaded image"
                  className="h-8 w-8 rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 inline-flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </>
            )}

            {!file && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<FolderOpen className="h-3.5 w-3.5" />}
              >
                Browse Image
              </Button>
            )}
          </div>
        </div>

        {/* Main Canvas / Dropzone Area */}
        <div
          ref={canvasRef}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className={`relative w-full overflow-hidden select-none bg-[#070B14] transition-colors ${
            isFullscreen ? 'flex-1' : 'h-[380px] sm:h-[480px] xl:h-[580px]'
          } ${
            previewUrl
              ? isPanning
                ? 'cursor-grabbing'
                : 'cursor-grab'
              : 'cursor-pointer'
          } ${isDragging ? 'ring-2 ring-inset ring-[#22D3EE] bg-[#22D3EE]/5' : ''}`}
          onClick={() => {
            if (!previewUrl) {
              fileInputRef.current?.click();
            }
          }}
        >
          {previewUrl && !previewBroken ? (
            <div className="absolute inset-0 flex items-center justify-center">
              <div
                className="relative inline-block transition-transform duration-75 ease-out will-change-transform"
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                }}
              >
                <img
                  src={previewUrl}
                  alt={file?.name ?? 'Uploaded satellite scene preview'}
                  draggable={false}
                  onLoad={(e) => {
                    const img = e.currentTarget;
                    const dims = {
                      width: img.naturalWidth,
                      height: img.naturalHeight,
                    };
                    setDimensions(dims);
                    onImageLoaded?.(dims);
                  }}
                  onError={() => setPreviewBroken(true)}
                  className={`object-contain block ${
                    isFullscreen
                      ? 'max-h-[calc(100vh-140px)] max-w-[calc(100vw-48px)]'
                      : 'max-h-[380px] sm:max-h-[480px] xl:max-h-[580px] max-w-full'
                  }`}
                />
                {imageOverlay}
              </div>
            </div>
          ) : previewUrl && previewBroken ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center space-y-3">
              <UploadCloud className="h-10 w-10 text-amber-400" />
              <div className="space-y-1 max-w-md">
                <p className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100">
                  Browser cannot preview this image format directly
                </p>
                <Text variant="caption">
                  Standard browsers cannot render raw multi-band GeoTIFF/TIFF files inline,
                  though PNG, JPEG, and WEBP render natively.
                </Text>
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center">
              <div className="h-16 w-16 rounded-2xl bg-[#111B2D] border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] mb-4 shadow-[0_0_24px_rgba(34,211,238,0.14)]">
                <UploadCloud className="h-7 w-7" />
              </div>
              <h3 className="font-[var(--sq-font-display)] text-base sm:text-lg font-semibold text-slate-100">
                {emptyTitle}
              </h3>
              {emptyDescription ? (
                <Text variant="secondary" className="mt-1.5 max-w-md">
                  {emptyDescription}
                </Text>
              ) : (
                <Text variant="secondary" className="mt-1.5 max-w-md">
                  Drag &amp; drop a PNG, JPEG, or WEBP image, or click to browse from your computer.
                  The YOLO11 classifier accepts standard browser image uploads via <MonoText tone="cyan">POST /predict</MonoText>.
                </Text>
              )}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                {emptyBadges.map((label, idx) => (
                  <Badge
                    key={label}
                    variant={idx === 0 ? 'cyan' : idx === 1 ? 'blue' : 'neutral'}
                  >
                    {label}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Optional Telemetry Reticle Overlay when Image Loaded */}
          {previewUrl && showReticle && !previewBroken && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(34,211,238,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.06) 1px, transparent 1px)',
                backgroundSize: '72px 72px',
              }}
            >
              <div className="absolute top-3 left-3 h-4 w-4 border-t-2 border-l-2 border-[#22D3EE]/55" />
              <div className="absolute top-3 right-3 h-4 w-4 border-t-2 border-r-2 border-[#22D3EE]/55" />
              <div className="absolute bottom-3 left-3 h-4 w-4 border-b-2 border-l-2 border-[#22D3EE]/55" />
              <div className="absolute bottom-3 right-3 h-4 w-4 border-b-2 border-r-2 border-[#22D3EE]/55" />
            </div>
          )}

          {/* Drag Over Overlay */}
          {isDragging && (
            <div className="pointer-events-none absolute inset-0 bg-[#070B14]/70 backdrop-blur-xs flex items-center justify-center z-20">
              <div className="rounded-2xl bg-[#111B2D] border border-[#22D3EE] px-6 py-4 text-center shadow-[0_0_28px_rgba(34,211,238,0.25)]">
                <p className="font-[var(--sq-font-display)] text-sm font-semibold text-[#22D3EE]">
                  Release to load imagery
                </p>
              </div>
            </div>
          )}

          {/* Pan hint pill */}
          {previewUrl && !previewBroken && (
            <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-[#070B14]/80 border border-slate-400/15 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-xs">
              <Move className="h-3 w-3 text-[#22D3EE]" />
              <span>Drag to pan · Scroll to zoom</span>
            </div>
          )}
        </div>

        {/* Bottom File Metadata Bar */}
        <div className="px-4 py-2.5 bg-[#0B1120]/95 border-t border-slate-400/12 flex flex-wrap items-center justify-between gap-2 text-xs">
          {uploadError ? (
            <div
              role="alert"
              className="w-full rounded-lg bg-rose-500/10 border border-rose-500/35 px-3 py-2 text-xs text-rose-200 flex items-center justify-between gap-2"
            >
              <span>{uploadError}</span>
              <span className="font-mono text-[10px] text-rose-300 shrink-0">
                Accepted: image/*
              </span>
            </div>
          ) : file ? (
            <>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <MonoText tone="muted">
                  Size: <span className="text-slate-200">{formatFileSize(file.size)}</span>
                </MonoText>
                <MonoText tone="muted">
                  MIME: <span className="text-slate-200">{file.type || 'unknown'}</span>
                </MonoText>
                {dimensions && (
                  <MonoText tone="muted">
                    Dimensions:{' '}
                    <span className="text-[#22D3EE]">
                      {dimensions.width} × {dimensions.height} px
                    </span>
                  </MonoText>
                )}
              </div>
              <MonoText tone="muted" className="text-[11px]">
                Drop another image anytime to replace
              </MonoText>
            </>
          ) : (
            <MonoText tone="muted" className="text-[11px]">
              No image selected · Upload satellite imagery to enable Run Analysis
            </MonoText>
          )}
        </div>
      </Card>
    </div>
  );
}
