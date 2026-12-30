import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { MainLayout } from '../layouts/MainLayout';
import { ROUTES } from '../constants/routes';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <MainLayout>
      <div className="max-w-lg mx-auto px-4 py-28 text-center space-y-5">
        <p className="font-mono text-sm text-brand-700 tabular-nums">404</p>
        <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
          Page not found
        </h1>
        <p className="text-sm text-ink-600 leading-relaxed">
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
