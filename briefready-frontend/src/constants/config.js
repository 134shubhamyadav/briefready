export const APP_CONFIG = {
  appName: 'BriefReady',
  tagline: 'Clarify first. Execute better.',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api',
  maxUploadMb: Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 10,
  storageKey: 'briefready_projects_v3',
  legacyStorageKey: 'briefready_projects_v2',
  acceptedExtensions: ['.pdf', '.docx'],
  acceptedMimeTypes: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
};

export const API_ENDPOINTS = {
  health: '/health',
  extractDocument: '/inputs/extract',
  analyzeRequest: '/analysis/run',
  exportPdfDirect: '/export/pdf',
};
