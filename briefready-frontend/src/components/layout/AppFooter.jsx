import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { ModeBadge } from '../common/ModeBadge';

export function AppFooter() {
  return (
    <footer className="border-t border-ink-200 bg-white no-print">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <p className="text-sm font-semibold text-ink-900">BriefReady</p>
          <p className="text-xs text-ink-500 max-w-md">
            Built to turn ambiguous client requests into honest, editable project briefs—without presenting assumptions as facts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-ink-600">
          <Link to={ROUTES.DASHBOARD} className="hover:text-ink-900">
            Saved Briefs
          </Link>
          <Link to={ROUTES.NEW_REQUEST} className="hover:text-ink-900">
            New Review
          </Link>
          <Link to={ROUTES.WORKFLOW} className="hover:text-ink-900">
            Architecture & Disclosures
          </Link>
          <ModeBadge compact />
        </div>
      </div>
    </footer>
  );
}
