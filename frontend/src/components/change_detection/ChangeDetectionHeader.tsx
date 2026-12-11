import { GitCompare, ShieldAlert } from 'lucide-react';
import { Badge, Card, Heading, MonoText, Text } from '../ui';

export function ChangeDetectionHeader() {
  return (
    <Card variant="accent" className="relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#22D3EE]/10 blur-3xl"
      />
      <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="warning" dot>
              Checkpoint Pending
            </Badge>
            <Badge variant="neutral">
              SiameseUNet · POST /api/v1/change
            </Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#090F1D] border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] shrink-0">
              <GitCompare className="h-5 w-5" />
            </div>
            <div>
              <Heading as="h2" size="xl">
                Change Detection
              </Heading>
              <p className="font-[var(--sq-font-display)] text-sm sm:text-base font-medium text-[#22D3EE]">
                Observe. Compare. Discover.
              </p>
            </div>
          </div>

          <Text variant="secondary">
            Compare satellite observations across time to identify changes in land cover,
            infrastructure, vegetation, and urban environments.
          </Text>
        </div>

        <div className="rounded-xl bg-[#090F1D]/90 border border-amber-500/30 px-4 py-3 max-w-md space-y-1 shrink-0">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-300">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>Change Detection Model — Checkpoint Pending</span>
          </div>
          <Text variant="muted" className="text-[11px] leading-relaxed">
            No trained <MonoText tone="muted">SiameseUNet</MonoText> checkpoint exists in{' '}
            <MonoText tone="muted">backend/models/</MonoText>, and{' '}
            <MonoText tone="muted">/api/v1/change</MonoText> accepts local file paths only without browser upload, CORS, or HTTP evidence serving.
          </Text>
        </div>
      </div>
    </Card>
  );
}
