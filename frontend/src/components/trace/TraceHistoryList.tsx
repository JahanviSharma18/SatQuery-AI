import { useMemo, useState } from 'react';
import { ArrowRight, Clock, ScanSearch, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { SessionExecutionTrace } from '../../types/trace';
import { EmptyState } from '../states';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, MonoText } from '../ui';

export interface TraceHistoryListProps {
  traces: SessionExecutionTrace[];
  selectedId: string | null;
  onSelect: (executionId: string) => void;
}

type StatusFilter = 'all' | 'completed' | 'failed';

export function TraceHistoryList({
  traces,
  selectedId,
  onSelect,
}: TraceHistoryListProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return traces.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      const label = item.result?.label?.toLowerCase() ?? '';
      return (
        item.executionId.toLowerCase().includes(q) ||
        item.filename.toLowerCase().includes(q) ||
        label.includes(q)
      );
    });
  }, [search, statusFilter, traces]);

  return (
    <Card className="bg-[#111B2D] border-[#26364D] h-full flex flex-col">
      <CardHeader
        action={
          <Badge variant={traces.length > 0 ? 'cyan' : 'neutral'}>
            {traces.length} Recorded
          </Badge>
        }
      >
        <CardTitle className="flex items-center gap-2 text-sm">
          <Clock className="h-4 w-4 text-[#22D3EE]" />
          <span>Recent Session Executions</span>
        </CardTitle>
        <CardDescription>
          Actual classification runs captured in this browser session. Historical DB traces are unavailable.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-3 flex-1">
        {traces.length === 0 ? (
          <EmptyState
            icon={<ScanSearch className="h-5 w-5" />}
            title="No execution traces recorded yet"
            description="Persistent execution history is not implemented on the backend. Run a real classification on Image Analysis to observe its live execution trace here."
            action={
              <Link to="/analysis">
                <Button
                  variant="primary"
                  size="sm"
                  rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
                >
                  Open Image Analysis
                </Button>
              </Link>
            }
          />
        ) : (
          <>
            {/* Search & Status Filters (rendered only when real traces exist) */}
            <div className="space-y-2.5">
              <Input
                type="search"
                placeholder="Search ID, filename, or label..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                leftIcon={<Search className="h-3.5 w-3.5" />}
              />

              <div className="flex items-center gap-1.5">
                {(['all', 'completed', 'failed'] as const).map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setStatusFilter(f)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium capitalize transition-colors cursor-pointer ${
                      statusFilter === f
                        ? 'bg-[#22D3EE]/12 border-[#22D3EE]/40 text-[#22D3EE]'
                        : 'bg-[#17243A] border-[#26364D] text-slate-300 hover:border-slate-500/50'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {filtered.length === 0 ? (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No matching traces"
                description="Adjust your search query or status filter."
              />
            ) : (
              <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
                {filtered.map((item) => {
                  const isSelected = item.executionId === selectedId;
                  const timeStr = new Date(item.completedAt).toLocaleTimeString([], {
                    hour12: false,
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  });

                  return (
                    <button
                      key={item.executionId}
                      type="button"
                      onClick={() => onSelect(item.executionId)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer space-y-2 ${
                        isSelected
                          ? 'bg-[#17243A] border-[#22D3EE]/45 shadow-[0_0_16px_-6px_rgba(34,211,238,0.28)]'
                          : 'bg-[#090F1D]/90 border-[#26364D] hover:border-slate-500/50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <MonoText tone="cyan" className="text-[11px] truncate">
                          {item.executionId}
                        </MonoText>
                        <Badge
                          variant={item.status === 'completed' ? 'success' : 'error'}
                          dot
                        >
                          {item.status === 'completed' ? 'Completed' : 'Failed'}
                        </Badge>
                      </div>

                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold text-slate-100 truncate">
                          {item.filename}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {item.workflow} · mode={item.mode}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-slate-400 pt-1 border-t border-[#26364D]/70">
                        <span>{timeStr}</span>
                        <span>{item.totalDurationMs} ms</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
