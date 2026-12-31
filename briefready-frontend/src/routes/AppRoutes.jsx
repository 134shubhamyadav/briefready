import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ROUTES } from '../constants/routes';
import { PageTransition } from '../components/ui/MotionPrimitives';
import { HomePage } from '../pages/HomePage';
import { DashboardPage } from '../pages/DashboardPage';
import { NewRequestPage } from '../pages/NewRequestPage';
import { ReviewWorkspacePage } from '../pages/ReviewWorkspacePage';
import { ExportPreviewPage } from '../pages/ExportPreviewPage';
import { HowItWorksPage } from '../pages/HowItWorksPage';
import { ModelLabPage } from '../pages/ModelLabPage';
import { ShareClarificationPage } from '../pages/ShareClarificationPage';
import { NotFoundPage } from '../pages/NotFoundPage';

export function AppRoutes() {
  const location = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [location.pathname]);

  return (
    <AnimatePresence mode="wait" initial={false}>
      <Routes location={location} key={location.pathname}>
        <Route path={ROUTES.HOME} element={<PageTransition><HomePage /></PageTransition>} />
        <Route path={ROUTES.DASHBOARD} element={<PageTransition><DashboardPage /></PageTransition>} />
        <Route path={ROUTES.NEW_REQUEST} element={<PageTransition><NewRequestPage /></PageTransition>} />
        <Route path={ROUTES.PROJECT_REVIEW()} element={<PageTransition><ReviewWorkspacePage /></PageTransition>} />
        <Route path={ROUTES.PROJECT_EXPORT()} element={<PageTransition><ExportPreviewPage /></PageTransition>} />
        <Route path={ROUTES.WORKFLOW} element={<PageTransition><HowItWorksPage /></PageTransition>} />
        <Route path="/how-it-works" element={<Navigate to={ROUTES.WORKFLOW} replace />} />
        <Route path={ROUTES.MODEL_LAB} element={<PageTransition><ModelLabPage /></PageTransition>} />
        <Route path={ROUTES.SHARE} element={<PageTransition><ShareClarificationPage /></PageTransition>} />
        <Route path="*" element={<PageTransition><NotFoundPage /></PageTransition>} />
      </Routes>
    </AnimatePresence>
  );
}
