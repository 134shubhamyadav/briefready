import { BrowserRouter } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { ProjectProvider } from './context/ProjectContext';
import { ToastProvider } from './context/ToastContext';
import { ToastContainer } from './components/common/ToastContainer';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ToastProvider>
          <ProjectProvider>
            <AppRoutes />
            <ToastContainer />
          </ProjectProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
