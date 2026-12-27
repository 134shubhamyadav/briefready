import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ROUTES } from '../constants/routes';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <MainLayout>
      <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-ink-100 text-ink-500 flex items-center justify-center">
          <FileQuestion className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-ink-900">Page not found</h1>
        <p className="text-sm text-ink-600">
          The page you&apos;re looking for doesn&apos;t exist or may have moved.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <Link to={ROUTES.HOME}>
            <Button variant="primary" icon={ArrowLeft}>
              Go Home
            </Button>
          </Link>
          <Link to={ROUTES.DASHBOARD}>
            <Button variant="secondary">View Briefs</Button>
          </Link>
        </div>
      </div>
    </MainLayout>
  );
}
