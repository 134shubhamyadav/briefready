import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { ROUTES } from '../../constants/routes';
import { EASE_EDITORIAL, SPRING_SNAPPY } from '../ui/MotionPrimitives';
import { Button } from '../ui/Button';

const NAV_ITEMS = [
  { to: ROUTES.HOME, label: 'Overview', end: true },
  { to: ROUTES.DASHBOARD, label: 'Briefs' },
  { to: ROUTES.NEW_REQUEST, label: 'New Review' },
  { to: ROUTES.MODEL_LAB, label: 'Model Lab' },
  { to: ROUTES.WORKFLOW, label: 'How It Works' },
];

export function BrandMark() {
  return (
    <Link
      to={ROUTES.HOME}
      className="group inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 text-ink-900 hover:text-brand-700 transition-colors"
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <defs>
          <linearGradient id="brLogoGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop stopColor="#01377D" />
            <stop offset="0.55" stopColor="#009DD1" />
            <stop offset="1" stopColor="#26B170" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="20" height="20" rx="6" fill="url(#brLogoGrad)" />
        <path
          d="M7.5 12.2L10.3 15L16.5 8.8"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
        BriefReady
      </span>
    </Link>
  );
}

export function AppHeader({ fullWidth = false }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!mobileOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen]);

  const isNavActive = (item) => {
    if (item.end) return pathname === item.to;
    if (item.to === ROUTES.DASHBOARD) {
      return pathname === ROUTES.DASHBOARD || pathname.startsWith('/projects/');
    }
    return pathname.startsWith(item.to);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#f6fcff]/80 backdrop-blur-xl border-b border-[#97e7f5]/50 shadow-[0_6px_24px_-12px_rgba(1,55,125,0.12)] no-print">
      <div className="w-full px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <BrandMark />

        {/* Zone 2: 4 clean single-line text navigation links with sliding indicator */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active = isNavActive(item);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active ? 'text-ink-900' : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                {item.label}
                {active && (
                  <motion.span
                    layoutId="header-nav-indicator"
                    transition={SPRING_SNAPPY}
                    className="absolute left-0 right-0 -bottom-[19px] h-[2.5px] rounded-full bg-brand-600"
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* Zone 3: Single Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <Link
            to={ROUTES.NEW_REQUEST}
            className="hidden sm:inline-flex items-center justify-center rounded-full px-5 py-1.5 text-sm font-semibold text-white dumroo-gold-pill hover:brightness-[1.05] active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
          >
            Review Request
          </Link>
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-ink-700 hover:bg-ink-100 transition-colors"
            aria-label="Toggle navigation menu"
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            key="mobile-drawer"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.24, ease: EASE_EDITORIAL }}
            className="md:hidden overflow-hidden border-t border-ink-200 bg-white"
          >
            <div className="px-4 py-4 space-y-3">
              <nav className="flex flex-col divide-y divide-ink-100" aria-label="Mobile navigation">
                {NAV_ITEMS.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMobileOpen(false)}
                    className={({ isActive }) =>
                      `py-2.5 text-sm font-medium transition-colors ${
                        isActive ? 'text-brand-700' : 'text-ink-700'
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                ))}
              </nav>
              <Link to={ROUTES.NEW_REQUEST} onClick={() => setMobileOpen(false)} className="block pt-1">
                <Button variant="primary" size="sm" className="w-full">
                  Review Request
                </Button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
