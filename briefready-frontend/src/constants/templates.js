export const PROJECT_TEMPLATES = [
  { id: 'general', label: 'General', description: 'Balanced checks for any client request.' },
  { id: 'web_app', label: 'Web App / SaaS', description: 'Adds roles, permissions & sign-in checks.' },
  { id: 'ecommerce', label: 'E-Commerce', description: 'Adds catalog, payments, tax & shipping checks.' },
  { id: 'mobile_app', label: 'Mobile App', description: 'Adds iOS/Android & app store account checks.' },
  { id: 'capstone', label: 'Capstone', description: 'Adds grading rubric & faculty milestone checks.' },
  { id: 'branding', label: 'Branding', description: 'Adds deliverables, formats & revision rounds.' },
];

export function getTemplateLabel(templateId) {
  return PROJECT_TEMPLATES.find((t) => t.id === templateId)?.label || 'General';
}
