export type ProjectTemplateId =
  | 'general'
  | 'web_app'
  | 'ecommerce'
  | 'mobile_app'
  | 'capstone'
  | 'branding';

export interface TemplateMissingCheck {
  title: string;
  category: string;
  rationale: string;
  priority: 'high' | 'medium' | 'low';
  question: string;
  briefField:
    | 'overview'
    | 'objectives'
    | 'audience'
    | 'scope'
    | 'features'
    | 'contentOwner'
    | 'timeline'
    | 'constraints'
    | 'definitionOfDone';
  alreadySatisfied: (lower: string) => boolean;
}

export const PROJECT_TEMPLATE_META: Record<
  ProjectTemplateId,
  { id: ProjectTemplateId; label: string; promptHint: string; extraChecks: TemplateMissingCheck[] }
> = {
  general: {
    id: 'general',
    label: 'General Project',
    promptHint: 'General client deliverable request.',
    extraChecks: [],
  },
  web_app: {
    id: 'web_app',
    label: 'Web App / SaaS',
    promptHint: 'Web application or SaaS platform with user flows, authentication, APIs, and hosting.',
    extraChecks: [
      {
        title: 'User roles & permissions matrix',
        category: 'Feature',
        rationale: 'Web apps typically require clarifying who can view, edit, or administer data.',
        priority: 'high',
        question: 'Which user roles (e.g., admin, editor, viewer, customer) do you need, and what can each role do?',
        briefField: 'features',
        alreadySatisfied: (l) => /\b(admin|role|permission|rbac|super\s?admin|viewer|editor)\b/.test(l),
      },
      {
        title: 'Authentication & security requirements',
        category: 'Technical',
        rationale: 'Login method (email/password, SSO, OAuth) and privacy expectations should be defined before build.',
        priority: 'medium',
        question: 'How should users sign in (email/password, Google SSO, magic link), and are there any compliance or privacy rules?',
        briefField: 'constraints',
        alreadySatisfied: (l) => /\b(sso|oauth|google\s+login|magic\s+link|2fa|mfa|gdpr|hipaa)\b/.test(l),
      },
    ],
  },
  ecommerce: {
    id: 'ecommerce',
    label: 'E-Commerce Store',
    promptHint: 'Online store covering catalog, variants, payments, shipping, tax, and returns.',
    extraChecks: [
      {
        title: 'Product catalog size & variants',
        category: 'Content',
        rationale: 'Variant structure (size, color, SKU) and total catalog size heavily affect store setup.',
        priority: 'medium',
        question: 'Roughly how many products will launch on day one, and do they have variants like size, color, or bundles?',
        briefField: 'scope',
        alreadySatisfied: (l) => /\b(sku|variant|catalog|\d+\s+products?)\b/.test(l),
      },
      {
        title: 'Tax, invoice & return policy',
        category: 'Constraint',
        rationale: 'E-commerce launches require clear GST/tax calculation and cancellation/refund rules.',
        priority: 'medium',
        question: 'Should checkout calculate taxes/GST automatically, and what refund or exchange policy should be shown?',
        briefField: 'constraints',
        alreadySatisfied: (l) => /\b(gst|tax|vat|invoice|refund|return\s+policy|exchange)\b/.test(l),
      },
    ],
  },
  mobile_app: {
    id: 'mobile_app',
    label: 'Mobile App',
    promptHint: 'Mobile application (iOS/Android) covering store submission, offline use, and push notifications.',
    extraChecks: [
      {
        title: 'Target platforms (iOS / Android / both)',
        category: 'Technical',
        rationale: 'Platform selection directly impacts budget, timeline, and native device capabilities.',
        priority: 'high',
        question: 'Should version 1 ship on iOS only, Android only, or both platforms together?',
        briefField: 'scope',
        alreadySatisfied: (l) => /\b(ios\s+only|android\s+only|both\s+ios|ios\s+and\s+android|flutter|react\s+native)\b/.test(l),
      },
      {
        title: 'App store accounts & release ownership',
        category: 'Responsibility',
        rationale: 'Publishing requires Apple Developer and Google Play accounts owned by the client.',
        priority: 'medium',
        question: 'Do you already have Apple Developer and Google Play accounts set up for store submission?',
        briefField: 'definitionOfDone',
        alreadySatisfied: (l) => /\b(app\s+store|play\s+store|testflight|store\s+account)\b/.test(l),
      },
    ],
  },
  capstone: {
    id: 'capstone',
    label: 'University Capstone',
    promptHint: 'Academic or faculty project with reporting requirements, evaluation rubric, and submission milestones.',
    extraChecks: [
      {
        title: 'Submission rubric & faculty sign-off',
        category: 'Definition of Done',
        rationale: 'Academic projects must meet specific faculty reporting, formatting, or viva deliverables.',
        priority: 'high',
        question: 'What exact deliverables are graded by faculty (working demo, report PDF, slides, source repo, or viva)?',
        briefField: 'definitionOfDone',
        alreadySatisfied: (l) => /\b(rubric|viva|grading|faculty\s+approval|report\s+submission|thesis)\b/.test(l),
      },
      {
        title: 'Team roles & milestone review dates',
        category: 'Responsibility',
        rationale: 'Capstone projects benefit from explicit member ownership and advisor check-in dates.',
        priority: 'medium',
        question: 'Who owns each module on the team, and when are your mid-review and final presentation dates?',
        briefField: 'timeline',
        alreadySatisfied: (l) => /\b(mid[- ]?review|advisor|mentor|sprint|presentation\s+date)\b/.test(l),
      },
    ],
  },
  branding: {
    id: 'branding',
    label: 'Branding & Design',
    promptHint: 'Visual identity, logo, style guide, and collateral design request.',
    extraChecks: [
      {
        title: 'Required brand deliverables & file formats',
        category: 'Deliverable',
        rationale: 'Branding projects require specifying logo lockups, color/type guides, and source file formats.',
        priority: 'high',
        question: 'Which final assets do you need (logo variations, typography, color palette, social templates, SVG/Figma/PDF)?',
        briefField: 'scope',
        alreadySatisfied: (l) => /\b(svg|figma|style\s+guide|brand\s+guidelines|brand\s+book|logo\s+pack)\b/.test(l),
      },
      {
        title: 'Concept count & revision rounds',
        category: 'Definition of Done',
        rationale: 'Design engagements should agree on initial directions and included revision cycles upfront.',
        priority: 'medium',
        question: 'How many initial design concepts and revision rounds would you like included in this phase?',
        briefField: 'definitionOfDone',
        alreadySatisfied: (l) => /\b(revisions?|concepts?|rounds?|iterations?)\b/.test(l),
      },
    ],
  },
};

export function normalizeTemplateId(raw: unknown): ProjectTemplateId {
  if (typeof raw !== 'string') return 'general';
  return raw in PROJECT_TEMPLATE_META ? (raw as ProjectTemplateId) : 'general';
}
