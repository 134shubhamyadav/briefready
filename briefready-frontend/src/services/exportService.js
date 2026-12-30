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
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const DEFAULT_BRANDING = {
  brandName: 'BriefReady',
  authorName: '',
  accentColor: '#0f5c4d',
  footerNote: '',
  includeSignOff: true,
  reviewerName: '',
  signOffDate: '',
};

/**
 * Brief export & branding service.
 * - Client-side exports (Markdown, TXT, JSON, Print/Save-as-PDF, Workspace Backup) work immediately.
 * - Server-side PDF & DOCX exports generate formatted, branded documents with optional sign-off block.
 */
export const exportService = {
  loadBranding() {
    try {
      const raw = localStorage.getItem(APP_CONFIG.brandingKey);
      if (!raw) return { ...DEFAULT_BRANDING };
      const parsed = JSON.parse(raw);
      return { ...DEFAULT_BRANDING, ...(parsed && typeof parsed === 'object' ? parsed : {}) };
    } catch {
      return { ...DEFAULT_BRANDING };
    }
  },

  saveBranding(branding) {
    try {
      localStorage.setItem(APP_CONFIG.brandingKey, JSON.stringify({ ...DEFAULT_BRANDING, ...branding }));
    } catch {
      // Ignore storage failure
    }
  },

  downloadMarkdown(project) {
    const content = formatBriefAsMarkdown(project);
    triggerDownload(content, `${slugifyFilename(project.title)}-brief.md`, 'text/markdown;charset=utf-8');
  },

  downloadPlainText(project) {
    const content = formatBriefAsPlainText(project);
    triggerDownload(content, `${slugifyFilename(project.title)}-brief.txt`, 'text/plain;charset=utf-8');
  },

  downloadJson(project) {
    const content = JSON.stringify(project, null, 2);
    triggerDownload(content, `${slugifyFilename(project.title)}-brief.json`, 'application/json;charset=utf-8');
  },

  downloadAllBackup(projects, suffix = '') {
    const payload = {
      app: 'BriefReady',
      version: 3,
      exportedAt: new Date().toISOString(),
      projects: Array.isArray(projects) ? projects : [],
    };
    const dateStamp = new Date().toISOString().slice(0, 10);
    const tail = suffix ? `-${suffix}` : '';
    triggerDownload(
      JSON.stringify(payload, null, 2),
      `briefready-backup${tail}-${dateStamp}.json`,
      'application/json;charset=utf-8'
    );
  },

  printAsPdf() {
    window.print();
  },

  async downloadServerPdf(project, branding = null) {
    const body = branding ? { project, branding } : project;
    const blob = await apiRequest(API_ENDPOINTS.exportPdfDirect, {
      method: 'POST',
      body,
      timeoutMs: 30000,
      responseType: 'blob',
    });
    triggerDownload(blob, `${slugifyFilename(project.title)}-brief.pdf`, 'application/pdf');
    return { usedBackend: true };
  },

  async downloadServerDocx(project, branding = null) {
    const body = branding ? { project, branding } : project;
    const blob = await apiRequest(API_ENDPOINTS.exportDocxDirect, {
      method: 'POST',
      body,
      timeoutMs: 30000,
      responseType: 'blob',
    });
    triggerDownload(
      blob,
      `${slugifyFilename(project.title)}-brief.docx`,
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    );
    return { usedBackend: true };
  },
};
