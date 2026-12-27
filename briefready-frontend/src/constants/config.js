export const APP_CONFIG = {
  appName: 'BriefReady',
  tagline: 'Turn raw client requests into clear, honest project briefs.',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api/v1',
  useMockApi: import.meta.env.VITE_USE_MOCK_API !== 'false',
  maxUploadMb: Number(import.meta.env.VITE_MAX_UPLOAD_MB) || 10,
  mockDelayMs: Number(import.meta.env.VITE_MOCK_DELAY_MS) || 450,
  storageKey: 'briefready_projects_v1',
  acceptedExtensions: ['.pdf', '.docx'],
  acceptedMimeTypes: [
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  ],
};

export const API_ENDPOINTS = {
  projects: '/projects',
  projectById: (id) => `/projects/${id}`,
  extractDocument: '/inputs/extract',
  analyzeRequest: '/analysis/run',
  exportPdf: (id) => `/projects/${id}/export/pdf`,
};
