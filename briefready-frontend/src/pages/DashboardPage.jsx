import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Archive, CheckCircle2, Download, FilePlus2, FolderOpen, Trash2, Upload } from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { useDebounce } from '../hooks/useDebounce';
import { exportService } from '../services/exportService';
import { ROUTES } from '../constants/routes';
import { PROJECT_TEMPLATES } from '../constants/templates';
import { getReadinessPercentage } from '../utils/formatters';
import { Button } from '../components/ui/Button';
import { StaggerGrid, StaggerItem } from '../components/ui/MotionPrimitives';
import { EmptyState } from '../components/common/EmptyState';
import { ErrorBanner } from '../components/common/ErrorBanner';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { SearchFilterBar } from '../components/forms/SearchFilterBar';
import { ProjectStatsRow } from '../components/features/dashboard/ProjectStatsRow';
import { ProjectCard } from '../components/features/dashboard/ProjectCard';

export function DashboardPage() {
  const {
    projects,
    isLoading,
    error,
    loadProjects,
    updateProject,
    deleteProject,
    bulkUpdate,
    bulkRemove,
    importBackup,
    duplicateProject,
  } = useProjects();
  const { showToast } = useToast();
  const importInputRef = useRef(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [templateFilter, setTemplateFilter] = useState('all');
  const [showArchived, setShowArchived] = useState(false);
  const [sortBy, setSortBy] = useState('updated');
  const [selectedIds, setSelectedIds] = useState([]);
  const [pendingDelete, setPendingDelete] = useState(null);
  const [pendingBulkDelete, setPendingBulkDelete] = useState(false);

  const debouncedSearch = useDebounce(search, 180);

  const visibleScopeProjects = useMemo(
    () => projects.filter((p) => (showArchived ? Boolean(p.archived) : !p.archived)),
    [projects, showArchived]
  );

  const filteredProjects = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    const list = visibleScopeProjects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (templateFilter !== 'all' && (p.templateId || 'general') !== templateFilter) return false;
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
  }, [visibleScopeProjects, debouncedSearch, statusFilter, templateFilter, sortBy]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const allVisibleSelected =
    filteredProjects.length > 0 && filteredProjects.every((p) => selectedIds.includes(p.id));

  const toggleSelectAllVisible = () => {
    if (allVisibleSelected) {
      const visibleIds = new Set(filteredProjects.map((p) => p.id));
      setSelectedIds((prev) => prev.filter((id) => !visibleIds.has(id)));
    } else {
      const merged = new Set([...selectedIds, ...filteredProjects.map((p) => p.id)]);
      setSelectedIds([...merged]);
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || e.metaKey || e.ctrlKey || e.altKey) {
        return;
      }
      if (e.key === '/') {
        const searchEl = document.querySelector('input[placeholder*="Search by project"]');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleDuplicate = async (id) => {
    const copy = await duplicateProject(id);
    if (copy) showToast({ message: `Duplicated "${copy.title}"`, type: 'success' });
  };

  const handleArchiveToggle = async (project) => {
    const nextArchived = !project.archived;
    await updateProject(project.id, { archived: nextArchived });
    showToast({
      message: nextArchived ? `Archived "${project.title}"` : `Restored "${project.title}"`,
      type: 'info',
    });
    setSelectedIds((prev) => prev.filter((id) => id !== project.id));
  };

  const handleConfirmDelete = async () => {
    if (!pendingDelete) return;
    await deleteProject(pendingDelete.id);
    showToast({ message: `Deleted "${pendingDelete.title}"`, type: 'info' });
    setSelectedIds((prev) => prev.filter((id) => id !== pendingDelete.id));
    setPendingDelete(null);
  };

  const handleConfirmBulkDelete = async () => {
    if (!selectedIds.length) return;
    await bulkRemove(selectedIds);
    showToast({ message: `Deleted ${selectedIds.length} briefs`, type: 'info' });
    setSelectedIds([]);
    setPendingBulkDelete(false);
  };

  const handleBulkStatus = async (status) => {
    await bulkUpdate(selectedIds, { status });
    showToast({ message: `Marked ${selectedIds.length} briefs as Ready`, type: 'success' });
    setSelectedIds([]);
  };

  const handleBulkArchive = async () => {
    await bulkUpdate(selectedIds, { archived: !showArchived });
    showToast({
      message: `${showArchived ? 'Restored' : 'Archived'} ${selectedIds.length} briefs`,
      type: 'info',
    });
    setSelectedIds([]);
  };

  const handleImportFile = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const list = Array.isArray(parsed)
        ? parsed
        : Array.isArray(parsed?.projects)
        ? parsed.projects
        : parsed?.id && parsed?.title
        ? [parsed]
        : null;
      if (!list) {
        showToast({ message: 'Invalid BriefReady backup file.', type: 'error' });
        return;
      }
      const count = await importBackup(list);
      showToast({
        message: `Imported ${count} ${count === 1 ? 'brief' : 'briefs'} from backup`,
        type: 'success',
      });
    } catch {
      showToast({ message: 'Could not read JSON backup file.', type: 'error' });
    }
  };

  const archivedCount = projects.filter((p) => p.archived).length;

  return (
    <WorkspaceLayout>
      <div className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-10 space-y-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-ink-200 pb-6">
          <div className="space-y-1">
            <p className="font-mono text-xs text-brand-700">Workspace</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-ink-900">
              Saved Project Briefs
            </h1>
            <p className="text-sm text-ink-500">
              Manage reviews, filter by template, back up locally as JSON, and export confirmed briefs.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <input
              ref={importInputRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleImportFile}
            />
            <Button
              variant="secondary"
              size="sm"
              icon={Upload}
              onClick={() => importInputRef.current?.click()}
            >
              Import
            </Button>
            {projects.length > 0 && (
              <Button
                variant="secondary"
                size="sm"
                icon={Download}
                onClick={() => {
                  exportService.downloadAllBackup(projects);
                  showToast({ message: 'Workspace backup exported (.json)', type: 'success' });
                }}
              >
                Backup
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

        <ProjectStatsRow projects={projects.filter((p) => !p.archived)} />

        {projects.length > 0 && (
          <div className="space-y-3">
            <SearchFilterBar
              searchValue={search}
              onSearchChange={setSearch}
              placeholder="Search by project title, client, or request wording..."
              activeFilter={statusFilter}
              onFilterChange={setStatusFilter}
              filters={[
                { value: 'all', label: 'All', count: visibleScopeProjects.length },
                {
                  value: 'awaiting_client',
                  label: 'Awaiting Client',
                  count: visibleScopeProjects.filter((p) => p.status === 'awaiting_client').length,
                },
                {
                  value: 'ready',
                  label: 'Ready',
                  count: visibleScopeProjects.filter((p) => p.status === 'ready').length,
                },
                {
                  value: 'draft',
                  label: 'Draft',
                  count: visibleScopeProjects.filter((p) => p.status === 'draft').length,
                },
              ]}
              rightSlot={
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={templateFilter}
                    onChange={(e) => setTemplateFilter(e.target.value)}
                    aria-label="Filter by template"
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-ink-200 rounded-lg text-ink-700"
                  >
                    <option value="all">All types</option>
                    {PROJECT_TEMPLATES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                    aria-label="Sort briefs"
                    className="px-2.5 py-1.5 text-xs font-medium bg-white border border-ink-200 rounded-lg text-ink-700"
                  >
                    <option value="updated">Recently updated</option>
                    <option value="readiness">Highest clarity</option>
                    <option value="title">Title (A–Z)</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      setShowArchived((prev) => !prev);
                      setSelectedIds([]);
                    }}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium transition-colors ${
                      showArchived
                        ? 'bg-brand-50 border-brand-700 text-brand-900'
                        : 'bg-white border-ink-200 text-ink-700 hover:border-ink-300'
                    }`}
                  >
                    <Archive className="w-3.5 h-3.5" aria-hidden="true" />
                    Archived ({archivedCount})
                  </button>
                </div>
              }
            />

            {selectedIds.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-xl bg-ink-950 text-white text-xs">
                <div className="flex items-center gap-3">
                  <span className="font-semibold tabular-nums">
                    {selectedIds.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={toggleSelectAllVisible}
                    className="text-ink-300 hover:text-white underline underline-offset-2"
                  >
                    {allVisibleSelected ? 'Deselect visible' : `Select all ${filteredProjects.length}`}
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={Download}
                    onClick={() => {
                      const chosen = projects.filter((p) => selectedIds.includes(p.id));
                      exportService.downloadAllBackup(chosen, 'selected');
                      showToast({ message: `Exported ${chosen.length} selected briefs (.json)`, type: 'success' });
                    }}
                  >
                    Export JSON
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={CheckCircle2}
                    onClick={() => handleBulkStatus('ready')}
                  >
                    Mark Ready
                  </Button>
                  <Button
                    variant="secondary"
                    size="xs"
                    icon={Archive}
                    onClick={handleBulkArchive}
                  >
                    {showArchived ? 'Restore' : 'Archive'}
                  </Button>
                  <Button
                    variant="danger"
                    size="xs"
                    icon={Trash2}
                    onClick={() => setPendingBulkDelete(true)}
                  >
                    Delete
                  </Button>
                  <button
                    type="button"
                    onClick={() => setSelectedIds([])}
                    className="text-ink-300 hover:text-white px-2"
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-56 bg-white border border-ink-200 rounded-xl p-5 animate-pulse space-y-3"
              >
                <div className="h-3 w-28 bg-ink-100 rounded" />
                <div className="h-5 w-3/4 bg-ink-100 rounded" />
                <div className="h-10 w-full bg-ink-100 rounded" />
                <div className="h-3 w-1/2 bg-ink-100 rounded" />
              </div>
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <EmptyState
            icon={FolderOpen}
            title={
              projects.length === 0
                ? 'No saved briefs yet'
                : showArchived
                ? 'No archived briefs'
                : 'No matching briefs found'
            }
            description={
              projects.length === 0
                ? 'Paste your first client request, upload documents, or import a JSON backup to get started.'
                : 'Try adjusting your search keywords, template filter, or switching archived view.'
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
                    setTemplateFilter('all');
                    setShowArchived(false);
                  }}
                >
                  Clear filters
                </Button>
              )
            }
          />
        ) : (
          <StaggerGrid className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {filteredProjects.map((project) => (
              <StaggerItem key={project.id}>
                <ProjectCard
                  project={project}
                  selected={selectedIds.includes(project.id)}
                  onToggleSelect={toggleSelect}
                  onArchiveToggle={handleArchiveToggle}
                  onDuplicate={handleDuplicate}
                  onDelete={setPendingDelete}
                />
              </StaggerItem>
            ))}
          </StaggerGrid>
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
        isOpen={pendingBulkDelete}
        onClose={() => setPendingBulkDelete(false)}
        onConfirm={handleConfirmBulkDelete}
        title={`Delete ${selectedIds.length} briefs?`}
        description="Selected briefs will be permanently removed from your browser storage."
        confirmLabel="Delete selected"
      />
    </WorkspaceLayout>
  );
}
