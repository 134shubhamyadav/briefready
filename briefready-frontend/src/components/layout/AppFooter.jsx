import { Link } from 'react-router-dom';
import { ROUTES } from '../../constants/routes';
import { ModeBadge } from '../common/ModeBadge';

export function AppFooter() {
  return (
    <footer className="border-t border-[#97e7f5]/60 bg-[#97e7f5]/25 shadow-[0_-10px_24px_rgba(1,55,125,0.06)] no-print">
      <div className="w-full px-4 sm:px-6 lg:px-10 py-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-1.5">
          <p className="font-display text-base font-bold text-ink-900 tracking-tight">BriefReady</p>
          <p className="text-xs text-ink-500 max-w-md leading-relaxed">
            Clarify first. Execute better. Built by Team Titans to turn ambiguous client requests into honest, editable project briefs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-ink-600">
          <Link to={ROUTES.DASHBOARD} className="hover:text-brand-700 transition-colors">
            Saved Briefs
          </Link>
          <Link to={ROUTES.NEW_REQUEST} className="hover:text-brand-700 transition-colors">
            New Review
          </Link>
          <Link to={ROUTES.WORKFLOW} className="hover:text-brand-700 transition-colors">
            How It Works
          </Link>
          <span className="text-ink-400" aria-hidden="true">·</span>
          <ModeBadge compact />
        </div>
      </div>
    </footer>
  );
}
