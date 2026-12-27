import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FilePlus2, FolderOpen, RotateCcw } from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { ROUTES } from '../constants/routes';
import { APP_CONFIG } from '../constants/config';
import { getReadinessPercentage } from '../utils/formatters';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { SearchFilterBar } from '../components/forms/SearchFilterBar';
import { ProjectStatsRow } from '../components/features/dashboard/ProjectStatsRow';
import { ProjectCard } from '../components/features/dashboard/ProjectCard';

export function DashboardPage() {
  const { projects, isLoading, error, loadProjects, deleteProject, duplicateProject, resetDemoData } =
    useProjects();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [sortBy, setSortBy] = useState('updated');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const debouncedSearch = useDebounce(search, 180);

  const filteredProjects = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        (p.clientName || '').toLowerCase().includes(q) ||
        (p.sourceText || '').toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'readiness') {
        return (
          getReadinessPercentage(b.requirements, b.questions) -
          getReadinessPercentage(a.requirements, a.questions)
        );
      }
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
  }, [projects, debouncedSearch, statusFilter, sortBy]);

  const handleDuplicate = async (id) => {
    const copy = await duplicateProject(id);
    if (copy) showToast({ message: `Duplicated "${copy.title}"`, type: 'success' });
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteProject(pendingDelete.id);
    showToast({ message: `Deleted "${pendingDelete.title}"`, type: 'info' });
    setPendingDelete(null);
  };

  const handleResetDemo = async () => {
    await resetDemoData();
    showToast({ message: 'Sample demo briefs restored', type: 'success' });
  };

  return (
    <WorkspaceLayout>
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-ink-900">Saved Project Briefs</h1>
            <p className="mt-1 text-sm text-ink-500">
              Review past client requests, track open questions, and export confirmed briefs.
              {APP_CONFIG.useMockApi && ' Stored locally in your browser (SQLite-ready API).'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {APP_CONFIG.useMockApi && (
              <Button
                variant="ghost"
                size="sm"
                icon={RotateCcw}
                onClick={() => setConfirmResetOpen(true)}
              >
                Reset demo data
              </Button>
            )}
            <Link to={ROUTES.NEW_REQUEST}>
              <Button variant="primary" size="md" icon={FilePlus2}>
                New Review
              </Button>
            </Link>
          </div>
        </div>

        {error && <ErrorBanner message={error} onRetry={loadProjects} />}

        <ProjectStatsRow projects={projects} />

        <SearchFilterBar
          searchValue={search}
          onSearchChange={setSearch}
          placeholder="Search by project title, client, or request wording..."
          activeFilter={statusFilter}
          onFilterChange={setStatusFilter}
          filters={[
            { value: 'all', label: 'All', count: projects.length },
            {
              value: 'awaiting_client',
              label: 'Awaiting Client',
              count: projects.filter((p) => p.status === 'awaiting_client').length,
            },
            {
              value: 'ready',
              label: 'Ready',
              count: projects.filter((p) => p.status === 'ready').length,
            },
            {
              value: 'draft',
              label: 'Draft',
              count: projects.filter((p) => p.status === 'draft').length,
            },
          ]}
          rightSlot={
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort briefs"
              className="px-2.5 py-1.5 text-xs font-medium bg-white border border-ink-200 rounded-lg text-ink-700"
            >
              <option value="updated">Sort: Recently updated</option>
              <option value="readiness">Sort: Highest clarity</option>
              <option value="title">Sort: Title (A–Z)</option>
            </select>
          }
        />

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 bg-white border border-ink-200 rounded-xl p-5 animate-pulse space-y-3"
              >
                <div className="h-4 w-24 bg-ink-100 rounded" />
                <div className="h-5 w-3/4 bg-ink-100 rounded" />
                <div className="h-10 w-full bg-ink-100 rounded" />
                <div className="h-6 w-1/2 bg-ink-100 rounded" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title={projects.length === 0 ? 'No saved briefs yet' : 'No matching briefs found'}
            description={
              projects.length === 0
                ? 'Paste your first client request or upload a document to generate an editable project brief.'
                : 'Try adjusting your search keywords or switching the status filter.'
            }
            action={
              projects.length === 0 ? (
                <Link to={ROUTES.NEW_REQUEST}>
                  <Button variant="primary" icon={FilePlus2}>
                    Review a Request
                  </Button>
                </Link>
              ) : (
                <Button
                  variant="secondary"
                  onClick={() => {
                    setSearch('');
                    setStatusFilter('all');
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                onDuplicate={handleDuplicate}
                onDelete={setPendingDelete}
              />
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        isOpen={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        onConfirm={handleConfirmDelete}
        title="Delete project brief?"
        description={`"${pendingDelete?.title}" will be permanently removed from your saved briefs.`}
        confirmLabel="Delete brief"
      />

      <ConfirmModal
        isOpen={confirmResetOpen}
        onClose={() => setConfirmResetOpen(false)}
        onConfirm={handleResetDemo}
        title="Restore sample briefs?"
        description="This will replace your current locally stored briefs with the 3 default BriefReady sample requests."
        confirmLabel="Restore samples"
        variant="dark"
      />
    </WorkspaceLayout>
  );
}
