import { Menu, RefreshCw, Server, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { NavItem } from '../../config/navigation';
import {
  formatConnectionLabel,
  getConnectionBadgeVariant,
  type ServiceStatusSnapshot,
} from '../../services/apiClient';
import { Badge, Button } from '../ui';

export interface TopHeaderProps {
  activeRoute: NavItem;
  services: {
    classifier: ServiceStatusSnapshot;
    orchestrator: ServiceStatusSnapshot;
  };
  isRefreshing: boolean;
  onRefreshServices: () => void;
  onOpenMobileMenu: () => void;
  onOpenServiceModal: () => void;
}

export function TopHeader({
  activeRoute,
  services,
  isRefreshing,
  onRefreshServices,
  onOpenMobileMenu,
  onOpenServiceModal,
}: TopHeaderProps) {
  return (
    <header className="sticky top-0 z-30 h-16 bg-[#070B14]/88 backdrop-blur-md border-b border-slate-400/12 px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Mobile Trigger & Active Route Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden inline-flex items-center justify-center h-9 w-9 rounded-lg bg-[#111B2D] border border-slate-400/15 text-slate-300 hover:text-[#22D3EE] transition-colors cursor-pointer shrink-0"
        >
          <Menu className="h-4.5 w-4.5" />
        </button>

        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#22D3EE]">
              {activeRoute.section}
            </span>
            <span className="text-slate-600 text-xs">/</span>
            <span className="text-[11px] font-mono text-slate-400 truncate hidden sm:inline">
              {activeRoute.path}
            </span>
          </div>
          <h1 className="font-[var(--sq-font-display)] text-base sm:text-lg font-bold text-slate-50 truncate leading-tight">
            {activeRoute.label}
          </h1>
        </div>
      </div>

      {/* Right: Dual-Service Status Indicators & Controls */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenServiceModal}
          className="hidden md:inline-flex items-center gap-2 rounded-lg bg-[#111B2D]/90 border border-slate-400/14 hover:border-[#22D3EE]/35 px-2.5 py-1.5 transition-colors cursor-pointer"
          title="Inspect dual-backend service status and endpoints"
        >
          <Badge variant={getConnectionBadgeVariant(services.classifier.state)} dot>
            YOLO11: {formatConnectionLabel(services.classifier.state)}
          </Badge>
          <Badge variant={getConnectionBadgeVariant(services.orchestrator.state)} dot>
            Orchestrator: {formatConnectionLabel(services.orchestrator.state)}
          </Badge>
        </button>

        <Button
          variant="outline"
          size="sm"
          onClick={onOpenServiceModal}
          className="md:hidden"
          leftIcon={<Server className="h-3.5 w-3.5 text-[#22D3EE]" />}
        >
          APIs
        </Button>

        <Button
          variant="ghost"
          size="sm"
          onClick={onRefreshServices}
          loading={isRefreshing}
          aria-label="Refresh backend service status"
          title="Ping /health on both services"
          className="px-2.5"
        >
          {!isRefreshing && <RefreshCw className="h-3.5 w-3.5" />}
        </Button>

        <Link
          to="/settings"
          aria-label="Open Settings"
          title="System Settings"
          className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-[#111B2D] border border-slate-400/15 text-slate-300 hover:text-[#22D3EE] hover:border-[#22D3EE]/35 transition-colors"
        >
          <Settings className="h-3.5 w-3.5" />
        </Link>
      </div>
    </header>
  );
}
