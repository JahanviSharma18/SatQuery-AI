import { useRef, useState, type PointerEvent } from 'react';
import {
  Columns2,
  GitCompare,
  MoveHorizontal,
  RotateCcw,
  ShieldAlert,
  SlidersHorizontal,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { EmptyState } from '../states';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, MonoText, Text } from '../ui';

type ComparisonMode = 'side_by_side' | 'swipe' | 'difference';

export interface ComparisonViewerProps {
  t1PreviewUrl: string | null;
  t2PreviewUrl: string | null;
  t1Name: string | null;
  t2Name: string | null;
}

export function ComparisonViewer({
  t1PreviewUrl,
  t2PreviewUrl,
  t1Name,
  t2Name,
}: ComparisonViewerProps) {
  const [mode, setMode] = useState<ComparisonMode>('side_by_side');
  const [syncZoom, setSyncZoom] = useState(1);
  const [swipePercent, setSwipePercent] = useState(50);
  const [isDraggingDivider, setIsDraggingDivider] = useState(false);

  const swipeBoxRef = useRef<HTMLDivElement>(null);
  const bothLoaded = t1PreviewUrl !== null && t2PreviewUrl !== null;

  const updateSwipeFromClientX = (clientX: number) => {
    if (!swipeBoxRef.current) return;
    const rect = swipeBoxRef.current.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((clientX - rect.left) / rect.width) * 100;
    setSwipePercent(Math.min(98, Math.max(2, Number(pct.toFixed(1)))));
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setIsDraggingDivider(true);
    updateSwipeFromClientX(event.clientX);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!isDraggingDivider) return;
    updateSwipeFromClientX(event.clientX);
  };

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>) => {
    if (isDraggingDivider) {
      setIsDraggingDivider(false);
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    }
  };

  const handleResetComparison = () => {
    setSyncZoom(1);
    setSwipePercent(50);
  };

  return (
    <Card noPadding variant="accent" className="overflow-hidden">
      <CardHeader className="px-4 sm:px-5 pt-4 pb-3 mb-0 border-b border-slate-400/12 bg-[#0B1120]/90">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <CardTitle className="flex items-center gap-2">
              <GitCompare className="h-4 w-4 text-[#22D3EE]" />
              <span>Image Comparison Workspace</span>
            </CardTitle>
            <CardDescription>
              Inspect T1 (Before) and T2 (After) visually across side-by-side and interactive swipe views.
            </CardDescription>
          </div>

          {/* Mode Tabs + Zoom/Reset Controls */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="tablist"
              aria-label="Comparison view mode"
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
                    ? 'bg-[#22D3EE]/15 text-[#22D3EE] border border-[#22D3EE]/35'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                <MoveHorizontal className="h-3.5 w-3.5" />
                <span>Swipe</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mode === 'difference'}
                onClick={() => setMode('difference')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  mode === 'difference'
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-500/35'
                    : 'text-slate-400 hover:text-slate-100 border border-transparent'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" />
                <span>Difference</span>
              </button>
            </div>

            {bothLoaded && mode !== 'difference' && (
              <div className="inline-flex items-center gap-1.5">
                <div className="inline-flex items-center rounded-lg bg-[#111B2D] border border-slate-400/15 p-0.5">
                  <button
                    type="button"
                    onClick={() =>
                      setSyncZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                    }
                    disabled={syncZoom <= 0.5}
                    aria-label="Zoom out comparison"
                    className="p-1.5 text-slate-300 hover:text-[#22D3EE] disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomOut className="h-3.5 w-3.5" />
                  </button>
                  <span className="px-2 font-mono text-[11px] text-slate-200 min-w-[44px] text-center">
                    {Math.round(syncZoom * 100)}%
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSyncZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))
                    }
                    disabled={syncZoom >= 3}
                    aria-label="Zoom in comparison"
                    className="p-1.5 text-slate-300 hover:text-[#22D3EE] disabled:opacity-40 cursor-pointer"
                  >
                    <ZoomIn className="h-3.5 w-3.5" />
                  </button>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleResetComparison}
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Reset
                </Button>
              </div>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-4 sm:p-5 bg-[#070B14]">
        {!bothLoaded ? (
          <EmptyState
            icon={<Columns2 className="h-5 w-5" />}
            title="Upload both T1 (Before) and T2 (After) images"
            description="Once both temporal observations are loaded above, you can inspect them side-by-side with synchronized zoom or compare them interactively using the swipe divider."
          />
        ) : mode === 'side_by_side' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#0B1120] border border-slate-400/15 overflow-hidden flex flex-col">
              <div className="px-3.5 py-2 border-b border-slate-400/12 flex items-center justify-between gap-2">
                <Badge variant="blue">T1 · Before</Badge>
                <MonoText tone="muted" className="text-[11px] truncate">
                  {t1Name}
                </MonoText>
              </div>
              <div className="h-[280px] sm:h-[340px] overflow-hidden flex items-center justify-center p-2">
                <img
                  src={t1PreviewUrl}
                  alt="T1 Before observation"
                  className="max-h-full max-w-full object-contain transition-transform duration-150 ease-out"
                  style={{ transform: `scale(${syncZoom})` }}
                />
              </div>
            </div>

            <div className="rounded-xl bg-[#0B1120] border border-slate-400/15 overflow-hidden flex flex-col">
              <div className="px-3.5 py-2 border-b border-slate-400/12 flex items-center justify-between gap-2">
                <Badge variant="cyan">T2 · After</Badge>
                <MonoText tone="muted" className="text-[11px] truncate">
                  {t2Name}
                </MonoText>
              </div>
              <div className="h-[280px] sm:h-[340px] overflow-hidden flex items-center justify-center p-2">
                <img
                  src={t2PreviewUrl}
                  alt="T2 After observation"
                  className="max-h-full max-w-full object-contain transition-transform duration-150 ease-out"
                  style={{ transform: `scale(${syncZoom})` }}
                />
              </div>
            </div>
          </div>
        ) : mode === 'swipe' ? (
          <div className="space-y-3">
            <div
              ref={swipeBoxRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className="relative h-[320px] sm:h-[420px] w-full rounded-xl bg-[#0B1120] border border-slate-400/15 overflow-hidden select-none touch-none cursor-ew-resize"
            >
              {/* Base Layer: T2 After */}
              <div className="absolute inset-0 flex items-center justify-center p-2">
                <img
                  src={t2PreviewUrl}
                  alt="T2 After observation"
                  draggable={false}
                  className="max-h-full max-w-full object-contain transition-transform duration-100 ease-out"
                  style={{ transform: `scale(${syncZoom})` }}
                />
              </div>

              {/* Clipped Top Layer: T1 Before */}
              <div
                className="absolute inset-0 flex items-center justify-center p-2"
                style={{
                  clipPath: `inset(0 ${100 - swipePercent}% 0 0)`,
                }}
              >
                <img
                  src={t1PreviewUrl}
                  alt="T1 Before observation"
                  draggable={false}
                  className="max-h-full max-w-full object-contain transition-transform duration-100 ease-out"
                  style={{ transform: `scale(${syncZoom})` }}
                />
              </div>

              {/* Corner Labels */}
              <div className="pointer-events-none absolute top-3 left-3 z-10">
                <Badge variant="blue">T1 · Before</Badge>
              </div>
              <div className="pointer-events-none absolute top-3 right-3 z-10">
                <Badge variant="cyan">T2 · After</Badge>
              </div>

              {/* Draggable Divider Line & Handle */}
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

            {/* Mobile/Keyboard Accessible Range Slider */}
            <div className="flex items-center gap-3 px-1">
              <MonoText tone="blue" className="text-[11px] shrink-0">
                T1 ({Math.round(swipePercent)}%)
              </MonoText>
              <input
                type="range"
                min={2}
                max={98}
                step={1}
                value={Math.round(swipePercent)}
                onChange={(e) => setSwipePercent(Number(e.target.value))}
                aria-label="Swipe divider position between T1 Before and T2 After"
                className="w-full accent-[#22D3EE] cursor-pointer"
              />
              <MonoText tone="cyan" className="text-[11px] shrink-0">
                T2 ({Math.round(100 - swipePercent)}%)
              </MonoText>
            </div>
          </div>
        ) : (
          <div className="rounded-xl bg-[#0B1120] border border-amber-500/30 p-6 sm:p-8 text-center flex flex-col items-center justify-center space-y-3">
            <div className="h-12 w-12 rounded-xl bg-amber-500/12 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div className="space-y-1.5 max-w-lg">
              <h4 className="font-[var(--sq-font-display)] text-sm font-semibold text-amber-200">
                Difference Preview Unavailable — Checkpoint Pending
              </h4>
              <Text variant="caption" className="text-slate-300 leading-relaxed">
                A synthetic browser RGB subtraction is intentionally <strong className="text-slate-100">not</strong> rendered here because raw pixel differences are uncalibrated and do not represent validated <code className="text-[#22D3EE]">SiameseUNet</code> geospatial change detection. Verified change masks (<code className="text-slate-200">change_mask.png</code> / <code className="text-slate-200">change_overlay.png</code>) require trained weights and backend HTTP evidence serving.
              </Text>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setMode('swipe')}
            >
              Return to Swipe Comparison
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
