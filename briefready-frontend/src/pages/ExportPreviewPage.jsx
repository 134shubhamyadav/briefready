import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileCode2, FileText, Printer } from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { exportService } from '../services/exportService';
import { ROUTES } from '../constants/routes';
import { formatBriefAsMarkdown, formatBriefAsPlainText } from '../utils/formatters';
import { Button } from '../components/ui/Button';
import { CopyButton } from '../components/common/CopyButton';
import { EmptyState } from '../components/common/EmptyState';
import { PrintableBriefDocument } from '../components/features/export/PrintableBriefDocument';

export function ExportPreviewPage() {
  const { projectId } = useParams();
  const { getProjectById } = useProjects();
  const { showToast } = useToast();
  const project = getProjectById(projectId);

  if (!project) {
    return (
      <WorkspaceLayout>
        <div className="max-w-2xl w-full mx-auto px-4 py-16">
          <EmptyState
            icon={FileText}
            title="Project brief not found"
            description="Return to Saved Briefs to select a project to export."
            action={
              <Link to={ROUTES.DASHBOARD}>
                <Button variant="primary" icon={ArrowLeft}>
                  Back to Saved Briefs
                </Button>
              </Link>
            }
          />
        </div>
      </WorkspaceLayout>
    );
  }

  const handlePdfExport = async () => {
    try {
      const result = await exportService.downloadServerPdf(project);
      if (!result.usedBackend) {
        showToast({ message: result.message, type: 'info', duration: 4200 });
        setTimeout(() => exportService.printAsPdf(), 350);
      } else {
        showToast({ message: 'PDF generated via backend and downloaded', type: 'success' });
      }
    } catch (err) {
      showToast({ message: err.message || 'Could not export PDF', type: 'error' });
    }
  };

  return (
    <WorkspaceLayout>
      <div className="bg-white border-b border-ink-200 px-4 sm:px-6 py-3 no-print">
        <div className="max-w-4xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <Link
            to={ROUTES.PROJECT_REVIEW(project.id)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Review Workspace
          </Link>

          <div className="flex flex-wrap items-center gap-2">
            <CopyButton
              text={formatBriefAsPlainText(project)}
              label="Copy Text"
              size="sm"
              id="export-copy-txt"
              toastMessage="Plain text brief copied"
            />
            <CopyButton
              text={formatBriefAsMarkdown(project)}
              label="Copy Markdown"
              size="sm"
              id="export-copy-md"
              toastMessage="Markdown brief copied"
            />
            <Button
              variant="secondary"
              size="sm"
              icon={FileCode2}
              onClick={() => {
                exportService.downloadMarkdown(project);
                showToast({ message: 'Downloaded Markdown brief', type: 'success' });
              }}
            >
              .md
            </Button>
            <Button
              variant="secondary"
              size="sm"
              icon={FileText}
              onClick={() => {
                exportService.downloadPlainText(project);
                showToast({ message: 'Downloaded TXT brief', type: 'success' });
              }}
            >
              .txt
            </Button>
            <Button variant="primary" size="sm" icon={Printer} onClick={handlePdfExport}>
              Print / Save PDF
            </Button>
          </div>
        </div>
      </div>

      <div className="px-4 sm:px-6 py-8">
        <PrintableBriefDocument project={project} />
      </div>
    </WorkspaceLayout>
  );
}
