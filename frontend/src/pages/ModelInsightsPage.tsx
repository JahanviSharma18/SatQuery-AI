import { useCallback, useEffect, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { AppShellContext } from '../components/layout';
import {
  ClassTaxonomyExplorer,
  EnsembleFlowSection,
  ModelComparisonCharts,
  ModelInsightsHeader,
  ModelOverviewCards,
  WorkflowAvailabilityMatrix,
} from '../components/models';
import { fetchClassifierClasses } from '../services/apiClient';
import type { ClassifierClassesResponse, ClassifierHealthResponse } from '../types/api';

export function ModelInsightsPage() {
  const { services, refreshServices } = useOutletContext<AppShellContext>();

  const [classesData, setClassesData] = useState<ClassifierClassesResponse | null>(null);
  const [classesLoading, setClassesLoading] = useState(true);
  const [classesError, setClassesError] = useState<string | null>(null);

  const loadClasses = useCallback(async () => {
    setClassesLoading(true);
    setClassesError(null);
    try {
      const res = await fetchClassifierClasses();
      setClassesData(res.data);
    } catch (err) {
      setClassesData(null);
      setClassesError(
        err instanceof Error ? err.message : 'Unable to reach /classes endpoint.'
      );
    } finally {
      setClassesLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadClasses();
  }, [loadClasses]);

  const handleRefreshAll = useCallback(() => {
    void refreshServices();
    void loadClasses();
  }, [loadClasses, refreshServices]);

  const classifierPayload =
    services.classifier.state === 'online' &&
    services.classifier.payload &&
    'loaded_models' in services.classifier.payload
      ? (services.classifier.payload as ClassifierHealthResponse)
      : null;

  return (
    <div className="space-y-6 sq-animate-in">
      {/* 1. Header & Overview Metrics */}
      <ModelInsightsHeader
        liveUniqueClasses={classesData?.total_unique_classes ?? null}
        liveClassesLoading={classesLoading}
        classifierOnline={services.classifier.state === 'online'}
        onRefreshLive={handleRefreshAll}
      />

      {/* 2. Four YOLO11 Classifier Model Cards */}
      <ModelOverviewCards
        loadedModelKeys={classifierPayload?.loaded_models ?? []}
        classifierOnline={services.classifier.state === 'online'}
      />

      {/* 3. Performance & Training Dataset Comparison Charts */}
      <ModelComparisonCharts />

      {/* 4. Auto Ensemble Intelligence Flow */}
      <EnsembleFlowSection />

      {/* 5. Trained vs Checkpoint-Pending Workflow Availability */}
      <WorkflowAvailabilityMatrix />

      {/* 6. Live Class Taxonomy Explorer (GET /classes) */}
      <ClassTaxonomyExplorer
        classesData={classesData}
        loading={classesLoading}
        error={classesError}
        onRetry={() => void loadClasses()}
      />
    </div>
  );
}
