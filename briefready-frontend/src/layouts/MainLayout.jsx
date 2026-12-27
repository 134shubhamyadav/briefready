import { AppFooter } from '../components/layout/AppFooter';
import { AppHeader } from '../components/layout/AppHeader';

export function MainLayout({ children }) {
  return (
    <div className="min-h-screen flex flex-col bg-ink-50">
      <AppHeader />
      <main className="flex-1">{children}</main>
      <AppFooter />
    </div>
  );
}
