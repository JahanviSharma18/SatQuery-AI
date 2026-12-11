import { useOutletContext } from 'react-router-dom';
import type { AppShellContext } from '../components/layout';
import {
  AboutSatQuerySection,
  ModelConfigurationSection,
  ServiceConfigSection,
  SettingsHeader,
  WorkspacePreferencesSection,
} from '../components/settings';
import type { ClassifierHealthResponse } from '../types/api';

export function SettingsPage() {
  const { services, isRefreshing, refreshServices } =
    useOutletContext<AppShellContext>();

  const classifierPayload =
    services.classifier.state === 'online' &&
    services.classifier.payload &&
    'loaded_models' in services.classifier.payload
      ? (services.classifier.payload as ClassifierHealthResponse)
      : undefined;

  return (
    <div className="space-y-6 sq-animate-in">
      <SettingsHeader />

      {/* A. Workspace Preferences */}
      <WorkspacePreferencesSection />

      {/* B. Model Configuration (Read-Only) */}
      <ModelConfigurationSection
        classifierOnline={services.classifier.state === 'online'}
        classifierPayload={classifierPayload}
      />

      {/* C. Service Configuration & Live Health */}
      <ServiceConfigSection
        services={services}
        isRefreshing={isRefreshing}
        onRefreshServices={refreshServices}
      />

      {/* D. About SatQuery AI */}
      <AboutSatQuerySection />
    </div>
  );
}
