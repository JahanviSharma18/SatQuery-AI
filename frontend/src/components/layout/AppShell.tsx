import { useCallback, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { NAV_ITEMS } from '../../config/navigation';
import { loadWorkspacePreferences } from '../../config/preferences';
import { getServiceBaseUrl } from '../../config/services';
import {
  pingServiceHealth,
  type ServiceStatusSnapshot,
} from '../../services/apiClient';
import type { SessionExecutionTrace } from '../../types/trace';
import { ServiceStatusModal } from './ServiceStatusModal';
import { Sidebar } from './Sidebar';
import { TopHeader } from './TopHeader';

export interface AppShellContext {
  services: {
    classifier: ServiceStatusSnapshot;
    orchestrator: ServiceStatusSnapshot;
  };
  isRefreshing: boolean;
  refreshServices: () => Promise<void>;
  sessionTraces: SessionExecutionTrace[];
  addSessionTrace: (trace: SessionExecutionTrace) => void;
  clearSessionTraces: () => void;
}

function initialSnapshot(key: 'classifier' | 'orchestrator'): ServiceStatusSnapshot {
  return {
    key,
    baseUrl: getServiceBaseUrl(key),
    state: 'checking',
    latencyMs: null,
    detail: 'Checking /health...',
    checkedAt: null,
  };
}

export function AppShell() {
  const location = useLocation();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => loadWorkspacePreferences().sidebarCollapsedByDefault
  );
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [serviceModalOpen, setServiceModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const [services, setServices] = useState<{
    classifier: ServiceStatusSnapshot;
    orchestrator: ServiceStatusSnapshot;
  }>(() => ({
    classifier: initialSnapshot('classifier'),
    orchestrator: initialSnapshot('orchestrator'),
  }));
  const [sessionTraces, setSessionTraces] = useState<SessionExecutionTrace[]>([]);

  const addSessionTrace = useCallback((trace: SessionExecutionTrace) => {
    setSessionTraces((prev) => [trace, ...prev]);
  }, []);

  const clearSessionTraces = useCallback(() => {
    setSessionTraces([]);
  }, []);

  const refreshServices = useCallback(async () => {
    setIsRefreshing(true);
    const [classifier, orchestrator] = await Promise.all([
      pingServiceHealth('classifier'),
      pingServiceHealth('orchestrator'),
    ]);
    setServices({ classifier, orchestrator });
    setIsRefreshing(false);
  }, []);

  useEffect(() => {
    void refreshServices();
  }, [refreshServices]);

  const activeRoute = useMemo(() => {
    return (
      NAV_ITEMS.find((item) =>
        item.path === '/'
          ? location.pathname === '/'
          : location.pathname.startsWith(item.path)
      ) ?? NAV_ITEMS[0]
    );
  }, [location.pathname]);

  return (
    <div className="min-h-screen bg-[#070B14] text-slate-100 sq-space-grid flex">
      <Sidebar
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding-left] duration-200 ease-out ${
          sidebarCollapsed ? 'lg:pl-[76px]' : 'lg:pl-[260px]'
        }`}
      >
        <TopHeader
          activeRoute={activeRoute}
          services={services}
          isRefreshing={isRefreshing}
          onRefreshServices={() => void refreshServices()}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenServiceModal={() => setServiceModalOpen(true)}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <Outlet
            context={
              {
                services,
                isRefreshing,
                refreshServices,
                sessionTraces,
                addSessionTrace,
                clearSessionTraces,
              } satisfies AppShellContext
            }
          />
        </main>
      </div>

      <ServiceStatusModal
        open={serviceModalOpen}
        onClose={() => setServiceModalOpen(false)}
        services={services}
        isRefreshing={isRefreshing}
        onRefresh={() => void refreshServices()}
      />
    </div>
  );
}
