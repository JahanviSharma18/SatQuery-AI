import { Settings } from 'lucide-react';
import { Badge, Card, Heading, Text } from '../ui';

export function SettingsHeader() {
  return (
    <Card variant="accent" className="relative overflow-hidden border-[#26364D]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-[#3B82F6]/10 blur-3xl"
      />
      <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="cyan" dot>
              Browser-Local Persistence
            </Badge>
            <Badge variant="neutral">Read-Only System Specs</Badge>
          </div>

          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#090F1D] border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] shrink-0">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <Heading as="h2" size="xl">
                Settings
              </Heading>
              <p className="font-[var(--sq-font-display)] text-sm sm:text-base font-medium text-[#22D3EE]">
                Configure your workspace and inspect SatQuery AI system preferences.
              </p>
            </div>
          </div>

          <Text variant="secondary">
            Manage supported workspace defaults, configure dual-service API URLs, and inspect verified model and platform metadata.
          </Text>
        </div>
      </div>
    </Card>
  );
}
