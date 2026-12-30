import crypto from 'node:crypto';

export interface RuleAnalysisInput {
  sourceText: string;
  title?: string;
  clientName?: string;
  inputType?: 'text' | 'pdf' | 'docx';
  fileName?: string | null;
}

type RequirementStatus = 'confirmed' | 'unclear' | 'conflicting' | 'missing';
type Priority = 'high' | 'medium' | 'low';
type BriefField =
  | 'overview'
  | 'objectives'
  | 'audience'
  | 'scope'
  | 'features'
  | 'contentOwner'
  | 'timeline'
  | 'constraints'
  | 'definitionOfDone';

interface RequirementItem {
  id: string;
  status: RequirementStatus;
  title: string;
  category: string;
  quote: string | null;
  conflictQuote?: string | null;
  rationale: string;
  briefField: BriefField | null;
}

interface QuestionItem {
  id: string;
  linkedRequirementId: string | null;
  priority: Priority;
  question: string;
  reason: string;
  answer: string;
  includeInMessage: boolean;
}

interface ChecklistItem {
  id: string;
  text: string;
  confirmed: boolean;
  completed: boolean;
  linkedRequirementId: string | null;
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function findQuote(sourceText: string, pattern: RegExp): string | null {
  const match = sourceText.match(pattern);
  if (!match) return null;
  const candidate = match[0].trim().replace(/^[,;:\s]+|[,;:\s]+$/g, '');
  if (candidate.length < 2) return null;
  const idx = sourceText.toLowerCase().indexOf(candidate.toLowerCase());
  if (idx === -1) return null;
  return sourceText.slice(idx, idx + candidate.length);
}

function findTermQuote(sourceText: string, term: string): string | null {
  const escaped = term.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\b${escaped}\\b`, 'i');
  return findQuote(sourceText, pattern);
}

function inferProjectTitle(sourceText: string): string {
  const lower = sourceText.toLowerCase();
  if (lower.includes('clothing') && (lower.includes('website') || lower.includes('store') || lower.includes('buy'))) {
    return 'Clothing Store Website';
  }
  if (lower.includes('e-commerce') || lower.includes('online store') || lower.includes('shop') || lower.includes('buy products')) {
    return 'E-Commerce Storefront Build';
  }
  if (lower.includes('booking') || lower.includes('appointment')) {
    return 'Online Booking Website';
  }
  if (lower.includes('portfolio')) {
    return 'Portfolio Website Redesign';
  }
  if (lower.includes('dashboard') || lower.includes('admin portal')) {
    return 'Analytics Dashboard App';
  }
  if (lower.includes('mobile app') || lower.includes('ios') || lower.includes('android')) {
    return 'Mobile App MVP';
  }
  if (lower.includes('landing page')) {
    return 'Marketing Landing Page';
  }
  if (lower.includes('website') || lower.includes('web site')) {
    return 'Business Website Build';
  }
  const firstSentence = sourceText.trim().split(/[.!?\n]/)[0].slice(0, 48).trim();
  return firstSentence ? `${firstSentence}${firstSentence.length === 48 ? '…' : ''}` : 'Untitled Project Request';
}

const VAGUE_TERMS: Array<{
  term: string;
  reason: string;
  question: string;
  priority: Priority;
  category: string;
}> = [
  {
    term: 'modern',
    reason: 'Subjective visual style with no reference sites, brand guide, or layout direction.',
    question: 'Could you share 2–3 reference websites or a brand guideline that capture the "modern" look you have in mind?',
    priority: 'medium',
    category: 'Constraint',
  },
  {
    term: 'attractive',
    reason: 'Subjective visual expectation with no reference sites, moodboard, or brand guidelines.',
    question: 'What visual style, color palette, or reference stores capture the "attractive" design you expect?',
    priority: 'medium',
    category: 'Constraint',
  },
  {
    term: 'stunning',
    reason: 'Subjective aesthetic goal without concrete design or brand references.',
    question: 'Could you share 2–3 examples of designs you consider stunning so we align on direction?',
    priority: 'medium',
    category: 'Constraint',
  },
  {
    term: 'premium',
    reason: 'Broad positioning word that does not define typography, photography, animations, or budget.',
    question: 'Which specific details (custom photography, motion, typography, or layout) define a premium feel for your brand?',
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
  {
    term: 'intuitive',
    reason: 'Usability adjective without concrete user journeys or testing criteria.',
    question: 'Which top 2–3 tasks must a first-time visitor complete without friction?',
    priority: 'medium',
    category: 'Technical',
  },
  {
    term: 'minimalist',
    reason: 'Visual style preference without reference layouts or content density limits.',
    question: 'Can you share 1–2 minimalist examples that match how dense or sparse the layout should be?',
    priority: 'low',
    category: 'Constraint',
  },
];

const DELIVERABLE_RULES: Array<{
  pattern: RegExp;
  title: string;
  category: string;
  rationale: string;
  briefField: BriefField;
}> = [
  {
    pattern: /[^.!?\n]*\b(e-commerce\s+(?:site|store|website)|online\s+store|web\s+store|clothing\s+store)\b[^.!?\n]*/i,
    title: 'E-commerce storefront',
    category: 'Deliverable',
    rationale: 'Core deliverable stated as an online store / e-commerce site.',
    briefField: 'overview',
  },
  {
    pattern: /[^.!?\n]*\b(landing\s+page)\b[^.!?\n]*/i,
    title: 'Marketing landing page',
    category: 'Deliverable',
    rationale: 'Core deliverable explicitly requested as a landing page.',
    briefField: 'overview',
  },
  {
    pattern: /[^.!?\n]*\b(redesign(?:\s+(?:our|the|my))?\s+(?:website|site|app))\b[^.!?\n]*/i,
    title: 'Website/product redesign',
    category: 'Deliverable',
    rationale: 'Request clearly identifies a redesign rather than a greenfield build.',
    briefField: 'overview',
  },
  {
    pattern: /[^.!?\n]*\b(mobile\s+app|ios\s+and\s+android|android\s+app|ios\s+app)\b[^.!?\n]*/i,
    title: 'Mobile application deliverable',
    category: 'Deliverable',
    rationale: 'Client explicitly requested a mobile app experience.',
    briefField: 'overview',
  },
  {
    pattern: /[^.!?\n]*\b(booking\s+(?:system|flow|workflow|website|page|feature)|appointment\s+booking|calendar\s+booking)\b[^.!?\n]*/i,
    title: 'Online booking workflow',
    category: 'Feature',
    rationale: 'Explicit booking/appointment capability mentioned in the request.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(contact\s+form|inquiry\s+form|lead\s+form)\b[^.!?\n]*/i,
    title: 'Contact / inquiry form',
    category: 'Feature',
    rationale: 'Explicit form requirement stated by the client.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(stripe|paypal|razorpay|square|shopify\s+payments|payment\s+(?:gateway|integration|processing)|checkout)\b[^.!?\n]*/i,
    title: 'Payment / checkout integration',
    category: 'Feature',
    rationale: 'Explicit payment capability named in the request.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(buy\s+products?|sell\s+(?:products?|online)|online\s+purchases?|shopping\s+cart)\b[^.!?\n]*/i,
    title: 'Customer purchasing capability',
    category: 'Feature',
    rationale: 'Client wants customers to buy products online, requiring cart, payments, and fulfillment decisions.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(shipping|delivery\s+(?:tracking|options?|rates?|integration)|courier|local\s+pickup|fulfillment)\b[^.!?\n]*/i,
    title: 'Shipping / delivery requirement stated',
    category: 'Constraint',
    rationale: 'Delivery or fulfillment expectation explicitly mentioned in the request.',
    briefField: 'constraints',
  },
  {
    pattern: /[^.!?\n]*\b(cms|wordpress|webflow|shopify|woocommerce|next\.?js|react|flutter|framer)\b[^.!?\n]*/i,
    title: 'Specified platform / tech stack',
    category: 'Technical',
    rationale: 'Client named a preferred platform or technology.',
    briefField: 'constraints',
  },
  {
    pattern: /[^.!?\n]*\b(mobile[- ]friendly|responsive|works?\s+on\s+(?:mobile|phones?))\b[^.!?\n]*/i,
    title: 'Responsive mobile support',
    category: 'Technical',
    rationale: 'Mobile responsiveness is explicitly requested.',
    briefField: 'constraints',
  },
  {
    pattern: /[^.!?\n]*\b(seo(?:\s+(?:friendly|setup|optimization|ready))?)\b[^.!?\n]*/i,
    title: 'SEO consideration mentioned',
    category: 'Feature',
    rationale: 'Search engine optimization was referenced in the request.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(analytics|google\s+analytics|plausible|tracking)\b[^.!?\n]*/i,
    title: 'Analytics / tracking setup',
    category: 'Feature',
    rationale: 'Analytics tracking is explicitly requested.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(login|sign\s+up|authentication|user\s+accounts?|member\s+portal)\b[^.!?\n]*/i,
    title: 'User accounts & authentication',
    category: 'Feature',
    rationale: 'Authentication / user account feature is explicitly mentioned.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(multi-?language|bilingual|spanish|french|hindi|translations?)\b[^.!?\n]*/i,
    title: 'Multi-language support',
    category: 'Feature',
    rationale: 'Localization / multiple languages stated in request.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(admin\s+(?:panel|dashboard|portal)|inventory\s+management|order\s+management)\b[^.!?\n]*/i,
    title: 'Admin / management dashboard',
    category: 'Feature',
    rationale: 'Back-office management tooling explicitly requested.',
    briefField: 'features',
  },
];

const CONFLICT_RULES: Array<{
  first: RegExp;
  second: RegExp;
  title: string;
  category: string;
  rationale: string;
  question: string;
  briefField: BriefField;
}> = [
  {
    first: /(?:simple\s+)?(?:one|single|1)[- ]page\s+(?:static\s+)?(?:site|website|page)|no\s+backend(?:\s+needed|\s+required)?/i,
    second: /full\s+e-commerce\s+store|user\s+accounts?|member\s+portal|custom\s+checkout|admin\s+(?:panel|dashboard)|login/i,
    title: 'Static one-page scope vs. dynamic platform features',
    category: 'Technical',
    rationale: 'A static or one-page site with no backend cannot support user accounts, member portals, or dynamic checkout.',
    question: 'Should we build a lightweight static landing page first, or a full backend-powered store and member portal?',
    briefField: 'scope',
  },
  {
    first: /launch\s+by\s+(?:friday|monday|tomorrow)|in\s+(?:[1-5]|a\s+few)\s+days?|this\s+week|within\s+48\s+hours?|by\s+the\s+end\s+of\s+the\s+week/i,
    second: /custom\s+checkout(?:\s+from\s+scratch)?|full\s+e-commerce\s+store|multi-?language(?:\s+support)?|mobile\s+app|member\s+portal|marketplace/i,
    title: 'Compressed deadline vs. full-scale build scope',
    category: 'Date',
    rationale: 'Custom checkout, full e-commerce, apps, or localization require significantly more time than a few-day turnaround.',
    question: 'If we must launch this quickly, can we move complex features to Phase 2—or extend the deadline?',
    briefField: 'timeline',
  },
  {
    first: /(?:under|less\s+than|max(?:imum)?|budget(?:\s+is|\s+of)?)\s*(?:\$\s?[1-9]\d{0,2}\b|₹\s?[1-9],?\d{2,4}\b|€\s?[1-9]\d{0,2}\b)|minimal\s+budget|tight\s+budget|very\s+low\s+budget|no\s+paid\s+tools/i,
    second: /full\s+e-commerce\s+store|custom\s+checkout|mobile\s+app|ios\s+and\s+android|enterprise|marketplace|custom\s+backend|multi-?language/i,
    title: 'Tight budget constraint vs. ambitious scope',
    category: 'Constraint',
    rationale: 'A minimal budget conflicts with custom checkout, mobile apps, or full-scale multi-feature platforms.',
    question: 'To fit your budget, which core features are mandatory for Phase 1 and which can wait for a later phase?',
    briefField: 'constraints',
  },
  {
    first: /(?:one|single|1)[- ]page\s+(?:site|website|only)/i,
    second: /\b([3-9]|\d{2,})\s+pages?\b/i,
    title: 'One-page statement vs. multi-page requirement',
    category: 'Deliverable',
    rationale: 'The request mentions both a single-page site and multiple separate pages.',
    question: 'Should this be a single scrolling page or a multi-page website?',
    briefField: 'scope',
  },
  {
    first: /no\s+(?:login|accounts?|sign[- ]?up)\s+(?:needed|required)/i,
    second: /user\s+accounts?|member\s+portal|personalized\s+dashboard|saved\s+orders?/i,
    title: 'No-login request vs. account-based features',
    category: 'Feature',
    rationale: 'Personalized dashboards, saved orders, and member portals require user authentication.',
    question: 'Do users need accounts/login for this release, or should it remain fully public with no sign-in?',
    briefField: 'features',
  },
];

export function analyzeRequestWithRules(input: RuleAnalysisInput) {
  const text = input.sourceText.trim();
  const lower = text.toLowerCase();
  const requirements: RequirementItem[] = [];
  const seenTitles = new Set<string>();

  const addConfirmed = (item: Omit<RequirementItem, 'id' | 'status'>) => {
    const key = item.title.toLowerCase();
    if (seenTitles.has(key) || !item.quote) return;
    seenTitles.add(key);
    requirements.push({
      id: makeId('req'),
      status: 'confirmed',
      ...item,
    });
  };

  // 1. Explicit pages / sections
  const pageListQuote = findQuote(
    text,
    /[^.!?\n]*\b(\d+\s+pages?|home(?:\s+page)?|about(?:\s+page)?|services?|pricing|contact(?:\s+page|\s+form)?|blog|faq|portfolio|gallery|checkout|product\s+pages?|cart|dashboard)\b[^.!?\n]*/i
  );
  if (pageListQuote) {
    const pageMatches =
      pageListQuote.match(/\b(home|about|services?|pricing|contact|blog|faq|portfolio|gallery|checkout|product|cart|dashboard)\b/gi) || [];
    const uniquePages = new Set(pageMatches.map((m) => m.toLowerCase()));
    if (/\b\d+\s+pages?\b/i.test(pageListQuote) || uniquePages.size >= 2) {
      addConfirmed({
        title: 'Specified site pages / sections',
        category: 'Deliverable',
        quote: pageListQuote,
        rationale: 'Client explicitly named specific pages or sections to include.',
        briefField: 'scope',
      });
    }
  }

  // 2. Deliverables, features & technical constraints
  for (const rule of DELIVERABLE_RULES) {
    const quote = findQuote(text, rule.pattern);
    if (quote) {
      addConfirmed({
        title: rule.title,
        category: rule.category,
        quote,
        rationale: rule.rationale,
        briefField: rule.briefField,
      });
    }
  }

  // Fallback primary deliverable
  if (!requirements.some((r) => r.briefField === 'overview')) {
    const coreQuote = findQuote(text, /[^.!?\n]*\b(website|web\s+app|app|platform|portal|site|store)\b[^.!?\n]*/i);
    if (coreQuote) {
      addConfirmed({
        title: 'Primary digital deliverable requested',
        category: 'Deliverable',
        quote: coreQuote,
        rationale: 'Base deliverable type stated in the client request.',
        briefField: 'overview',
      });
    }
  }

  // Explicit objectives
  const objectiveQuote = findQuote(
    text,
    /[^.!?\n]*\b(goal\s+is|objective\s+is|to\s+increase\s+[a-z\s]+|generate\s+more\s+leads?|grow\s+(?:our|online)\s+sales?|replace\s+our\s+old|allow\s+customers\s+to\s+buy|showcase\s+our\s+[a-z\s]+)\b[^.!?\n]*/i
  );
  if (objectiveQuote) {
    addConfirmed({
      title: 'Stated business objective',
      category: 'Content',
      quote: objectiveQuote,
      rationale: 'Client expressed a clear outcome or purpose for the project.',
      briefField: 'objectives',
    });
  }

  // Explicit dates / deadlines (avoid false positives like "24/7" availability)
  const dateQuote = findQuote(
    text,
    /[^.!?\n]*\b((?:by|before|on|deadline[:\s]+)\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|(?<!\b24)\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})\b|\b(?:due|by|before|on|launch(?:es|ing)?\s+on)\s+\d{1,2}[/-]\d{1,2}\b|\d+\s+(?:weeks?|days?|months?)\s*(?:timeline|delivery|from\s+now)?|end\s+of\s+(?:this\s+month|next\s+month|q[1-4]|the\s+month|the\s+week))\b[^.!?\n]*/i
  );
  if (dateQuote && !/^\s*[^.!?\n]*\b24\s*\/\s*7\b[^.!?\n]*$/.test(dateQuote)) {
    addConfirmed({
      title: 'Target timeline / deadline stated',
      category: 'Date',
      quote: dateQuote,
      rationale: 'Explicit date or concrete duration provided in the request.',
      briefField: 'timeline',
    });
  }

  // Explicit budget
  const budgetQuote = findQuote(
    text,
    /[^.!?\n]*(?:\$\s?\d[\d,.]*(?:[kK])?(?:\s?[-–to]+\s?\$?\d[\d,.]*(?:[kK])?)?|₹\s?\d[\d,.]*(?:[kK])?|Rs\.?\s?\d[\d,.]*(?:[kK])?|€\s?\d[\d,.]*(?:[kK])?|£\s?\d[\d,.]*(?:[kK])?|\b\d[\d,.]*(?:[kK])?\s*(?:USD|INR|EUR|GBP)\b|\bbudget\s+(?:is|of|around|under|up\s+to)\s+[\$₹€£]?\d[\d,.kK]*)[^.!?\n]*/i
  );
  if (budgetQuote) {
    addConfirmed({
      title: 'Budget range stated',
      category: 'Constraint',
      quote: budgetQuote,
      rationale: 'Client shared explicit budget guidance.',
      briefField: 'constraints',
    });
  }

  // Content ownership
  const contentOwnerQuote = findQuote(
    text,
    /[^.!?\n]*\b((?:we|i|our\s+team)\s+(?:will|can)\s+(?:provide|supply|send|share|write)\s+(?:all\s+)?(?:the\s+)?(?:product\s+|website\s+|final\s+)?(?:copy|content|text|photos?|photography|images?|logo|branding|brand\s+assets?)|you\s+(?:will\s+)?(?:need\s+to\s+)?(?:write|create|handle)\s+(?:all\s+)?(?:the\s+)?(?:product\s+|website\s+)?(?:copy|content|images?|logo))\b[^.!?\n]*/i
  );
  if (contentOwnerQuote) {
    addConfirmed({
      title: 'Content & asset responsibility stated',
      category: 'Responsibility',
      quote: contentOwnerQuote,
      rationale: 'Ownership for copy, imagery, or brand assets is explicitly noted.',
      briefField: 'contentOwner',
    });
  }

  // Target audience
  const audienceQuote = findQuote(
    text,
    /[^.!?\n]*\b(?:for|targeting|built\s+for|aimed\s+at)\s+(?:our\s+|local\s+|new\s+|specialty\s+)?(?:b2b|b2c|small\s+business|local\s+customers?|coffee\s+customers?|clothing\s+customers?|customers?|patients?|students?|parents?|founders?|enterprise|startups?|dental|fitness|restaurant|clients?|shoppers?)\b[^.!?\n]*/i
  );
  if (audienceQuote) {
    addConfirmed({
      title: 'Target audience mentioned',
      category: 'Content',
      quote: audienceQuote,
      rationale: 'Request explicitly indicates who the product or site serves.',
      briefField: 'audience',
    });
  }

  // Definition of done
  const dodQuote = findQuote(
    text,
    /[^.!?\n]*\b(ready\s+when|complete\s+when|definition\s+of\s+done|accepted\s+once|handoff\s+includes|sign[- ]off\s+after|deployed\s+to\s+(?:vercel|netlify|aws|production|our\s+domain))\b[^.!?\n]*/i
  );
  if (dodQuote) {
    addConfirmed({
      title: 'Acceptance or handoff criteria stated',
      category: 'Definition of Done',
      quote: dodQuote,
      rationale: 'Client specified a launch, handoff, or completion condition.',
      briefField: 'definitionOfDone',
    });
  }

  // 3. Conflicting requirements detection
  const conflictQuestions: QuestionItem[] = [];
  for (const rule of CONFLICT_RULES) {
    const q1 = findQuote(text, rule.first);
    const q2 = findQuote(text, rule.second);
    if (!q1 || !q2 || q1.toLowerCase() === q2.toLowerCase()) continue;

    const reqId = makeId('req');
    requirements.push({
      id: reqId,
      status: 'conflicting',
      title: rule.title,
      category: rule.category,
      quote: q1,
      conflictQuote: q2,
      rationale: rule.rationale,
      briefField: rule.briefField,
    });
    conflictQuestions.push({
      id: makeId('q'),
      linkedRequirementId: reqId,
      priority: 'high',
      question: rule.question,
      reason: `Conflicting requirement: ${rule.title}.`,
      answer: '',
      includeInMessage: true,
    });
  }

  // 4. Vague / ambiguous wording detection
  const unclearQuestions: QuestionItem[] = [];
  for (const entry of VAGUE_TERMS) {
    const exactWord = findTermQuote(text, entry.term);
    if (!exactWord) continue;

    const reqId = makeId('req');
    requirements.push({
      id: reqId,
      status: 'unclear',
      title: `Vague wording: "${exactWord}"`,
      category: entry.category,
      quote: exactWord,
      conflictQuote: null,
      rationale: entry.reason,
      briefField: null,
    });

    unclearQuestions.push({
      id: makeId('q'),
      linkedRequirementId: reqId,
      priority: entry.priority,
      question: entry.question,
      reason: `Triggered by vague term "${exactWord}".`,
      answer: '',
      includeInMessage: entry.priority !== 'low',
    });
  }

  // 5. Missing decisions detection
  const missingChecks: Array<{
    condition: boolean;
    title: string;
    category: string;
    rationale: string;
    priority: Priority;
    question: string;
    briefField: BriefField;
  }> = [
    {
      condition: !requirements.some((r) => r.status === 'confirmed' && r.briefField === 'scope'),
      title: 'Exact page count & site map',
      category: 'Deliverable',
      rationale: 'No specific list of pages or screens is confirmed.',
      priority: 'high',
      question: 'Exactly which pages or screens need to be designed and built for this first version?',
      briefField: 'scope',
    },
    {
      condition: !requirements.some((r) => r.status === 'confirmed' && r.briefField === 'timeline'),
      title: 'Concrete deadline or launch date',
      category: 'Date',
      rationale: 'No calendar launch date, milestone dates, or turnaround window is provided.',
      priority: 'high',
      question: 'What is your target launch date, and are there any intermediate review milestones?',
      briefField: 'timeline',
    },
    {
      condition: !requirements.some((r) => r.status === 'confirmed' && r.briefField === 'contentOwner'),
      title: 'Content, copy & brand asset ownership',
      category: 'Responsibility',
      rationale: 'Unclear who will supply final copy, photos, logo, and brand guidelines.',
      priority: 'high',
      question: 'Will you provide the final text, images, and logo/brand guidelines, or should copywriting and media sourcing be included?',
      briefField: 'contentOwner',
    },
    {
      condition: !requirements.some((r) => r.category === 'Feature' && r.status === 'confirmed'),
      title: 'Must-have features & integrations',
      category: 'Feature',
      rationale: 'No concrete interactive features (forms, booking, payments, CMS, auth) are confirmed.',
      priority: 'high',
      question: 'Which specific features or third-party tools (e.g., contact form, booking, payments, CMS) are must-haves at launch?',
      briefField: 'features',
    },
    {
      condition: !requirements.some((r) => r.status === 'confirmed' && r.briefField === 'definitionOfDone'),
      title: 'Definition of done & handoff scope',
      category: 'Definition of Done',
      rationale: 'No acceptance criteria, revision limit, hosting owner, or post-launch support is stated.',
      priority: 'medium',
      question: 'What defines "done" for handoff (e.g., deployed to your domain, revision rounds, analytics check, or training)?',
      briefField: 'definitionOfDone',
    },
    {
      condition: !budgetQuote,
      title: 'Budget range & commercial scope',
      category: 'Constraint',
      rationale: 'No budget guidance is provided to calibrate effort and trade-offs.',
      priority: 'medium',
      question: 'Do you have a target budget range so we can propose the right scope and phasing?',
      briefField: 'constraints',
    },
    {
      condition:
        !lower.includes('hosting') &&
        !lower.includes('domain') &&
        !lower.includes('vercel') &&
        !lower.includes('netlify') &&
        !lower.includes('shopify'),
      title: 'Hosting, domain & maintenance owner',
      category: 'Technical',
      rationale: 'Unclear where the site will be hosted and who manages ongoing updates.',
      priority: 'low',
      question: 'Do you already have a domain and hosting provider set up, and who will manage updates after launch?',
      briefField: 'constraints',
    },
    {
      condition: !audienceQuote,
      title: 'Primary target audience',
      category: 'Content',
      rationale: 'No specific audience or user persona is explicitly described.',
      priority: 'low',
      question: 'Who is the primary audience visiting this project, and what is the single main action they should take?',
      briefField: 'audience',
    },
  ];

  const missingQuestions: QuestionItem[] = [];
  for (const check of missingChecks) {
    if (!check.condition) continue;
    const reqId = makeId('req');
    requirements.push({
      id: reqId,
      status: 'missing',
      title: check.title,
      category: check.category,
      quote: null,
      conflictQuote: null,
      rationale: check.rationale,
      briefField: check.briefField,
    });

    const overlapsDate =
      check.briefField === 'timeline' &&
      unclearQuestions.some(
        (q) => q.question.toLowerCase().includes('deadline') || q.question.toLowerCase().includes('launch date')
      );
    const overlapsScope =
      check.briefField === 'scope' &&
      unclearQuestions.some((q) => q.question.toLowerCase().includes('exact pages'));

    if (!overlapsDate && !overlapsScope) {
      missingQuestions.push({
        id: makeId('q'),
        linkedRequirementId: reqId,
        priority: check.priority,
        question: check.question,
        reason: `Missing decision: ${check.title}.`,
        answer: '',
        includeInMessage: check.priority !== 'low',
      });
    }
  }

  // E-commerce specific gaps
  const isEcommerce =
    /\b(e-commerce|online\s+store|buy\s+products?|clothing\s+business|sell\s+online|shop|cart|checkout)\b/i.test(text);
  if (isEcommerce) {
    const hasGateway = /\b(stripe|paypal|razorpay|shopify\s+payments|square|cash\s+on\s+delivery|cod)\b/i.test(text);
    const hasDelivery = /\b(shipping|delivery|fulfillment|courier|local\s+pickup)\b/i.test(text);
    if (!hasGateway) {
      const reqId = makeId('req');
      requirements.push({
        id: reqId,
        status: 'missing',
        title: 'Payment gateway selection',
        category: 'Feature',
        quote: null,
        conflictQuote: null,
        rationale: 'Online purchasing requires selecting a payment processor (e.g., Stripe, Razorpay, PayPal) and currency.',
        briefField: 'features',
      });
      missingQuestions.push({
        id: makeId('q'),
        linkedRequirementId: reqId,
        priority: 'high',
        question: 'Which payment gateway and currencies should customers be able to pay with (e.g., Stripe, Razorpay, PayPal, COD)?',
        reason: 'Missing decision: Payment gateway selection.',
        answer: '',
        includeInMessage: true,
      });
    }
    if (!hasDelivery) {
      const reqId = makeId('req');
      requirements.push({
        id: reqId,
        status: 'missing',
        title: 'Delivery & shipping requirements',
        category: 'Constraint',
        quote: null,
        conflictQuote: null,
        rationale: 'No shipping regions, delivery fees, return policy, or courier integration is defined.',
        briefField: 'constraints',
      });
      missingQuestions.push({
        id: makeId('q'),
        linkedRequirementId: reqId,
        priority: 'high',
        question: 'Where will you ship orders, and do you need flat-rate shipping, live courier rates, or local pickup?',
        reason: 'Missing decision: Delivery & shipping requirements.',
        answer: '',
        includeInMessage: true,
      });
    }
  }

  // Prioritize conflicts first, then high -> medium -> low, cap at 10
  const rankMap: Record<Priority, number> = { high: 1, medium: 2, low: 3 };
  const questions = [...conflictQuestions, ...missingQuestions, ...unclearQuestions]
    .sort((a, b) => rankMap[a.priority] - rankMap[b.priority])
    .slice(0, 10);

  // Strictly confirmed brief (never invent facts; unresolved => "To be confirmed")
  const joinConfirmedByField = (field: BriefField) => {
    const items = requirements.filter((r) => r.status === 'confirmed' && r.briefField === field);
    if (!items.length) return 'To be confirmed';
    return items.map((i) => `${i.title}: "${i.quote}"`).join('\n');
  };

  const brief: Record<BriefField, string> = {
    overview: joinConfirmedByField('overview'),
    objectives: joinConfirmedByField('objectives'),
    audience: joinConfirmedByField('audience'),
    scope: joinConfirmedByField('scope'),
    features: joinConfirmedByField('features'),
    contentOwner: joinConfirmedByField('contentOwner'),
    timeline: joinConfirmedByField('timeline'),
    constraints: joinConfirmedByField('constraints'),
    definitionOfDone: joinConfirmedByField('definitionOfDone'),
  };

  // Deliverables checklist wired to requirement IDs
  const checklist: ChecklistItem[] = [];
  for (const item of requirements) {
    if (
      item.status === 'confirmed' &&
      ['Deliverable', 'Feature', 'Technical', 'Definition of Done'].includes(item.category)
    ) {
      checklist.push({
        id: makeId('chk'),
        text: item.title,
        confirmed: true,
        completed: false,
        linkedRequirementId: item.id,
      });
    }
  }
  for (const item of requirements) {
    if (
      item.status === 'conflicting' ||
      (item.status === 'missing' &&
        ['scope', 'contentOwner', 'timeline', 'definitionOfDone'].includes(item.briefField || ''))
    ) {
      checklist.push({
        id: makeId('chk'),
        text: item.status === 'conflicting' ? `Resolve conflict: ${item.title}` : `Confirm ${item.title.toLowerCase()}`,
        confirmed: false,
        completed: false,
        linkedRequirementId: item.id,
      });
    }
  }

  const now = new Date().toISOString();
  const hasUnresolved = questions.length > 0 || requirements.some((r) => r.status === 'conflicting');

  return {
    id: makeId('proj'),
    title: input.title?.trim() || inferProjectTitle(text),
    clientName: input.clientName?.trim() || '',
    inputType: input.inputType === 'pdf' || input.inputType === 'docx' ? input.inputType : 'text',
    fileName: input.fileName ? String(input.fileName).slice(0, 180) : null,
    sourceText: text,
    status: hasUnresolved ? 'awaiting_client' : 'ready',
    createdAt: now,
    updatedAt: now,
    requirements,
    questions,
    brief,
    checklist,
    analysisSource: 'rule-engine',
  };
}
