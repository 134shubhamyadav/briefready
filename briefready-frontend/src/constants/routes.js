export const ROUTES = {
  HOME: '/',
  DASHBOARD: '/dashboard',
  NEW_REQUEST: '/new',
  PROJECT_REVIEW: (projectId = ':projectId') => `/projects/${projectId}`,
  PROJECT_EXPORT: (projectId = ':projectId') => `/projects/${projectId}/export`,
  WORKFLOW: '/workflow',
  MODEL_LAB: '/model-lab',
  SHARE: '/share',
};
