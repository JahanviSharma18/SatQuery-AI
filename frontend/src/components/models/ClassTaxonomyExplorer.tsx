import { useMemo, useState } from 'react';
import { Search, Tag } from 'lucide-react';
import type { ClassifierClassesResponse } from '../../types/api';
import { EmptyState, ErrorState, LoadingState } from '../states';
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, MonoText } from '../ui';

export interface ClassTaxonomyExplorerProps {
  classesData: ClassifierClassesResponse | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}

type TaxonomyFilter = 'all' | 'v1' | 'v2' | 'v3' | 'v4';

export function ClassTaxonomyExplorer({
  classesData,
  loading,
  error,
  onRetry,
}: ClassTaxonomyExplorerProps) {
  const [filterModel, setFilterModel] = useState<TaxonomyFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const activeList = useMemo(() => {
    if (!classesData) return [];
    const base =
      filterModel === 'all'
        ? classesData.unique_classes
        : classesData.by_model[filterModel] ?? [];
    const q = searchQuery.trim().toLowerCase();
    if (!q) return base;
    return base.filter((c) => c.toLowerCase().includes(q));
  }, [classesData, filterModel, searchQuery]);

  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={
          classesData ? (
            <Badge variant="success" dot>
              Live GET /classes · {classesData.total_unique_classes} Unique
            </Badge>
          ) : (
            <Badge variant="neutral">Live Taxonomy</Badge>
          )
        }
      >
        <CardTitle className="flex items-center gap-2">
          <Tag className="h-4.5 w-4.5 text-[#22D3EE]" />
          <span>Live Scene Class Taxonomy</span>
        </CardTitle>
        <CardDescription>
          Verified directly from the running YOLO11 <code className="text-[#22D3EE]">/classes</code> endpoint across loaded models.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {loading ? (
          <LoadingState
            variant="orbital"
            title="Fetching live class taxonomy..."
            description="Querying GET /classes on the YOLO11 Scene Classification Service."
          />
        ) : error ? (
          <ErrorState
            title="Live Class Taxonomy Unavailable"
            message="Could not fetch class lists from GET /classes."
            technicalDetail={error}
            onRetry={onRetry}
          />
        ) : !classesData ? (
          <EmptyState
            icon={<Tag className="h-5 w-5" />}
            title="No taxonomy loaded"
            description="Start the YOLO11 classifier service and refresh to inspect the live class labels."
          />
        ) : (
          <>
            {/* Filter Tabs & Search */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { key: 'all', label: `All Unique (${classesData.total_unique_classes})` },
                    { key: 'v1', label: `V1 (${classesData.by_model.v1?.length ?? 0})` },
                    { key: 'v2', label: `V2 (${classesData.by_model.v2?.length ?? 0})` },
                    { key: 'v3', label: `V3 (${classesData.by_model.v3?.length ?? 0})` },
                    { key: 'v4', label: `V4 (${classesData.by_model.v4?.length ?? 0})` },
                  ] as const
                ).map((tab) => {
                  const active = filterModel === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilterModel(tab.key)}
                      className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#22D3EE]/12 border-[#22D3EE]/40 text-[#22D3EE]'
                          : 'bg-[#17243A] border-[#26364D] text-slate-300 hover:border-slate-500/50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="w-full md:w-64">
                <Input
                  type="search"
                  placeholder="Filter class labels..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  leftIcon={<Search className="h-3.5 w-3.5" />}
                />
              </div>
            </div>

            {activeList.length === 0 ? (
              <EmptyState
                icon={<Search className="h-5 w-5" />}
                title="No matching scene classes"
                description={`No class labels matched "${searchQuery}" in ${filterModel === 'all' ? 'the unique taxonomy' : filterModel.toUpperCase()}.`}
              />
            ) : (
              <div className="rounded-xl bg-[#090F1D] border border-[#26364D] p-3.5 max-h-72 overflow-y-auto">
                <div className="flex flex-wrap gap-1.5">
                  {activeList.map((cls) => (
                    <span
                      key={cls}
                      className="inline-flex items-center rounded-md bg-[#17243A] border border-[#26364D] px-2.5 py-1 text-[11px] font-mono text-slate-200 hover:border-[#22D3EE]/40 hover:text-[#22D3EE] transition-colors"
                    >
                      {cls}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <MonoText tone="muted" className="block text-[11px]">
              Showing {activeList.length} class{activeList.length === 1 ? '' : 'es'}
              {filterModel === 'all' ? ' (deduplicated across V1–V4)' : ` from ${filterModel.toUpperCase()}`}
            </MonoText>
          </>
        )}
      </CardContent>
    </Card>
  );
}
