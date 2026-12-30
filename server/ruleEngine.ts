import crypto from 'node:crypto';
import { normalizeTemplateId, PROJECT_TEMPLATE_META } from './templates.ts';
import { getMlBundle, predictSentence, predictTemplate } from './ml/engine.ts';

export interface RuleAnalysisInput {
  sourceText: string;
  title?: string;
  clientName?: string;
  inputType?: string;
  fileName?: string | null;
  templateId?: string;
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
  mlConfidence?: number;
  mlPredictedStatus?: string;
  mlPredictedCategory?: string;
  mlDetected?: boolean;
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
  if (lower.includes('capstone') || lower.includes('thesis') || lower.includes('faculty reporting')) {
    return 'University Capstone Brief';
  }
  if (lower.includes('brand') && (lower.includes('logo') || lower.includes('identity') || lower.includes('style guide'))) {
    return 'Brand Identity & Guidelines';
  }
  if (lower.includes('logo')) {
    return 'Logo & Visual Identity';
  }
  if (lower.includes('e-commerce') || lower.includes('online store') || lower.includes('buy products') || lower.includes('sell online')) {
    return 'E-Commerce Storefront Build';
  }
  if (lower.includes('booking') || lower.includes('appointment')) {
    return 'Online Booking Website';
  }
  if (lower.includes('restaurant') || lower.includes('cafe') || lower.includes('menu')) {
    return 'Restaurant Website Build';
  }
  if (lower.includes('clinic') || lower.includes('dental') || lower.includes('hospital')) {
    return 'Healthcare Practice Website';
  }
  if (lower.includes('portfolio')) {
    return 'Portfolio Website Redesign';
  }
  if (lower.includes('crm')) {
    return 'CRM Platform Build';
  }
  if (lower.includes('lms') || lower.includes('online course') || lower.includes('learning platform')) {
    return 'Learning Platform MVP';
  }
  if (lower.includes('saas')) {
    return 'SaaS Web Application';
  }
  if (lower.includes('dashboard') || lower.includes('admin portal')) {
    return 'Analytics Dashboard App';
  }
  if (lower.includes('mobile app') || lower.includes('ios') || lower.includes('android')) {
    return 'Mobile App MVP';
  }
  if (lower.includes('newsletter')) {
    return 'Newsletter & Email Funnel';
  }
  if (lower.includes('landing page')) {
    return 'Marketing Landing Page';
  }
  if (lower.includes('redesign')) {
    return 'Digital Product Redesign';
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
  {
    term: 'trendy',
    reason: 'Fast-changing aesthetic term that means different things to different audiences.',
    question: 'Which current brands or sites capture the "trendy" direction you want without aging too quickly?',
    priority: 'medium',
    category: 'Constraint',
  },
  {
    term: 'seamless',
    reason: 'Broad experience claim without naming specific integrations or error-handling needs.',
    question: 'Which exact steps or third-party tools need to connect smoothly for the workflow to feel seamless?',
    priority: 'medium',
    category: 'Technical',
  },
  {
    term: 'robust',
    reason: 'General reliability word with no uptime, security, or load targets specified.',
    question: 'Are there specific uptime, backup, or security benchmarks this product needs to meet at launch?',
    priority: 'low',
    category: 'Technical',
  },
  {
    term: 'flexible',
    reason: 'Open-ended requirement that can silently double engineering complexity.',
    question: 'Which specific items (layouts, pricing tiers, workflows, or content) need to be editable or configurable later?',
    priority: 'medium',
    category: 'Feature',
  },
  {
    term: 'cheap',
    reason: 'Signals cost sensitivity without stating an actual budget ceiling or trade-off priority.',
    question: 'What is your maximum budget for version 1, and which features can wait until a later phase?',
    priority: 'high',
    category: 'Constraint',
  },
  {
    term: 'soonest',
    reason: 'Urgent wording without a calendar target or milestone plan.',
    question: 'What specific calendar date do you need the first review and final launch ready?',
    priority: 'high',
    category: 'Date',
  },
  {
    term: 'etc',
    reason: 'Open-ended list placeholder leaves additional pages or features undefined.',
    question: 'Could you list every item implied by "etc." so nothing important is left out of scope?',
    priority: 'medium',
    category: 'Deliverable',
  },
  {
    term: 'everything',
    reason: 'Unbounded scope phrase with no clear inclusion or exclusion boundaries.',
    question: 'Which exact deliverables are included in Phase 1, and what is explicitly out of scope?',
    priority: 'high',
    category: 'Deliverable',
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
  {
    pattern: /[^.!?\n]*\b(blog|articles?|news\s+section|editorial\s+posts?)\b[^.!?\n]*/i,
    title: 'Blog / content publishing section',
    category: 'Feature',
    rationale: 'Ongoing publishing requires CMS authoring, categories, and media workflow decisions.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(newsletter|email\s+marketing|mailchimp|convertkit|klaviyo|email\s+signup)\b[^.!?\n]*/i,
    title: 'Newsletter / email marketing integration',
    category: 'Feature',
    rationale: 'Lead capture and email platform connection explicitly requested.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(live\s+chat|chatbot|whatsapp\s+(?:button|chat|widget)|intercom|zendesk)\b[^.!?\n]*/i,
    title: 'Live chat or support widget',
    category: 'Feature',
    rationale: 'Direct customer messaging channel explicitly requested.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(api\s+integration|webhook|rest\s+api|graphql|third[- ]party\s+integration|zapier|crm\s+sync)\b[^.!?\n]*/i,
    title: 'API / third-party integration',
    category: 'Technical',
    rationale: 'External system integration requires credentials, schemas, and error handling.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(wcag|accessibility|screen[- ]reader|a11y|ada\s+compliant)\b[^.!?\n]*/i,
    title: 'Accessibility compliance requirement',
    category: 'Technical',
    rationale: 'Accessibility standards were explicitly requested in the project scope.',
    briefField: 'constraints',
  },
  {
    pattern: /[^.!?\n]*\b(search\s+(?:bar|feature|functionality)|filter(?:ing|s)?|sort(?:ing)?)\b[^.!?\n]*/i,
    title: 'Search & filtering capability',
    category: 'Feature',
    rationale: 'Interactive discovery tools requested for content or catalog browsing.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(notifications?|push\s+alerts?|sms\s+alerts?|email\s+alerts?)\b[^.!?\n]*/i,
    title: 'Automated notifications / alerts',
    category: 'Feature',
    rationale: 'Transactional email, SMS, or push alerts explicitly mentioned.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(subscriptions?|recurring\s+billing|saas\s+billing|pricing\s+tiers?)\b[^.!?\n]*/i,
    title: 'Subscription / recurring billing',
    category: 'Feature',
    rationale: 'Recurring billing requires plan rules, trials, upgrades, and cancellation handling.',
    briefField: 'features',
  },
  {
    pattern: /[^.!?\n]*\b(dark\s+mode|light\s+and\s+dark\s+theme)\b[^.!?\n]*/i,
    title: 'Dark mode theme support',
    category: 'Feature',
    rationale: 'Dual color theme explicitly requested.',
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
  {
    first: /no\s+paid\s+tools|zero\s+cost|100%\s+free|free\s+tools\s+only/i,
    second: /stripe|shopify|intercom|sms\s+alerts?|paid\s+api|custom\s+domain|enterprise\s+sla/i,
    title: 'Zero-cost tooling vs. paid services',
    category: 'Constraint',
    rationale: 'Payment processors, SMS alerts, proprietary platforms, or SLAs carry ongoing fees.',
    question: 'Are you open to minimal third-party service fees (like domain, SMS, or transaction charges), or should we swap to strictly free options?',
    briefField: 'constraints',
  },
  {
    first: /\b(minimalist|ultra[- ]simple|very\s+simple)\b/i,
    second: /marketplace|full\s+e-commerce\s+store|lots?\s+of\s+animations?|heavy\s+animations?|admin\s+dashboard/i,
    title: 'Minimal/simple goal vs. complex platform scope',
    category: 'Deliverable',
    rationale: 'A minimal, low-complexity build may conflict with rich animations, dashboards, or marketplace workflows.',
    question: 'Which features are essential for a simple version 1, and should advanced flows move to Phase 2?',
    briefField: 'scope',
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

  // 1. Explicit pages / sections (scan all sentences so multi-sentence lists are captured)
  const pageSentences = text.split(/(?<=[.!?])\s+|\n+/);
  for (const sentence of pageSentences) {
    const trimmedSentence = sentence.trim();
    if (!trimmedSentence) continue;
    const pageMatches =
      trimmedSentence.match(/\b(home|about|services?|pricing|contact|blog|faq|portfolio|gallery|checkout|product|cart|dashboard|login|register|settings)\b/gi) || [];
    const uniquePages = new Set(pageMatches.map((m) => m.toLowerCase()));
    if (/\b\d+\s+pages?\b/i.test(trimmedSentence) || uniquePages.size >= 2) {
      addConfirmed({
        title: 'Specified site pages / sections',
        category: 'Deliverable',
        quote: trimmedSentence.slice(0, 240),
        rationale: 'Client explicitly named specific pages or sections to include.',
        briefField: 'scope',
      });
      break;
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

  // Explicit dates / deadlines (avoid false positives like "24/7" availability without hiding real dates)
  const sanitizedForDates = text.replace(/\b24\s*\/\s*7\b/gi, (m) => ' '.repeat(m.length));
  const datePattern =
    /[^.!?\n]*\b((?:by|before|on|deadline[:\s]+|target[:\s]+)\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|(?:next|this)\s+(?:monday|tuesday|wednesday|thursday|friday|saturday|sunday)|\bin\s+\d+\s+(?:days?|weeks?|months?)\b|\bq[1-4]\s+\d{4}\b|\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})\b|\b(?:due|by|before|on|launch(?:es|ing)?\s+on)\s+\d{1,2}[/-]\d{1,2}\b|\d+\s+(?:weeks?|days?|months?)\s*(?:timeline|delivery|turnaround|from\s+now)?|end\s+of\s+(?:this\s+month|next\s+month|q[1-4]|the\s+month|the\s+week))\b[^.!?\n]*/i;
  const dateMatch = sanitizedForDates.match(datePattern);
  if (dateMatch && typeof dateMatch.index === 'number') {
    const rawSlice = text.slice(dateMatch.index, dateMatch.index + dateMatch[0].length).trim().replace(/^[,;:\s]+|[,;:\s]+$/g, '');
    if (rawSlice.length >= 4 && !/^\b24\s*\/\s*7\b$/i.test(rawSlice)) {
      addConfirmed({
        title: 'Target timeline / deadline stated',
        category: 'Date',
        quote: rawSlice,
        rationale: 'Explicit date or concrete duration provided in the request.',
        briefField: 'timeline',
      });
    }
  }

  // Explicit budget (supports symbol-first, currency-first, suffix, and ranges)
  const budgetQuote = findQuote(
    text,
    /[^.!?\n]*(?:(?:between\s+)?[\$₹€£]\s?\d[\d,.]*(?:[kK])?(?:\s*(?:[-–]|to|and)\s*[\$₹€£]?\s?\d[\d,.]*(?:[kK])?)?|\bRs\.?\s?\d[\d,.]*(?:[kK])?|\b(?:USD|INR|EUR|GBP)\s?\d[\d,.]*(?:[kK])?|\b\d[\d,.]*(?:[kK])?\s*(?:USD|INR|EUR|GBP)\b|\bbudget\s+(?:is|of|around|under|up\s+to)\s+[\$₹€£]?\d[\d,.kK]*)[^.!?\n]*/i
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
      condition:
        normalizeTemplateId(input.templateId) !== 'branding' &&
        !requirements.some((r) => r.category === 'Feature' && r.status === 'confirmed'),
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
        normalizeTemplateId(input.templateId) !== 'branding' &&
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

  // E-commerce specific gaps (avoid firing on branding-only briefs or brick-and-mortar "coffee shop")
  const selectedTemplate = normalizeTemplateId(input.templateId);
  const isEcommerce =
    selectedTemplate === 'ecommerce' ||
    (selectedTemplate !== 'branding' &&
      /\b(e-commerce|online\s+store|buy\s+products?|clothing\s+business|sell\s+online|shopping\s+cart|checkout)\b/i.test(text));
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

  // Template-specific missing checks (General, Web App, E-Commerce, Mobile, Capstone, Branding)
  const templateId = normalizeTemplateId(input.templateId);
  const templateMeta = PROJECT_TEMPLATE_META[templateId];
  for (const extra of templateMeta.extraChecks) {
    if (extra.alreadySatisfied(lower)) continue;
    const reqId = makeId('req');
    requirements.push({
      id: reqId,
      status: 'missing',
      title: extra.title,
      category: extra.category,
      quote: null,
      conflictQuote: null,
      rationale: extra.rationale,
      briefField: extra.briefField,
    });
    missingQuestions.push({
      id: makeId('q'),
      linkedRequirementId: reqId,
      priority: extra.priority,
      question: extra.question,
      reason: `${templateMeta.label} check: ${extra.title}.`,
      answer: '',
      includeInMessage: extra.priority !== 'low',
    });
  }

  // ML Hybrid Pass: detect high-confidence sentences missed by regex rules (verbatim quotes only)
  const mlBundle = getMlBundle();
  const templatePred = predictTemplate(text);
  const existingQuotesLower = requirements
    .flatMap((r) => [r.quote, r.conflictQuote])
    .filter((q): q is string => Boolean(q))
    .map((q) => q.toLowerCase());

  const candidateSentences = text
    .split(/(?<=[.!?])\s+|\n+/)
    .map((s) => s.trim())
    .filter((s) => {
      const words = s.split(/\s+/).length;
      return words >= 5 && words <= 32 && s.length >= 24 && s.length <= 240;
    });

  let hybridAdditions = 0;
  for (const sentence of candidateSentences) {
    if (hybridAdditions >= 3) break;
    const sentLower = sentence.toLowerCase();
    const alreadyCovered = existingQuotesLower.some(
      (q) => q.length >= 6 && (sentLower.includes(q) || q.includes(sentLower))
    );
    if (alreadyCovered) continue;

    const pred = predictSentence(sentence);
    const isHighSignal =
      (pred.status === 'conflicting' && pred.statusConfidence >= 0.72) ||
      (pred.status === 'unclear' && pred.statusConfidence >= 0.76) ||
      (pred.status === 'missing' && pred.statusConfidence >= 0.78) ||
      (pred.status === 'confirmed' && pred.statusConfidence >= 0.8);
    if (!isHighSignal) continue;

    const idx = text.toLowerCase().indexOf(sentLower);
    if (idx === -1) continue;
    const verbatim = text.slice(idx, idx + sentence.length);

    const catToBriefField: Record<string, BriefField> = {
      Deliverable: 'scope',
      Feature: 'features',
      Constraint: 'constraints',
      Date: 'timeline',
      Responsibility: 'contentOwner',
      Content: 'contentOwner',
      Technical: 'constraints',
      'Definition of Done': 'definitionOfDone',
    };

    const reqId = makeId('req');
    const shortTitle = `${pred.category}: ${verbatim.split(/\s+/).slice(0, 6).join(' ').replace(/[,:;.]$/, '')}...`;
    const pct = Math.round(pred.statusConfidence * 100);
    const signalsText = pred.topSignals.length
      ? ` Signals: ${pred.topSignals.map((s) => s.term).join(', ')}.`
      : '';

    requirements.push({
      id: reqId,
      status: pred.status,
      title: shortTitle,
      category: pred.category,
      quote: verbatim,
      conflictQuote: null,
      rationale: `Flagged by the trained local classifier (${pct}% confidence) as ${pred.status}.${signalsText}`,
      briefField: catToBriefField[pred.category] || 'overview',
      mlConfidence: pred.statusConfidence,
      mlPredictedStatus: pred.status,
      mlPredictedCategory: pred.category,
      mlDetected: true,
    });

    if (pred.status === 'unclear' || pred.status === 'conflicting' || pred.status === 'missing') {
      const targetBucket = pred.status === 'conflicting' ? conflictQuestions : pred.status === 'missing' ? missingQuestions : unclearQuestions;
      targetBucket.push({
        id: makeId('q'),
        linkedRequirementId: reqId,
        priority: pred.status === 'conflicting' ? 'high' : 'medium',
        question: `Could you clarify this statement: "${verbatim}"?`,
        reason: `ML model flagged ${pred.status} wording (${pct}% confidence).`,
        answer: '',
        includeInMessage: pred.status === 'conflicting',
      });
    }

    existingQuotesLower.push(sentLower);
    hybridAdditions += 1;
  }

  // Score every requirement with the trained ML classifier for transparent confidence display
  let confidenceSum = 0;
  let confidenceCount = 0;
  for (const req of requirements) {
    if (req.mlConfidence !== undefined) {
      confidenceSum += req.mlConfidence;
      confidenceCount += 1;
      continue;
    }
    const sampleText = [req.quote, req.conflictQuote, req.title].filter(Boolean).join(' ').trim();
    if (!sampleText) continue;
    const pred = predictSentence(sampleText);
    req.mlPredictedStatus = pred.status;
    req.mlPredictedCategory = pred.category;
    req.mlConfidence = pred.status === req.status
      ? pred.statusConfidence
      : Number((pred.statusProbs[req.status] ?? pred.statusConfidence).toFixed(4));
    confidenceSum += req.mlConfidence;
    confidenceCount += 1;
  }

  // Prioritize conflicts first, then high -> medium -> low, cap at 12
  const rankMap: Record<Priority, number> = { high: 1, medium: 2, low: 3 };
  const questions = [...conflictQuestions, ...missingQuestions, ...unclearQuestions]
    .sort((a, b) => rankMap[a.priority] - rankMap[b.priority])
    .slice(0, 12);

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
    inputType: input.inputType || 'text',
    fileName: input.fileName ? String(input.fileName).slice(0, 180) : null,
    templateId,
    sourceText: text,
    status: hasUnresolved ? 'awaiting_client' : 'ready',
    archived: false,
    createdAt: now,
    updatedAt: now,
    requirements,
    questions,
    brief,
    checklist,
    revisions: [],
    analysisSource: 'rule-engine',
    mlMeta: {
      modelVersion: mlBundle.modelVersion,
      detectedTemplate: templatePred.templateId,
      templateConfidence: templatePred.confidence,
      avgConfidence: confidenceCount > 0 ? Number((confidenceSum / confidenceCount).toFixed(3)) : 0,
      hybridAdditions,
      statusAccuracy: mlBundle.statusModel.metrics.accuracy,
      categoryAccuracy: mlBundle.categoryModel.metrics.accuracy,
      templateAccuracy: mlBundle.templateModel.metrics.accuracy,
    },
  };
}
