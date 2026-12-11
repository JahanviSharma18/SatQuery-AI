import { useState } from 'react';
import { ArrowRight, Compass, Grid, Maximize2, Minimize2, ScanSearch } from 'lucide-react';
import { Link } from 'react-router-dom';
import satelliteHeroImg from '../../assets/satellite-hero.jpg';
import { Badge, Button, Card, Text } from '../ui';

export function SatelliteSpotlight() {
  const [zoomed, setZoomed] = useState(false);
  const [showGridOverlay, setShowGridOverlay] = useState(true);

  return (
    <Card noPadding variant="accent" className="overflow-hidden">
      {/* Top Viewer Toolbar */}
      <div className="px-4 sm:px-5 py-3 bg-[#0B1120]/90 border-b border-slate-400/12 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <Compass className="h-4 w-4 text-[#22D3EE] shrink-0" />
          <span className="font-[var(--sq-font-display)] text-sm font-semibold text-slate-100 truncate">
            Coastal River Delta &amp; Port Corridor
          </span>
          <Badge variant="neutral" className="hidden sm:inline-flex">
            Illustrative Sample Visual
          </Badge>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowGridOverlay((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              showGridOverlay
                ? 'bg-[#22D3EE]/12 border-[#22D3EE]/35 text-[#22D3EE]'
                : 'bg-[#111B2D] border-slate-400/15 text-slate-400 hover:text-slate-200'
            }`}
            aria-pressed={showGridOverlay}
          >
            <Grid className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reticle</span>
          </button>

          <button
            type="button"
            onClick={() => setZoomed((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-400/15 bg-[#111B2D] px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:text-[#22D3EE] hover:border-[#22D3EE]/35 transition-colors cursor-pointer"
            aria-pressed={zoomed}
          >
            {zoomed ? (
              <Minimize2 className="h-3.5 w-3.5" />
            ) : (
              <Maximize2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">{zoomed ? 'Fit Frame' : 'Inspect 1.15x'}</span>
          </button>
        </div>
      </div>

      {/* Main Satellite Image Viewport (Flex layout prevents overlay clipping on narrow mobile) */}
      <div className="relative min-h-[360px] sm:min-h-[400px] lg:min-h-[430px] w-full overflow-hidden bg-[#070B14] flex flex-col justify-between group">
        <img
          src={satelliteHeroImg}
          alt="Illustrative nadir satellite Earth observation view of a coastal river delta, port infrastructure, and agricultural landscape"
          className={`absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out ${
            zoomed ? 'scale-[1.15]' : 'scale-100 group-hover:scale-[1.02]'
          }`}
        />

        {/* Subtle Dark Gradient Scrim for Legibility */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070B14] via-[#070B14]/35 to-[#070B14]/20"
        />

        {/* Optional Space Telemetry Reticle Overlay */}
        {showGridOverlay && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(34,211,238,0.08) 1px, transparent 1px)',
              backgroundSize: '64px 64px',
            }}
          >
            <div className="absolute top-4 left-4 h-5 w-5 border-t-2 border-l-2 border-[#22D3EE]/60" />
            <div className="absolute top-4 right-4 h-5 w-5 border-t-2 border-r-2 border-[#22D3EE]/60" />
            <div className="absolute bottom-4 left-4 h-5 w-5 border-b-2 border-l-2 border-[#22D3EE]/60" />
            <div className="absolute bottom-4 right-4 h-5 w-5 border-b-2 border-r-2 border-[#22D3EE]/60" />
          </div>
        )}

        {/* Top-left Mobile Indicator */}
        <div className="relative z-10 p-4 sm:hidden">
          <Badge variant="neutral">Illustrative Sample Visual</Badge>
        </div>

        {/* Bottom Intelligence Overview Overlay */}
        <div className="relative z-10 mt-auto p-4 sm:p-6 flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="rounded-xl bg-[#0B1120]/88 backdrop-blur-md border border-slate-400/18 p-4 max-w-xl space-y-2 shadow-[0_12px_32px_rgba(2,6,23,0.75)]">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="cyan" dot>
                Illustrative Visual · Not Analysed Output
              </Badge>
              <Badge variant="blue">224×224 YOLO11 + Multi-Sensor Ready</Badge>
            </div>
            <h3 className="font-[var(--sq-font-display)] text-base sm:text-lg font-semibold text-slate-50">
              Multimodal Scene Intelligence Workspace
            </h3>
            <Text variant="caption" className="text-slate-300">
              Upload your own aerial or satellite imagery in Image Analysis to run live
              YOLO11 ensemble classification across 81 unique land-cover and infrastructure classes.
            </Text>
          </div>

          <div className="shrink-0">
            <Link to="/analysis">
              <Button
                variant="primary"
                size="lg"
                leftIcon={<ScanSearch className="h-4 w-4" />}
                rightIcon={<ArrowRight className="h-4 w-4" />}
              >
                Open Image Analysis
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </Card>
  );
}
