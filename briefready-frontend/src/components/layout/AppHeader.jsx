import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, Plus, X } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { Button } from '../ui/Button';
import { ModeBadge } from '../common/ModeBadge';

const NAV_ITEMS = [
  { to: ROUTES.DASHBOARD, label: 'Briefs' },
  { to: ROUTES.NEW_REQUEST, label: 'New Review' },
  { to: ROUTES.WORKFLOW, label: 'How It Works' },
];

export function BrandMark() {
  return (
    <Link to={ROUTES.HOME} className="flex items-center gap-2.5 group shrink-0">
      <div className="w-8 h-8 rounded-lg bg-ink-900 flex items-center justify-center shadow-sm group-hover:bg-ink-800 transition-colors">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
          <path
            d="M5 4.5C5 3.67 5.67 3 6.5 3H14.5L19 7.5V19.5C19 20.33 18.33 21 17.5 21H6.5C5.67 21 5 20.33 5 19.5V4.5Z"
            stroke="#ffffff"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 12.2L10.8 14.5L15.5 9.5"
            stroke="#34d399"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M8.5 17H15.5" stroke="#94a3b8" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      </div>
      <div className="leading-none">
        <span className="text-[15px] font-bold tracking-tight text-ink-900">BriefReady</span>
        <span className="hidden sm:block text-[10px] font-medium text-ink-500 mt-0.5 tracking-wide uppercase">
          Scope Review
        </span>
      </div>
    </Link>
  );
}

export function AppHeader({ fullWidth = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-ink-200 no-print">
      <div
        className={`${
          fullWidth ? 'max-w-[1600px]' : 'max-w-6xl'
        } mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-6 min-w-0">
          <BrandMark />
          <nav className="hidden md:flex items-center gap-1" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-ink-100 text-ink-900'
                      : 'text-ink-600 hover:text-ink-900 hover:bg-ink-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden lg:block">
            <ModeBadge compact />
          </div>
          <Link to={ROUTES.NEW_REQUEST} className="hidden sm:inline-flex">
            <Button variant="primary" size="sm" icon={Plus}>
              Review Request
            </Button>
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-ink-700 hover:bg-ink-100"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-ink-200 bg-white px-4 py-3 space-y-2 animate-fade-in">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-lg text-sm font-medium ${
                    isActive
                      ? 'bg-ink-100 text-ink-900'
                      : 'text-ink-700 hover:bg-ink-50'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="pt-2 border-t border-ink-100 flex items-center justify-between gap-2">
            <ModeBadge compact />
            <Link to={ROUTES.NEW_REQUEST} onClick={() => setMobileOpen(false)}>
              <Button variant="primary" size="sm" icon={Plus}>
                Review Request
              </Button>
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
