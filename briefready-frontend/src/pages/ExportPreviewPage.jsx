import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  FileCode2,
  FileJson,
  FileText,
  FileType2,
  Loader2,
  Printer,
  SlidersHorizontal,
} from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { useProjects } from '../context/ProjectContext';
import { useToast } from '../context/ToastContext';
import { DEFAULT_BRANDING, exportService } from '../services/exportService';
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
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [showBranding, setShowBranding] = useState(false);
  const [branding, setBranding] = useState(() => exportService.loadBranding());

  const project = getProjectById(projectId);

  const updateBranding = (patch) => {
    setBranding((prev) => {
      const next = { ...prev, ...patch };
      exportService.saveBranding(next);
      return next;
    });
  };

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

  const handleDirectPdfDownload = async () => {
    setIsExportingPdf(true);
    try {
      await exportService.downloadServerPdf(project, branding);
      showToast({ message: 'PDF brief generated and downloaded', type: 'success' });
    } catch (err) {
      showToast({ message: err.message || 'Could not generate PDF', type: 'error' });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDocxDownload = async () => {
    setIsExportingDocx(true);
    try {
      await exportService.downloadServerDocx(project, branding);
      showToast({ message: 'Word (.docx) brief downloaded', type: 'success' });
    } catch (err) {
      showToast({ message: err.message || 'Could not generate Word document', type: 'error' });
    } finally {
      setIsExportingDocx(false);
    }
  };

  return (
    <WorkspaceLayout>
      <div className="bg-white border-b border-ink-200 px-4 sm:px-6 py-3 no-print">
        <div className="max-w-5xl mx-auto space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <Link
              to={ROUTES.PROJECT_REVIEW(project.id)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-600 hover:text-ink-900"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Review Workspace
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                size="sm"
                icon={SlidersHorizontal}
                onClick={() => setShowBranding((prev) => !prev)}
              >
                {showBranding ? 'Hide Branding' : 'Branding & Sign-off'}
              </Button>
              <CopyButton
                text={formatBriefAsMarkdown(project)}
                label="Copy MD"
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
              <Button
                variant="secondary"
                size="sm"
                icon={FileJson}
                onClick={() => {
                  exportService.downloadJson(project);
                  showToast({ message: 'Downloaded JSON brief', type: 'success' });
                }}
              >
                .json
              </Button>
              <Button
                variant="secondary"
                size="sm"
                disabled={isExportingDocx}
                icon={isExportingDocx ? Loader2 : FileType2}
                onClick={handleDocxDownload}
              >
                {isExportingDocx ? 'DOCX...' : '.docx'}
              </Button>
              <Button
                variant="secondary"
                size="sm"
                icon={Printer}
                onClick={() => exportService.printAsPdf()}
              >
                Print
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={isExportingPdf}
                icon={isExportingPdf ? Loader2 : Download}
                onClick={handleDirectPdfDownload}
              >
                {isExportingPdf ? 'Generating...' : 'Download PDF'}
              </Button>
            </div>
          </div>

          {showBranding && (
            <div className="rounded-xl border border-ink-200 bg-ink-50/60 p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
              <div>
                <label htmlFor="brand-name" className="block font-semibold text-ink-700 mb-1">
                  Brand / Studio Name
                </label>
                <input
                  id="brand-name"
                  type="text"
                  value={branding.brandName}
                  onChange={(e) => updateBranding({ brandName: e.target.value })}
                  placeholder="BriefReady"
                  className="w-full px-2.5 py-1.5 bg-white border border-ink-200 rounded-md focus:border-brand-700"
                />
              </div>
              <div>
                <label htmlFor="brand-author" className="block font-semibold text-ink-700 mb-1">
                  Prepared By / Author
                </label>
                <input
                  id="brand-author"
                  type="text"
                  value={branding.authorName}
                  onChange={(e) => updateBranding({ authorName: e.target.value })}
                  placeholder="Your name or agency"
                  className="w-full px-2.5 py-1.5 bg-white border border-ink-200 rounded-md focus:border-brand-700"
                />
              </div>
              <div>
                <label htmlFor="brand-accent" className="block font-semibold text-ink-700 mb-1">
                  PDF &amp; DOCX Accent Color
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="brand-accent"
                    type="color"
                    value={branding.accentColor}
                    onChange={(e) => updateBranding({ accentColor: e.target.value })}
                    className="h-8 w-10 rounded border border-ink-200 bg-white cursor-pointer"
                  />
                  <span className="font-mono text-ink-600">{branding.accentColor}</span>
                </div>
              </div>
              <div>
                <label htmlFor="brand-reviewer" className="block font-semibold text-ink-700 mb-1">
                  Reviewer / Lead Name (Sign-off)
                </label>
                <input
                  id="brand-reviewer"
                  type="text"
                  value={branding.reviewerName}
                  onChange={(e) => updateBranding({ reviewerName: e.target.value })}
                  placeholder="Same as author if blank"
                  className="w-full px-2.5 py-1.5 bg-white border border-ink-200 rounded-md focus:border-brand-700"
                />
              </div>
              <div>
                <label htmlFor="brand-footer" className="block font-semibold text-ink-700 mb-1">
                  Custom Footer Note
                </label>
                <input
                  id="brand-footer"
                  type="text"
                  value={branding.footerNote}
                  onChange={(e) => updateBranding({ footerNote: e.target.value })}
                  placeholder="Confidential · Draft Brief"
                  className="w-full px-2.5 py-1.5 bg-white border border-ink-200 rounded-md focus:border-brand-700"
                />
              </div>
              <div>
                <label htmlFor="brand-signoff-date" className="block font-semibold text-ink-700 mb-1">
                  Sign-off Date (Optional)
                </label>
                <input
                  id="brand-signoff-date"
                  type="text"
                  value={branding.signOffDate || ''}
                  onChange={(e) => updateBranding({ signOffDate: e.target.value })}
                  placeholder="e.g., Jan 15, 2027"
                  className="w-full px-2.5 py-1.5 bg-white border border-ink-200 rounded-md focus:border-brand-700"
                />
              </div>
              <div className="sm:col-span-2 flex flex-wrap items-end justify-between gap-3 pb-1">
                <label className="inline-flex items-center gap-2 font-semibold text-ink-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={branding.includeSignOff !== false}
                    onChange={(e) => updateBranding({ includeSignOff: e.target.checked })}
                    className="rounded border-ink-300 text-brand-700 focus:ring-brand-700"
                  />
                  Include formal client sign-off block
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const reset = { ...DEFAULT_BRANDING };
                    exportService.saveBranding(reset);
                    setBranding(reset);
                    showToast({ message: 'Branding reset to defaults', type: 'info' });
                  }}
                  className="text-ink-500 hover:text-ink-900 underline underline-offset-2"
                >
                  Reset defaults
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="px-4 sm:px-6 py-8">
        <PrintableBriefDocument project={project} branding={branding} />
      </div>
    </WorkspaceLayout>
  );
}
