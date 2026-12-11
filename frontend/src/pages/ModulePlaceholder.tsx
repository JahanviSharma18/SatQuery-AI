import { ArrowRight, Info } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NavItem } from '../config/navigation';
import { SERVICE_CONFIGS } from '../config/services';
import { EmptyState } from '../components/states';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Heading, MonoText, Text } from '../components/ui';

export interface ModulePlaceholderProps {
  route: NavItem;
}

function getAvailabilityBadgeVariant(availability: NavItem['availability']) {
  if (availability === 'ready') return 'cyan';
  if (availability === 'scaffold') return 'warning';
  return 'neutral';
}

export function ModulePlaceholder({ route }: ModulePlaceholderProps) {
  const Icon = route.icon;
  const serviceConfig = route.service ? SERVICE_CONFIGS[route.service] : null;

  return (
    <div className="space-y-6 sq-animate-in">
      <Card variant="accent">
        <CardHeader
          action={
            <Badge variant={getAvailabilityBadgeVariant(route.availability)} dot>
              {route.availabilityLabel}
            </Badge>
          }
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-[#090F1D] border border-[#22D3EE]/30 flex items-center justify-center text-[#22D3EE] shrink-0">
              <Icon className="h-5 w-5" />
            </div>
            <div>
              <Heading as="h2" size="lg">
                {route.label}
              </Heading>
              <MonoText tone="muted" className="block mt-0.5">
                Route: {route.path} · Section: {route.section}
              </MonoText>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <Text variant="secondary">{route.description}</Text>

          {serviceConfig && (
            <div className="rounded-xl bg-[#090F1D]/85 border border-slate-400/12 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Info className="h-3.5 w-3.5 text-[#22D3EE]" />
                  <span className="text-xs font-semibold text-slate-200">
                    Mapped Backend Service: {serviceConfig.name}
                  </span>
                </div>
                <Text variant="muted">{serviceConfig.notes}</Text>
              </div>
              <MonoText tone="cyan" className="shrink-0">
                {serviceConfig.sourceLocation}
              </MonoText>
            </div>
          )}
        </CardContent>
      </Card>

      <EmptyState
        icon={<Icon className="h-5 w-5" />}
        title={`${route.label} Module — Shell Ready`}
        description="The Dark Space Intelligence layout shell, design tokens, and route registration are established. This view will be implemented when requested in the page-by-page build."
        action={
          route.path !== '/settings' ? (
            <Link to="/settings">
              <Button
                variant="outline"
                size="sm"
                rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
              >
                Inspect Service Endpoints
              </Button>
            </Link>
          ) : (
            <CardTitle className="text-xs text-slate-400 font-normal">
              Ready for page implementation
            </CardTitle>
          )
        }
      />
    </div>
  );
}
