import { useEffect, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import type { AppShellContext } from '../components/layout';
import {
  BackendTraceabilityOverview,
  TraceDetailTimeline,
  TraceHeader,
  TraceHistoryList,
} from '../components/trace';

export function ExecutionTracePage() {
  const { sessionTraces, clearSessionTraces } =
    useOutletContext<AppShellContext>();

  const [selectedId, setSelectedId] = useState<string | null>(
    () => sessionTraces[0]?.executionId ?? null
  );

  useEffect(() => {
    if (sessionTraces.length === 0) {
      setSelectedId(null);
      return;
    }
    const stillExists = sessionTraces.some(
      (item) => item.executionId === selectedId
    );
    if (!stillExists) {
      setSelectedId(sessionTraces[0].executionId);
    }
  }, [selectedId, sessionTraces]);

  const selectedTrace = useMemo(
    () =>
      sessionTraces.find((item) => item.executionId === selectedId) ?? null,
    [selectedId, sessionTraces]
  );

  const completedCount = useMemo(
    () => sessionTraces.filter((item) => item.status === 'completed').length,
    [sessionTraces]
  );
  const failedCount = sessionTraces.length - completedCount;

  return (
    <div className="space-y-6 sq-animate-in">
      {/* 1. Header & Honest Session Trace Metrics */}
      <TraceHeader
        sessionCount={sessionTraces.length}
        completedCount={completedCount}
        failedCount={failedCount}
        onClearTraces={clearSessionTraces}
      />

      {/* 2. Session Execution List & Vertical Stage Timeline */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5">
          <TraceHistoryList
            traces={sessionTraces}
            selectedId={selectedId}
            onSelect={setSelectedId}
          />
        </div>

        <div className="xl:col-span-7">
          <TraceDetailTimeline trace={selectedTrace} />
        </div>
      </div>

      {/* 3. Backend Traceability Scope Reference */}
      <BackendTraceabilityOverview />
    </div>
  );
}
