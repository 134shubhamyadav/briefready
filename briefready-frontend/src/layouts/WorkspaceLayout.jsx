import { AppHeader } from '../components/layout/AppHeader';

export function WorkspaceLayout({ children, fullWidth = false }) {
  return (
    <div className="min-h-screen flex flex-col bg-ink-50">
      <AppHeader fullWidth={fullWidth} />
      <main className="flex-1 flex flex-col">{children}</main>
    </div>
  );
}
