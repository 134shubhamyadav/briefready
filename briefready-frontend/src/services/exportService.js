import { API_ENDPOINTS, APP_CONFIG } from '../constants/config';
import {
  formatBriefAsMarkdown,
  formatBriefAsPlainText,
  slugifyFilename,
} from '../utils/formatters';
import { apiRequest } from './apiClient';

function triggerDownload(content, filename, mimeType) {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Brief export service.
 * - Client-side exports (Markdown, TXT, browser Print/Save-as-PDF) work immediately.
 * - Server-side PDF export connects to FastAPI + ReportLab when VITE_USE_MOCK_API=false.
 */
export const exportService = {
  downloadMarkdown(project) {
    const content = formatBriefAsMarkdown(project);
    triggerDownload(content, `${slugifyFilename(project.title)}-brief.md`, 'text/markdown;charset=utf-8');
  },

  downloadPlainText(project) {
    const content = formatBriefAsPlainText(project);
    triggerDownload(content, `${slugifyFilename(project.title)}-brief.txt`, 'text/plain;charset=utf-8');
  },

  printAsPdf() {
    window.print();
  },

  async downloadServerPdf(project) {
    if (APP_CONFIG.useMockApi) {
      // Honest separation: do not pretend ReportLab ran in frontend-only Demo Mode.
      return {
        usedBackend: false,
        message: 'Server-side ReportLab PDF generation requires the FastAPI backend. Opening print preview to Save as PDF instead.',
      };
    }

    const blob = await apiRequest(API_ENDPOINTS.exportPdf(project.id), {
      method: 'POST',
      body: project,
      timeoutMs: 30000,
    });
    triggerDownload(blob, `${slugifyFilename(project.title)}-brief.pdf`, 'application/pdf');
    return { usedBackend: true };
  },
};
