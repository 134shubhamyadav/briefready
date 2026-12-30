export const STATUS_META = {
  confirmed: {
    key: 'confirmed',
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    description: 'Explicitly stated in the client request with exact quoted wording.',
    badgeClass: 'text-confirmed-text',
    dotClass: 'bg-confirmed-solid',
    accentBorder: 'border-confirmed-border',
  },
  unclear: {
    key: 'unclear',
    label: 'Unclear',
    shortLabel: 'Unclear',
    description: 'Mentioned using vague or subjective language that needs definition.',
    badgeClass: 'text-unclear-text',
    dotClass: 'bg-unclear-solid',
    accentBorder: 'border-unclear-border',
  },
  conflicting: {
    key: 'conflicting',
    label: 'Conflicting',
    shortLabel: 'Conflict',
    description: 'Two statements inside the request contradict each other and need resolution.',
    badgeClass: 'text-conflict-text',
    dotClass: 'bg-conflict-solid',
    accentBorder: 'border-conflict-border',
  },
  missing: {
    key: 'missing',
    label: 'Missing',
    shortLabel: 'Missing',
    description: 'Important project decision not addressed in the original request.',
    badgeClass: 'text-missing-text',
    dotClass: 'bg-missing-solid',
    accentBorder: 'border-missing-border',
  },
};

export const REQUIREMENT_CATEGORIES = [
  'Deliverable',
  'Feature',
  'Constraint',
  'Date',
  'Responsibility',
  'Content',
  'Technical',
  'Definition of Done',
];

export const PRIORITY_LEVELS = {
  high: {
    label: 'High',
    badgeClass: 'text-missing-text',
    rank: 1,
  },
  medium: {
    label: 'Medium',
    badgeClass: 'text-unclear-text',
    rank: 2,
  },
  low: {
    label: 'Low',
    badgeClass: 'text-ink-600',
    rank: 3,
  },
};

export const PROJECT_STATUS_META = {
  draft: {
    label: 'Draft',
    badgeClass: 'text-ink-600',
  },
  awaiting_client: {
    label: 'Awaiting Client',
    badgeClass: 'text-unclear-text',
  },
  ready: {
    label: 'Ready for Sign-off',
    badgeClass: 'text-confirmed-text',
  },
};

export const BRIEF_SECTION_LABELS = [
  { key: 'overview', label: 'Project Overview', placeholder: 'To be confirmed' },
  { key: 'objectives', label: 'Primary Objectives', placeholder: 'To be confirmed' },
  { key: 'audience', label: 'Target Audience', placeholder: 'To be confirmed' },
  { key: 'scope', label: 'Confirmed Scope & Pages', placeholder: 'To be confirmed' },
  { key: 'features', label: 'Confirmed Features', placeholder: 'To be confirmed' },
  { key: 'contentOwner', label: 'Content & Asset Ownership', placeholder: 'To be confirmed' },
  { key: 'timeline', label: 'Timeline & Deadlines', placeholder: 'To be confirmed' },
  { key: 'constraints', label: 'Budget & Technical Constraints', placeholder: 'To be confirmed' },
  { key: 'definitionOfDone', label: 'Definition of Done', placeholder: 'To be confirmed' },
];

export const ANALYSIS_STEPS = [
  { id: 'validate', label: 'Validating request text' },
  { id: 'extract', label: 'Extracting explicit requirements' },
  { id: 'detect', label: 'Detecting vague terms, conflicts & missing decisions' },
  { id: 'questions', label: 'Drafting prioritised questions & brief' },
];
