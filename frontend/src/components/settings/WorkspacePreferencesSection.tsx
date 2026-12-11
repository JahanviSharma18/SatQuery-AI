import { useMemo, useState } from 'react';
import { Info, RotateCcw, Save, Sliders } from 'lucide-react';
import {
  DEFAULT_WORKSPACE_PREFERENCES,
  loadWorkspacePreferences,
  resetWorkspacePreferences,
  saveWorkspacePreferences,
  type WorkspacePreferences,
} from '../../config/preferences';
import type { ClassifierMode } from '../../types/api';
import { SuccessState } from '../states';
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Select, Text } from '../ui';

export function WorkspacePreferencesSection() {
  const [savedPrefs, setSavedPrefs] = useState<WorkspacePreferences>(() =>
    loadWorkspacePreferences()
  );
  const [draft, setDraft] = useState<WorkspacePreferences>(() =>
    loadWorkspacePreferences()
  );
  const [topKInput, setTopKInput] = useState<string>(() =>
    String(loadWorkspacePreferences().defaultTopK)
  );
  const [feedback, setFeedback] = useState<{
    type: 'saved' | 'reset';
    message: string;
  } | null>(null);

  const topKError = useMemo(() => {
    const trimmed = topKInput.trim();
    if (!trimmed) return 'Top-K is required (integer between 1 and 5).';
    const num = Number(trimmed);
    if (!Number.isInteger(num) || num < 1 || num > 5) {
      return 'Must be a whole number from 1 to 5 (classifier.py caps returned predictions via probs.top5).';
    }
    return null;
  }, [topKInput]);

  const parsedTopK = topKError ? draft.defaultTopK : Number(topKInput.trim());

  const isDirty = useMemo(() => {
    return (
      draft.defaultClassifierMode !== savedPrefs.defaultClassifierMode ||
      parsedTopK !== savedPrefs.defaultTopK ||
      draft.sidebarCollapsedByDefault !== savedPrefs.sidebarCollapsedByDefault ||
      draft.showReticleByDefault !== savedPrefs.showReticleByDefault ||
      String(savedPrefs.defaultTopK) !== topKInput.trim()
    );
  }, [draft, parsedTopK, savedPrefs, topKInput]);

  const isDefaultState = useMemo(() => {
    return (
      draft.defaultClassifierMode ===
        DEFAULT_WORKSPACE_PREFERENCES.defaultClassifierMode &&
      parsedTopK === DEFAULT_WORKSPACE_PREFERENCES.defaultTopK &&
      draft.sidebarCollapsedByDefault ===
        DEFAULT_WORKSPACE_PREFERENCES.sidebarCollapsedByDefault &&
      draft.showReticleByDefault ===
        DEFAULT_WORKSPACE_PREFERENCES.showReticleByDefault
    );
  }, [draft, parsedTopK]);

  const handleSave = () => {
    if (topKError || !isDirty) return;
    const next: WorkspacePreferences = {
      ...draft,
      defaultTopK: Number(topKInput.trim()),
    };
    saveWorkspacePreferences(next);
    setSavedPrefs(next);
    setDraft(next);
    setFeedback({
      type: 'saved',
      message:
        'Workspace preferences saved to browser localStorage. New defaults apply on next view initialization.',
    });
  };

  const handleReset = () => {
    const defaults = resetWorkspacePreferences();
    setSavedPrefs(defaults);
    setDraft(defaults);
    setTopKInput(String(defaults.defaultTopK));
    setFeedback({
      type: 'reset',
      message: 'Workspace preferences reset to factory defaults.',
    });
  };

  return (
    <Card className="bg-[#111B2D] border-[#26364D]">
      <CardHeader
        action={
          <Badge variant={isDirty ? 'warning' : 'cyan'} dot>
            {isDirty ? 'Unsaved Changes' : 'Editable · Local'}
          </Badge>
        }
      >
        <CardTitle className="flex items-center gap-2">
          <Sliders className="h-4.5 w-4.5 text-[#22D3EE]" />
          <span>Workspace Preferences</span>
        </CardTitle>
        <CardDescription>
          Defaults used by Image Analysis, Image Dropzone viewers, and the collapsible sidebar.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Select
            label="Default Classification Model"
            value={draft.defaultClassifierMode}
            onChange={(e) => {
              setDraft((prev) => ({
                ...prev,
                defaultClassifierMode: e.target.value as ClassifierMode,
              }));
              setFeedback(null);
            }}
            helperText="Pre-selected YOLO11 mode on the Image Analysis page."
          >
            <option value="auto">Auto Ensemble (v1–v4 best)</option>
            <option value="v1">V1 · CLRS + UC Merced</option>
            <option value="v2">V2 · NWPU-RESISC45</option>
            <option value="v3">V3 · EuroSAT</option>
            <option value="v4">V4 · PatternNet</option>
          </Select>

          <Input
            type="number"
            min={1}
            max={5}
            step={1}
            label="Default Top-K Predictions"
            value={topKInput}
            onChange={(e) => {
              setTopKInput(e.target.value);
              setFeedback(null);
            }}
            error={topKError ?? undefined}
            helperText="Valid range 1–5 (respects YOLO11 probs.top5 maximum output)."
          />
        </div>

        {/* Implemented Interface Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
          <label className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-3.5 flex items-start justify-between gap-3 cursor-pointer hover:border-[#22D3EE]/35 transition-colors">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-100">
                Collapse Sidebar on Startup
              </p>
              <Text variant="muted" className="text-[11px]">
                Start desktop navigation collapsed at 76 px width on initial load.
              </Text>
            </div>
            <input
              type="checkbox"
              checked={draft.sidebarCollapsedByDefault}
              onChange={(e) => {
                setDraft((prev) => ({
                  ...prev,
                  sidebarCollapsedByDefault: e.target.checked,
                }));
                setFeedback(null);
              }}
              className="mt-1 h-4 w-4 accent-[#22D3EE] cursor-pointer shrink-0"
            />
          </label>

          <label className="rounded-xl bg-[#17243A]/75 border border-[#26364D] p-3.5 flex items-start justify-between gap-3 cursor-pointer hover:border-[#22D3EE]/35 transition-colors">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-100">
                Show Telemetry Reticle by Default
              </p>
              <Text variant="muted" className="text-[11px]">
                Enable the subtle cyan grid overlay inside image viewers initially.
              </Text>
            </div>
            <input
              type="checkbox"
              checked={draft.showReticleByDefault}
              onChange={(e) => {
                setDraft((prev) => ({
                  ...prev,
                  showReticleByDefault: e.target.checked,
                }));
                setFeedback(null);
              }}
              className="mt-1 h-4 w-4 accent-[#22D3EE] cursor-pointer shrink-0"
            />
          </label>
        </div>

        {/* Browser-local persistence disclosure */}
        <div className="rounded-xl bg-[#090F1D] border border-[#26364D] px-3.5 py-2.5 flex items-start gap-2.5">
          <Info className="h-4 w-4 text-[#3B82F6] shrink-0 mt-0.5" />
          <Text variant="muted" className="text-[11px] leading-relaxed">
            Preferences are persisted only in this browser&apos;s <code className="text-slate-300">localStorage</code> and are not synced across devices or user accounts.
          </Text>
        </div>

        {feedback && (
          <SuccessState
            title={
              feedback.type === 'saved'
                ? 'Preferences Saved'
                : 'Defaults Restored'
            }
            description={feedback.message}
          />
        )}

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <Button
            variant="outline"
            size="md"
            disabled={isDefaultState && !isDirty}
            onClick={handleReset}
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset to Defaults
          </Button>
          <Button
            variant="primary"
            size="md"
            disabled={!isDirty || Boolean(topKError)}
            onClick={handleSave}
            leftIcon={<Save className="h-3.5 w-3.5" />}
          >
            Save Preferences
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
