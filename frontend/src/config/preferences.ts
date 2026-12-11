import type { ClassifierMode } from '../types/api';

export interface WorkspacePreferences {
  defaultClassifierMode: ClassifierMode;
  defaultTopK: number;
  sidebarCollapsedByDefault: boolean;
  showReticleByDefault: boolean;
}

export const DEFAULT_WORKSPACE_PREFERENCES: WorkspacePreferences = {
  defaultClassifierMode: 'auto',
  defaultTopK: 5,
  sidebarCollapsedByDefault: false,
  showReticleByDefault: true,
};

const PREFERENCES_STORAGE_KEY = 'satquery.workspace.preferences';
const VALID_MODES: ClassifierMode[] = ['auto', 'v1', 'v2', 'v3', 'v4'];

export function loadWorkspacePreferences(): WorkspacePreferences {
  try {
    const raw = window.localStorage.getItem(PREFERENCES_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<WorkspacePreferences>;

    const mode = VALID_MODES.includes(parsed.defaultClassifierMode as ClassifierMode)
      ? (parsed.defaultClassifierMode as ClassifierMode)
      : DEFAULT_WORKSPACE_PREFERENCES.defaultClassifierMode;

    const topK =
      typeof parsed.defaultTopK === 'number' &&
      Number.isInteger(parsed.defaultTopK) &&
      parsed.defaultTopK >= 1 &&
      parsed.defaultTopK <= 5
        ? parsed.defaultTopK
        : DEFAULT_WORKSPACE_PREFERENCES.defaultTopK;

    return {
      defaultClassifierMode: mode,
      defaultTopK: topK,
      sidebarCollapsedByDefault:
        typeof parsed.sidebarCollapsedByDefault === 'boolean'
          ? parsed.sidebarCollapsedByDefault
          : DEFAULT_WORKSPACE_PREFERENCES.sidebarCollapsedByDefault,
      showReticleByDefault:
        typeof parsed.showReticleByDefault === 'boolean'
          ? parsed.showReticleByDefault
          : DEFAULT_WORKSPACE_PREFERENCES.showReticleByDefault,
    };
  } catch {
    return DEFAULT_WORKSPACE_PREFERENCES;
  }
}

export function saveWorkspacePreferences(prefs: WorkspacePreferences): void {
  try {
    window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage access issues
  }
}

export function resetWorkspacePreferences(): WorkspacePreferences {
  try {
    window.localStorage.removeItem(PREFERENCES_STORAGE_KEY);
  } catch {
    // Ignore storage access issues
  }
  return DEFAULT_WORKSPACE_PREFERENCES;
}
