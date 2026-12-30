function resolveApiBaseUrl() {
  const configured = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
  if (!configured) return '/api';
  // Ignore stale imported local backend URLs (e.g. legacy http://localhost:8000/api/v1)
  // so the frontend always communicates with BriefReady's built-in Express API.
  if (/^https?:\/\/(localhost|127\.0\.0\.1|0\.0\.0\.0)(:\d+)?(\/|$)/i.test(configured)) {
    return '/api';
  }
  return configured;
}

export const APP_CONFIG = {
  appName: 'BriefReady',
  tagline: 'Clarify first. Execute better.',
  apiBaseUrl: resolveApiBaseUrl(),
  maxUploadMb: Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 10,
  storageKey: 'briefready_projects_v3',
  legacyStorageKey: 'briefready_projects_v2',
  brandingKey: 'briefready_branding_v1',
  acceptedExtensions: ['.pdf', '.docx', '.txt', '.md', '.eml', '.csv', '.png', '.jpg', '.jpeg', '.webp'],
  acceptedDocumentExtensions: ['.pdf', '.docx', '.txt', '.md', '.eml', '.csv'],
  acceptedImageExtensions: ['.png', '.jpg', '.jpeg', '.webp'],
  acceptedMimeTypes: [
    'application/pdf',
    'application/x-pdf',
    'application/octet-stream',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'text/plain',
    'text/markdown',
    'text/csv',
    'message/rfc822',
    'image/png',
    'image/jpeg',
    'image/webp',
  ],
};

export const API_ENDPOINTS = {
  health: '/health',
  extractDocument: '/inputs/extract',
  extractOcr: '/inputs/ocr',
  analyzeRequest: '/analysis/run',
  matchReplies: '/analysis/match-replies',
  mlStatus: '/ml/status',
  mlTrain: '/ml/train',
  mlPredict: '/ml/predict',
  mlPredictTemplate: '/ml/predict-template',
  mlFeedback: '/ml/feedback',
  exportPdfDirect: '/export/pdf',
  exportDocxDirect: '/export/docx',
};
