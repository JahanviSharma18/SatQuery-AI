import { useOutletContext } from 'react-router-dom';
import {
  DashboardHero,
  ModelPerformanceSnapshot,
  RecentActivityPanel,
  SatelliteSpotlight,
  ServiceHealthPanel,
  WorkflowGrid,
} from '../components/dashboard';
import type { AppShellContext } from '../components/layout';

export function DashboardPage() {
  const { services, isRefreshing, refreshServices } =
    useOutletContext<AppShellContext>();

  return (
    <div className="space-y-6 sq-animate-in">
      {/* 1. Welcome Header & Documented Intelligence Overview */}
      <DashboardHero />

      {/* 2. Satellite Imagery Visual Centrepiece */}
      <SatelliteSpotlight />

      {/* 3. Quick Access Workflows */}
      <WorkflowGrid />

      {/* 4. Model Benchmarks, Live Dual-Service Health & Recent Activity */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-12 gap-5 items-stretch">
        <div className="xl:col-span-4">
          <ModelPerformanceSnapshot />
        </div>
        <div className="xl:col-span-4">
          <ServiceHealthPanel
            services={services}
            isRefreshing={isRefreshing}
            onRefresh={() => void refreshServices()}
          />
        </div>
        <div className="md:col-span-2 xl:col-span-4">
          <RecentActivityPanel />
        </div>
      </div>
    </div>
  );
}
