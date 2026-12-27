import { VAGUE_TERMS_GLOSSARY } from '../constants/taxonomy';

function createId(prefix) {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function findQuote(sourceText, pattern) {
  const match = sourceText.match(pattern);
  return match ? match[0].trim() : null;
}

function inferProjectTitle(sourceText) {
  const lower = sourceText.toLowerCase();
  if (lower.includes('e-commerce') || lower.includes('online store') || lower.includes('shop')) {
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

function addConfirmedItem(list, seenTitles, item) {
  const key = item.title.toLowerCase();
  if (seenTitles.has(key) || !item.quote) return;
  seenTitles.add(key);
  list.push({
    id: createId('req'),
    status: 'confirmed',
    title: item.title,
    category: item.category,
    quote: item.quote,
    rationale: item.rationale,
    briefField: item.briefField || null,
  });
}

/**
 * Deterministic client-side brief analyzer (Demo Mode).
 * Mirrors the planned FastAPI + Google Gemini API pipeline:
 *  1. Extract explicit deliverables, features, constraints, dates, responsibilities
 *  2. Flag vague/subjective terms verbatim
 *  3. Identify missing critical project decisions
 *  4. Generate prioritised client clarification questions
 *  5. Build a strictly confirmed draft brief (unresolved fields = "To be confirmed")
 */
export function runMockAnalysis({ sourceText, title, clientName, inputType = 'text', fileName = null }) {
  const text = sourceText.trim();
  const lower = text.toLowerCase();
  const requirements = [];
  const seenTitles = new Set();

  // 1. Explicit deliverables & pages
  const pageListQuote = findQuote(
    text,
    /[^.!?\n]*\b(\d+\s+pages?|home(?:\s+page)?|about(?:\s+page)?|services?|pricing|contact(?:\s+page|\s+form)?|blog|faq|portfolio|gallery|checkout|product\s+pages?)[^.!?\n]*/i
  );
  if (pageListQuote) {
    const mentionsMultiplePages =
      /\b\d+\s+pages?\b/i.test(pageListQuote) ||
      (pageListQuote.match(/\b(home|about|services?|pricing|contact|blog|faq|portfolio|gallery|checkout|product)\b/gi) || []).length >= 2;

    if (mentionsMultiplePages) {
      addConfirmedItem(requirements, seenTitles, {
        title: 'Specified site pages / sections',
        category: 'Deliverable',
        quote: pageListQuote,
        rationale: 'Client explicitly named specific pages or sections to include.',
        briefField: 'scope',
      });
    }
  }

  // Deliverables: website, landing page, mobile app, redesign, dashboard, store
  const deliverableRules = [
    {
      pattern: /[^.!?\n]*\b(e-commerce\s+(?:site|store|website)|online\s+store|web\s+store)\b[^.!?\n]*/i,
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
      rationale: 'Request clearly identifies a redesign rather than greenfield build.',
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
      pattern: /[^.!?\n]*\b(stripe|paypal|payment\s+(?:gateway|integration|processing)|checkout)\b[^.!?\n]*/i,
      title: 'Payment / checkout integration',
      category: 'Feature',
      rationale: 'Explicit payment capability named in the request.',
      briefField: 'features',
    },
    {
      pattern: /[^.!?\n]*\b(cms|wordpress|webflow|shopify|next\.?js|react|framer)\b[^.!?\n]*/i,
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
  ];

  for (const rule of deliverableRules) {
    const quote = findQuote(text, rule.pattern);
    if (quote) {
      addConfirmedItem(requirements, seenTitles, {
        title: rule.title,
        category: rule.category,
        quote,
        rationale: rule.rationale,
        briefField: rule.briefField,
      });
    }
  }

  // Fallback core deliverable if none of the specific deliverable patterns matched
  if (!requirements.some((r) => r.briefField === 'overview')) {
    const coreQuote = findQuote(text, /[^.!?\n]*\b(website|web\s+app|app|platform|portal|site)\b[^.!?\n]*/i);
    if (coreQuote) {
      addConfirmedItem(requirements, seenTitles, {
        title: 'Primary digital deliverable requested',
        category: 'Deliverable',
        quote: coreQuote,
        rationale: 'Base deliverable type stated in the client request.',
        briefField: 'overview',
      });
    }
  }

  // Explicit Dates / Deadlines
  const dateQuote = findQuote(
    text,
    /[^.!?\n]*\b((?:by|before|on|deadline[:\s]+)\s*(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+\d{1,2}(?:,?\s+\d{4})?|\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?|\d+\s+(?:weeks?|days?|months?)\s*(?:timeline|delivery|from\s+now)?|end\s+of\s+(?:this\s+month|next\s+month|q[1-4]|the\s+month|the\s+week))\b[^.!?\n]*/i
  );
  if (dateQuote) {
    addConfirmedItem(requirements, seenTitles, {
      title: 'Target timeline / deadline stated',
      category: 'Date',
      quote: dateQuote,
      rationale: 'Explicit date or concrete duration provided in the request.',
      briefField: 'timeline',
    });
  }

  // Explicit Budget
  const budgetQuote = findQuote(
    text,
    /[^.!?\n]*(?:\$\s?\d[\d,.]*(?:\s?[-–to]+\s?\$?\d[\d,.]*)?|₹\s?\d[\d,.]*|€\s?\d[\d,.]*|budget\s+(?:is|of|around|under|up\s+to)\s+[\$₹€]?\d[\d,.kK]*)[^.!?\n]*/i
  );
  if (budgetQuote) {
    addConfirmedItem(requirements, seenTitles, {
      title: 'Budget range stated',
      category: 'Constraint',
      quote: budgetQuote,
      rationale: 'Client shared explicit budget guidance.',
      briefField: 'constraints',
    });
  }

  // Explicit Content / Responsibilities
  const contentOwnerQuote = findQuote(
    text,
    /[^.!?\n]*\b((?:we|i|our\s+team)\s+(?:will|can)\s+(?:provide|supply|send|share|write)\s+(?:all\s+)?(?:the\s+)?(?:product\s+|website\s+|final\s+)?(?:copy|content|text|photos?|photography|images?|logo|branding|brand\s+assets?)|you\s+(?:will\s+)?(?:need\s+to\s+)?(?:write|create|handle)\s+(?:all\s+)?(?:the\s+)?(?:product\s+|website\s+)?(?:copy|content|images?|logo))\b[^.!?\n]*/i
  );
  if (contentOwnerQuote) {
    addConfirmedItem(requirements, seenTitles, {
      title: 'Content & asset responsibility stated',
      category: 'Responsibility',
      quote: contentOwnerQuote,
      rationale: 'Ownership for copy, imagery, or brand assets is explicitly noted.',
      briefField: 'contentOwner',
    });
  }

  // Explicit Audience
  const audienceQuote = findQuote(
    text,
    /[^.!?\n]*\b(?:for|targeting|built\s+for|aimed\s+at)\s+(?:our\s+|local\s+|new\s+|specialty\s+)?(?:b2b|b2c|small\s+business|local\s+customers?|coffee\s+customers?|customers?|patients?|students?|parents?|founders?|enterprise|startups?|dental|fitness|restaurant|clients?)\b[^.!?\n]*/i
  );
  if (audienceQuote) {
    addConfirmedItem(requirements, seenTitles, {
      title: 'Target audience mentioned',
      category: 'Content',
      quote: audienceQuote,
      rationale: 'Request explicitly indicates who the product or site serves.',
      briefField: 'audience',
    });
  }

  // Explicit Definition of Done / Launch Criteria
  const dodQuote = findQuote(
    text,
    /[^.!?\n]*\b(ready\s+when|complete\s+when|definition\s+of\s+done|accepted\s+once|handoff\s+includes|sign[- ]off\s+after|deployed\s+to\s+(?:vercel|netlify|aws|production|our\s+domain))\b[^.!?\n]*/i
  );
  if (dodQuote) {
    addConfirmedItem(requirements, seenTitles, {
      title: 'Acceptance or handoff criteria stated',
      category: 'Definition of Done',
      quote: dodQuote,
      rationale: 'Client specified a launch, handoff, or completion condition.',
      briefField: 'definitionOfDone',
    });
  }

  // 2. Ambiguity / Vague-Term Detection
  const unclearQuestions = [];
  for (const entry of VAGUE_TERMS_GLOSSARY) {
    const regex = new RegExp(`\\b${entry.term.trim()}\\b`, 'i');
    const match = text.match(regex);
    if (!match) continue;

    const exactWord = match[0];
    const reqId = createId('req');
    requirements.push({
      id: reqId,
      status: 'unclear',
      title: `Vague wording: "${exactWord}"`,
      category: entry.category,
      quote: exactWord,
      rationale: entry.reason,
      briefField: null,
    });

    unclearQuestions.push({
      id: createId('q'),
      linkedRequirementId: reqId,
      priority: entry.priority,
      question: entry.question,
      reason: `Triggered by vague term "${exactWord}".`,
      answer: '',
      includeInMessage: true,
    });
  }

  // 3. Missing Information Detection
  const missingChecks = [
    {
      condition: !requirements.some((r) => r.briefField === 'scope'),
      title: 'Exact page count & site map',
      category: 'Deliverable',
      rationale: 'No specific list of pages or screens is confirmed.',
      priority: 'high',
      question: 'Exactly which pages or screens need to be designed and built for this first version?',
      briefField: 'scope',
    },
    {
      condition: !requirements.some((r) => r.briefField === 'timeline'),
      title: 'Concrete deadline or launch date',
      category: 'Date',
      rationale: 'No calendar launch date, milestone dates, or turnaround window is provided.',
      priority: 'high',
      question: 'What is your target launch date, and are there any intermediate review milestones?',
      briefField: 'timeline',
    },
    {
      condition: !requirements.some((r) => r.briefField === 'contentOwner'),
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
      condition: !requirements.some((r) => r.briefField === 'definitionOfDone'),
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
      condition: !lower.includes('hosting') && !lower.includes('domain') && !lower.includes('vercel') && !lower.includes('netlify') && !lower.includes('shopify'),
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

  const missingQuestions = [];
  for (const check of missingChecks) {
    if (!check.condition) continue;
    const reqId = createId('req');
    requirements.push({
      id: reqId,
      status: 'missing',
      title: check.title,
      category: check.category,
      quote: null,
      rationale: check.rationale,
      briefField: check.briefField,
    });

    // Avoid duplicate timeline/pages questions if an unclear term already asked essentially the same thing
    const overlapsDate =
      check.briefField === 'timeline' &&
      unclearQuestions.some((q) => q.question.toLowerCase().includes('deadline') || q.question.toLowerCase().includes('launch date'));
    const overlapsScope =
      check.briefField === 'scope' &&
      unclearQuestions.some((q) => q.question.toLowerCase().includes('exact pages'));

    if (!overlapsDate && !overlapsScope) {
      missingQuestions.push({
        id: createId('q'),
        linkedRequirementId: reqId,
        priority: check.priority,
        question: check.question,
        reason: `Missing decision: ${check.title}.`,
        answer: '',
        includeInMessage: check.priority !== 'low',
      });
    }
  }

  // Deduplicate & cap to a concise, prioritised list (max 8 questions by default)
  const rankMap = { high: 1, medium: 2, low: 3 };
  const questions = [...missingQuestions, ...unclearQuestions]
    .sort((a, b) => rankMap[a.priority] - rankMap[b.priority])
    .slice(0, 8);

  // 4. Generate strictly confirmed Brief (unresolved fields => "To be confirmed")
  const joinConfirmedByField = (field) => {
    const items = requirements.filter((r) => r.status === 'confirmed' && r.briefField === field);
    if (!items.length) return 'To be confirmed';
    return items.map((i) => `${i.title}: "${i.quote}"`).join('\n');
  };

  const brief = {
    overview: joinConfirmedByField('overview'),
    objectives: 'To be confirmed',
    audience: joinConfirmedByField('audience'),
    scope: joinConfirmedByField('scope'),
    features: joinConfirmedByField('features'),
    contentOwner: joinConfirmedByField('contentOwner'),
    timeline: joinConfirmedByField('timeline'),
    constraints: joinConfirmedByField('constraints'),
    definitionOfDone: joinConfirmedByField('definitionOfDone'),
  };

  // 5. Generate Deliverables Checklist from confirmed + unresolved items
  const checklist = [];
  const confirmedDeliverables = requirements.filter(
    (r) =>
      r.status === 'confirmed' &&
      ['Deliverable', 'Feature', 'Technical', 'Definition of Done'].includes(r.category)
  );
  for (const item of confirmedDeliverables) {
    checklist.push({
      id: createId('chk'),
      text: item.title,
      confirmed: true,
      completed: false,
      linkedRequirementId: item.id,
    });
  }

  const keyMissing = requirements.filter(
    (r) => r.status === 'missing' && ['scope', 'contentOwner', 'timeline', 'definitionOfDone'].includes(r.briefField)
  );
  for (const item of keyMissing) {
    checklist.push({
      id: createId('chk'),
      text: `Confirm ${item.title.toLowerCase()}`,
      confirmed: false,
      completed: false,
      linkedRequirementId: item.id,
    });
  }

  const now = new Date().toISOString();
  return {
    id: createId('proj'),
    title: title?.trim() || inferProjectTitle(text),
    clientName: clientName?.trim() || '',
    inputType,
    fileName,
    sourceText: text,
    status: questions.length > 0 ? 'awaiting_client' : 'ready',
    createdAt: now,
    updatedAt: now,
    requirements,
    questions,
    brief,
    checklist,
    analysisSource: 'mock-local-engine',
  };
}
