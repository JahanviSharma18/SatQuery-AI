import { createBrowserRouter, Navigate } from 'react-router-dom';
import { AppShell } from './components/layout';
import { NAV_ITEMS } from './config/navigation';
import { ChangeDetectionPage } from './pages/ChangeDetectionPage';
import { DashboardPage } from './pages/DashboardPage';
import { ExecutionTracePage } from './pages/ExecutionTracePage';
import { ImageAnalysisPage } from './pages/ImageAnalysisPage';
import { ModelInsightsPage } from './pages/ModelInsightsPage';
import { ModulePlaceholder } from './pages/ModulePlaceholder';
import { ObjectGroundingPage } from './pages/ObjectGroundingPage';
import { OpticalSarFusionPage } from './pages/OpticalSarFusionPage';
import { SettingsPage } from './pages/SettingsPage';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      {
        index: true,
        element: <DashboardPage />,
      },
      {
        path: 'analysis',
        element: <ImageAnalysisPage />,
      },
      {
        path: 'grounding',
        element: <ObjectGroundingPage />,
      },
      {
        path: 'change-detection',
        element: <ChangeDetectionPage />,
      },
      {
        path: 'fusion',
        element: <OpticalSarFusionPage />,
      },
      {
        path: 'models',
        element: <ModelInsightsPage />,
      },
      {
        path: 'trace',
        element: <ExecutionTracePage />,
      },
      {
        path: 'settings',
        element: <SettingsPage />,
      },
      ...NAV_ITEMS.filter(
        (item) =>
          item.path !== '/' &&
          item.path !== '/analysis' &&
          item.path !== '/grounding' &&
          item.path !== '/change-detection' &&
          item.path !== '/fusion' &&
          item.path !== '/models' &&
          item.path !== '/trace' &&
          item.path !== '/settings'
      ).map((item) => ({
        path: item.path.replace(/^\//, ''),
        element: <ModulePlaceholder route={item} />,
      })),
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
]);
