import type { LucideIcon } from 'lucide-react';
import {
  Activity,
  Cpu,
  Crosshair,
  GitCompare,
  History,
  Layers,
  LayoutDashboard,
  ScanSearch,
  Settings,
} from 'lucide-react';
import type { ServiceKey } from './services';

export type ModuleAvailability = 'ready' | 'scaffold' | 'planned';

export interface NavItem {
  id: string;
  label: string;
  path: string;
  icon: LucideIcon;
  section: 'WORKSPACE' | 'INTELLIGENCE' | 'SYSTEM';
  description: string;
  availability: ModuleAvailability;
  availabilityLabel: string;
  service?: ServiceKey;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    path: '/',
    icon: LayoutDashboard,
    section: 'WORKSPACE',
    description: 'Mission overview, active service health, and workspace entry points.',
    availability: 'ready',
    availabilityLabel: 'Shell Ready',
  },
  {
    id: 'image-analysis',
    label: 'Image Analysis',
    path: '/analysis',
    icon: ScanSearch,
    section: 'WORKSPACE',
    description: 'YOLO11 4-model scene classification (trained) and single-image VQA (scaffold).',
    availability: 'ready',
    availabilityLabel: 'YOLO11 Ready',
    service: 'classifier',
  },
  {
    id: 'object-grounding',
    label: 'Object Grounding',
    path: '/grounding',
    icon: Crosshair,
    section: 'WORKSPACE',
    description: 'Text-guided bounding-box localization via SatelliteGroundingModel.',
    availability: 'scaffold',
    availabilityLabel: 'Checkpoint Pending',
    service: 'orchestrator',
  },
  {
    id: 'change-detection',
    label: 'Change Detection',
    path: '/change-detection',
    icon: GitCompare,
    section: 'WORKSPACE',
    description: 'Bi-temporal T1/T2 comparison and area estimation via SiameseUNet.',
    availability: 'scaffold',
    availabilityLabel: 'Checkpoint Pending',
    service: 'orchestrator',
  },
  {
    id: 'optical-sar-fusion',
    label: 'Optical-SAR Fusion',
    path: '/fusion',
    icon: Layers,
    section: 'WORKSPACE',
    description: 'Dual-branch optical + radar feature fusion across Sentinel/Cartosat/RISAT.',
    availability: 'scaffold',
    availabilityLabel: 'Checkpoint Pending',
    service: 'orchestrator',
  },
  {
    id: 'analysis-history',
    label: 'Analysis History',
    path: '/history',
    icon: History,
    section: 'INTELLIGENCE',
    description: 'Session-level or persisted query records and past evidence artifacts.',
    availability: 'planned',
    availabilityLabel: 'Backend Planned',
  },
  {
    id: 'model-insights',
    label: 'Model Insights',
    path: '/models',
    icon: Cpu,
    section: 'INTELLIGENCE',
    description: 'Documented YOLO11 v1–v4 metrics, class taxonomies, and specialist specs.',
    availability: 'ready',
    availabilityLabel: 'Verified Docs',
    service: 'classifier',
  },
  {
    id: 'execution-trace',
    label: 'Execution Trace',
    path: '/trace',
    icon: Activity,
    section: 'INTELLIGENCE',
    description: 'Auditable TaskRouter decision log and model execution records.',
    availability: 'scaffold',
    availabilityLabel: 'Router Ready',
    service: 'orchestrator',
  },
  {
    id: 'settings',
    label: 'Settings',
    path: '/settings',
    icon: Settings,
    section: 'SYSTEM',
    description: 'Configure dual backend endpoints, diagnostics, and connection verification.',
    availability: 'ready',
    availabilityLabel: 'Configurable',
  },
];

export const NAV_SECTIONS: Array<'WORKSPACE' | 'INTELLIGENCE' | 'SYSTEM'> = [
  'WORKSPACE',
  'INTELLIGENCE',
  'SYSTEM',
];
