export const REQUIREMENT_STATUS = {
  CONFIRMED: 'confirmed',
  UNCLEAR: 'unclear',
  MISSING: 'missing',
};

export const STATUS_META = {
  confirmed: {
    key: 'confirmed',
    label: 'Confirmed',
    shortLabel: 'Confirmed',
    description: 'Explicitly stated in the client request with exact quoted wording.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
    dotClass: 'bg-emerald-600',
    accentBorder: 'border-l-emerald-500',
  },
  unclear: {
    key: 'unclear',
    label: 'Unclear',
    shortLabel: 'Unclear',
    description: 'Mentioned using vague or subjective language that needs definition.',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
    dotClass: 'bg-amber-500',
    accentBorder: 'border-l-amber-500',
  },
  missing: {
    key: 'missing',
    label: 'Missing',
    shortLabel: 'Missing',
    description: 'Important project decision not addressed in the original request.',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
    dotClass: 'bg-rose-600',
    accentBorder: 'border-l-rose-500',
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
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200',
    rank: 1,
  },
  medium: {
    label: 'Medium',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200',
    rank: 2,
  },
  low: {
    label: 'Low',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
    rank: 3,
  },
};

export const PROJECT_STATUS_META = {
  draft: {
    label: 'Draft',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  awaiting_client: {
    label: 'Awaiting Client',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  ready: {
    label: 'Ready for Sign-off',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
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

export const VAGUE_TERMS_GLOSSARY = [
  {
    term: 'modern',
    reason: 'Subjective visual style with no reference sites, brand guide, or layout direction.',
    question: 'Could you share 2–3 reference websites or a brand guideline that capture the "modern" look you have in mind?',
    priority: 'medium',
    category: 'Constraint',
  },
  {
    term: 'simple',
    reason: 'Does not specify exact page count, feature depth, or user flows.',
    question: 'What exact pages and core actions must be included for the site or product to feel complete?',
    priority: 'high',
    category: 'Deliverable',
  },
  {
    term: 'clean',
    reason: 'Aesthetic preference without concrete typography, color, or layout requirements.',
    question: 'Do you have existing brand colors, fonts, or design files we should follow for a clean visual direction?',
    priority: 'low',
    category: 'Constraint',
  },
  {
    term: 'quickly',
    reason: 'No target launch date, milestone schedule, or turnaround window is defined.',
    question: 'What exact launch date or weekly milestone deadline are you targeting for delivery?',
    priority: 'high',
    category: 'Date',
  },
  {
    term: 'asap',
    reason: 'Urgent wording without a calendar date or acceptance criteria for phase 1.',
    question: 'What is the hard calendar deadline for launch, and can we agree on a phased MVP if time is tight?',
    priority: 'high',
    category: 'Date',
  },
  {
    term: 'soon',
    reason: 'Open-ended timeframe that cannot be scheduled or estimated reliably.',
    question: 'When specifically do you need the first draft and final launch ready?',
    priority: 'high',
    category: 'Date',
  },
  {
    term: 'professional',
    reason: 'Broad quality descriptor without industry references or tone-of-voice guidance.',
    question: 'Who is your primary audience, and are there competitor sites whose tone you want to match or avoid?',
    priority: 'medium',
    category: 'Constraint',
  },
  {
    term: 'user-friendly',
    reason: 'Does not define target devices, accessibility level, or key usability tasks.',
    question: 'Which devices (mobile, tablet, desktop) and accessibility requirements are highest priority for your users?',
    priority: 'medium',
    category: 'Technical',
  },
  {
    term: 'basic',
    reason: 'Often means very different things to client vs. builder (e.g., static form vs. CMS vs. auth).',
    question: 'Could you list the must-have features for version 1 versus nice-to-have items for later?',
    priority: 'high',
    category: 'Feature',
  },
  {
    term: 'affordable',
    reason: 'Cost expectation is implied without a defined budget range or billing structure.',
    question: 'What budget range have you allocated for this project so we can align scope accordingly?',
    priority: 'high',
    category: 'Constraint',
  },
  {
    term: 'fast',
    reason: 'Could refer to delivery timeline or runtime page-load performance.',
    question: 'By "fast," do you mean delivery turnaround, page load performance targets, or both?',
    priority: 'medium',
    category: 'Technical',
  },
  {
    term: 'like ',
    reason: 'Reference comparison may hide unstated feature expectations.',
    question: 'Which specific elements of the referenced product should we include, and which are out of scope?',
    priority: 'medium',
    category: 'Feature',
  },
  {
    term: 'scalable',
    reason: 'Unbounded technical goal without expected user volume or growth horizon.',
    question: 'What expected traffic, user count, or content volume should the first version support?',
    priority: 'low',
    category: 'Technical',
  },
  {
    term: 'nice',
    reason: 'Subjective descriptor that cannot serve as a concrete acceptance criterion.',
    question: 'How will we objectively review and approve the design before development moves forward?',
    priority: 'low',
    category: 'Definition of Done',
  },
];

export const ANALYSIS_STEPS = [
  { id: 'validate', label: 'Validating extracted text' },
  { id: 'extract', label: 'Extracting explicit requirements' },
  { id: 'detect', label: 'Flagging vague terms & missing decisions' },
  { id: 'questions', label: 'Drafting prioritised client questions' },
];
