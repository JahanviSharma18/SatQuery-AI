import { Crosshair, ShieldAlert } from 'lucide-react';
import { Badge, Card, Heading, MonoText, Text } from '../ui';

export function GroundingHeader() {
  return (
    <Card variant="accent" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#3B82F6]/10 blur-3xl"
      />
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning" dot>
              Checkpoint Pending
            </Badge>
            <Badge variant="neutral">
              SatelliteGroundingModel · POST /api/v1/grounding
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#090F1D] border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] shrink-0">
              <Crosshair className="h-5 w-5" />
            </div>
            <div>
              <Heading as="h2" size="xl">
                Object Grounding
              </Heading>
              <p className="font-[var(--sq-font-display)] text-sm sm:text-base font-medium text-[#22D3EE]">
                Locate. Identify. Understand.
              </p>
            </div>
          </div>

          <Text variant="secondary">
            Explore satellite imagery using natural-language object descriptions and spatial visual evidence.
          </Text>
        </div>

        <div className="rounded-xl bg-[#090F1D]/90 border border-amber-500/30 px-4 py-3 max-w-md space-y-1 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Grounding Model — Checkpoint Pending</span>
          </div>
          <Text variant="muted" className="text-[11px] leading-relaxed">
            No trained grounding weights exist in <MonoText tone="muted">backend/models/</MonoText>, and{' '}
            <MonoText tone="muted">/api/v1/grounding</MonoText> accepts local paths only without browser CORS or file uploads.
          </Text>
        </div>
      </div>
    </Card>
  );
}
