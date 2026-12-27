import { Route, Routes } from 'react-router-dom';
import { ROUTES } from '../constants/routes';
import { HomePage } from '../pages/HomePage';
import { DashboardPage } from '../pages/DashboardPage';
import { NewRequestPage } from '../pages/NewRequestPage';
import { ReviewWorkspacePage } from '../pages/ReviewWorkspacePage';
import { ExportPreviewPage } from '../pages/ExportPreviewPage';
import { HowItWorksPage } from '../pages/HowItWorksPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path={ROUTES.HOME} element={<HomePage />} />
      <Route path={ROUTES.DASHBOARD} element={<DashboardPage />} />
      <Route path={ROUTES.NEW_REQUEST} element={<NewRequestPage />} />
      <Route path={ROUTES.PROJECT_REVIEW()} element={<ReviewWorkspacePage />} />
      <Route path={ROUTES.PROJECT_EXPORT()} element={<ExportPreviewPage />} />
      <Route path={ROUTES.WORKFLOW} element={<HowItWorksPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
