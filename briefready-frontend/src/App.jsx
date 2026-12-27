import { BrowserRouter } from 'react-router-dom';
import { ProjectProvider } from './context/ProjectContext';
import { ToastProvider } from './context/ToastContext';
import { ToastContainer } from './components/common/ToastContainer';
import { AppRoutes } from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <ProjectProvider>
          <AppRoutes />
          <ToastContainer />
        </ProjectProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
