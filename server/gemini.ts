import { GoogleGenAI } from '@google/genai';
import crypto from 'node:crypto';

const DEFAULT_MODEL_ID = 'gemini-helium';

export function getActiveGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_MODEL_ID;
}

const VALID_STATUSES = new Set(['confirmed', 'unclear', 'conflicting', 'missing']);
const VALID_CATEGORIES = new Set([
  'Deliverable',
  'Feature',
  'Constraint',
  'Date',
  'Responsibility',
  'Content',
  'Technical',
  'Definition of Done',
]);
const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);
const BRIEF_FIELDS = [
  'overview',
  'objectives',
  'audience',
  'scope',
  'features',
  'contentOwner',
  'timeline',
  'constraints',
  'definitionOfDone',
] as const;

type BriefField = (typeof BRIEF_FIELDS)[number];
const VALID_BRIEF_FIELDS = new Set<string>(BRIEF_FIELDS);

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets and try again.'
    ) as Error & { status?: number };
    err.status = 503;
    throw err;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

const ANALYSIS_RESPONSE_SCHEMA = {
  type: 'object',
  properties: {
    inferredTitle: {
      type: 'string',
      description: 'Concise 3-6 word project title derived strictly from the request.',
    },
    requirements: {
      type: 'array',
      description: 'All extracted requirements grouped by confirmed, unclear, conflicting, and missing.',
      items: {
        type: 'object',
        properties: {
          status: {
            type: 'string',
            enum: ['confirmed', 'unclear', 'conflicting', 'missing'],
          },
          title: {
            type: 'string',
            description: 'Short, plain-English label for this point.',
          },
          category: {
            type: 'string',
            enum: [
              'Deliverable',
              'Feature',
              'Constraint',
              'Date',
              'Responsibility',
              'Content',
              'Technical',
              'Definition of Done',
            ],
          },
          quote: {
            type: 'string',
            description:
              'EXACT verbatim substring copied character-for-character from the client request. Empty string for missing items.',
          },
          conflictQuote: {
            type: 'string',
            description:
              'For conflicting items ONLY: the second EXACT verbatim substring from the client request that contradicts quote. Empty string otherwise.',
          },
          rationale: {
            type: 'string',
            description:
              'Concise explanation of why this is confirmed, why the wording is vague, why the two quotes contradict, or why the missing decision matters.',
          },
          briefField: {
            type: 'string',
            enum: [
              'overview',
              'objectives',
              'audience',
              'scope',
              'features',
              'contentOwner',
              'timeline',
              'constraints',
              'definitionOfDone',
              'none',
            ],
          },
          suggestedQuestion: {
            type: 'string',
            description:
              'For unclear, conflicting, or missing items: a short, polite, concrete question to ask the client. Empty string for confirmed items.',
          },
          priority: {
            type: 'string',
            enum: ['high', 'medium', 'low'],
          },
        },
        required: [
          'status',
          'title',
          'category',
          'quote',
          'conflictQuote',
          'rationale',
          'briefField',
          'suggestedQuestion',
          'priority',
        ],
      },
    },
    brief: {
      type: 'object',
      description:
        'Draft brief built STRICTLY from confirmed details. Unresolved or missing fields MUST be exactly "To be confirmed".',
      properties: {
        overview: { type: 'string' },
        objectives: { type: 'string' },
        audience: { type: 'string' },
        scope: { type: 'string' },
        features: { type: 'string' },
        contentOwner: { type: 'string' },
        timeline: { type: 'string' },
        constraints: { type: 'string' },
        definitionOfDone: { type: 'string' },
      },
      required: [...BRIEF_FIELDS],
    },
    checklist: {
      type: 'array',
      description: 'Actionable deliverables checklist items separating confirmed deliverables from items requiring confirmation.',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          confirmed: { type: 'boolean' },
        },
        required: ['text', 'confirmed'],
      },
    },
  },
  required: ['inferredTitle', 'requirements', 'brief', 'checklist'],
};

const SYSTEM_INSTRUCTION = `You are BriefReady, a disciplined project-requirements analyst that helps freelancers and small teams clarify raw client requests BEFORE work begins.

Core rule (never violate): NEVER silently turn an assumption into a confirmed requirement.

Your job:
1. Extract explicit deliverables, pages, features, constraints, budget, dates/deadlines, target audience, tech stack, content/asset responsibilities, and definition of done. Label these "confirmed".
2. Flag vague, subjective, or unmeasurable wording (for example: "modern", "attractive", "simple", "clean", "quickly", "ASAP", "affordable", "fast", "user-friendly", "scalable", "like X"). Label these "unclear".
3. Carefully detect contradictions / conflicting statements INSIDE the request (for example: "minimal 1-page site" AND "full e-commerce store with blog and member portal", or "launch in 2 days" AND "custom checkout from scratch", or "no backend needed" AND "user accounts and payment webhooks", or conflicting dates/budgets). Label these "conflicting" and populate BOTH "quote" and "conflictQuote" with the two exact contradicting verbatim phrases from the request.
4. Identify important missing project decisions not settled by the request (such as page count/sitemap, concrete deadline, budget range, payment gateway/shipping if e-commerce, content/copy ownership, hosting/domain ownership, and definition of done/acceptance criteria). Label these "missing" with empty quote "".
5. Verbatim quote rule: Every non-empty "quote" and "conflictQuote" MUST be an exact substring that appears verbatim in the user's client request (same words, same punctuation). Do not paraphrase inside quote fields.
6. Draft brief rule: For each field in "brief", include ONLY explicitly confirmed facts from the request. If a field is missing, vague, or conflicting without resolution, set that field to EXACTLY "To be confirmed". Never invent page counts, budgets, deadlines, gateways, or tech stacks.
7. Questions: Produce short, polite, concrete client questions for unclear, conflicting, and missing items (prioritize conflicting and scope-blocking decisions as "high"). Keep them practical and ready to send verbatim.
8. Checklist: Create concise deliverables items marked confirmed=true only for explicitly stated deliverables/features, and confirmed=false for key decisions that still need confirmation (prefix unconfirmed ones with "Confirm ...").`;

function verifyVerbatimQuote(sourceText: string, candidate: unknown): string | null {
  if (typeof candidate !== 'string') return null;
  const trimmed = candidate.trim().replace(/^["“]|["”]$/g, '').trim();
  if (trimmed.length < 2) return null;
  const idx = sourceText.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return null;
  // Return the exact casing/slice from the source text so highlighting is always accurate
  return sourceText.slice(idx, idx + trimmed.length);
}

function normalizeBriefField(val: unknown): string {
  if (typeof val !== 'string') return 'To be confirmed';
  const trimmed = val.trim();
  if (!trimmed) return 'To be confirmed';
  return trimmed;
}

export interface AnalysisInput {
  sourceText: string;
  title?: string;
  clientName?: string;
  inputType?: 'text' | 'pdf' | 'docx';
  fileName?: string | null;
}

export async function analyzeRequestWithGemini(input: AnalysisInput) {
  const ai = getAiClient();
  const sourceText = input.sourceText.trim();

  const userPrompt = [
    input.title?.trim() ? `Project title hint: ${input.title.trim()}` : null,
    input.clientName?.trim() ? `Client name: ${input.clientName.trim()}` : null,
    `Analyze the following raw client project request. Return structured JSON following the schema.`,
    ``,
    `--- CLIENT REQUEST START ---`,
    sourceText,
    `--- CLIENT REQUEST END ---`,
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  const modelId = getActiveGeminiModel();
  let interaction;
  try {
    interaction = await ai.interactions.create({
      model: modelId,
      input: userPrompt,
      system_instruction: SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: ANALYSIS_RESPONSE_SCHEMA,
      },
      store: false,
    });
  } catch (err: unknown) {
    const raw = err as { status?: number; message?: string; code?: string };
    const status = typeof raw?.status === 'number' ? raw.status : 502;
    const message = raw?.message || 'Upstream Gemini API request failed.';

    if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(message)) {
      const wrapped = new Error(
        'Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.'
      ) as Error & { status?: number };
      wrapped.status = status === 403 ? 403 : 400;
      throw wrapped;
    }
    if (status === 429 || /RESOURCE_EXHAUSTED/i.test(message)) {
      const wrapped = new Error(
        'Gemini API quota limit reached. Please wait a moment or check your billing tier in Settings > Secrets.'
      ) as Error & { status?: number };
      wrapped.status = 429;
      throw wrapped;
    }

    const wrapped = new Error(`AI analysis failed: ${message}`) as Error & { status?: number };
    wrapped.status = status >= 400 && status < 600 ? status : 502;
    throw wrapped;
  }

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    const err = new Error('Gemini returned an empty response. Please try analyzing again.') as Error & {
      status?: number;
    };
    err.status = 502;
    throw err;
  }

  let parsed: Record<string, unknown>;
  try {
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    parsed = JSON.parse(cleaned);
  } catch {
    const err = new Error('Gemini returned an unreadable format. Please retry the analysis.') as Error & {
      status?: number;
    };
    err.status = 502;
    throw err;
  }

  const rawReqs = Array.isArray(parsed.requirements) ? parsed.requirements : [];
  const requirements = [];
  const questions = [];

  for (const item of rawReqs.slice(0, 40)) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const status = VALID_STATUSES.has(String(r.status)) ? String(r.status) : 'missing';
    const category = VALID_CATEGORIES.has(String(r.category)) ? String(r.category) : 'Feature';
    const title = typeof r.title === 'string' && r.title.trim() ? r.title.trim().slice(0, 140) : 'Untitled requirement';
    const rationale = typeof r.rationale === 'string' ? r.rationale.trim().slice(0, 500) : '';
    const briefField =
      typeof r.briefField === 'string' && VALID_BRIEF_FIELDS.has(r.briefField)
        ? (r.briefField as BriefField)
        : null;

    const quote = status === 'missing' ? null : verifyVerbatimQuote(sourceText, r.quote);
    const conflictQuote =
      status === 'conflicting' ? verifyVerbatimQuote(sourceText, r.conflictQuote) : null;

    const reqId = makeId('req');
    requirements.push({
      id: reqId,
      status,
      title,
      category,
      quote,
      conflictQuote,
      rationale,
      briefField,
    });

    const suggestedQ = typeof r.suggestedQuestion === 'string' ? r.suggestedQuestion.trim() : '';
    if (status !== 'confirmed' && suggestedQ.length > 5) {
      const priority = VALID_PRIORITIES.has(String(r.priority))
        ? String(r.priority)
        : status === 'conflicting'
        ? 'high'
        : 'medium';
      const reasonPrefix =
        status === 'conflicting'
          ? 'Conflicting requirement: '
          : status === 'unclear'
          ? 'Vague wording: '
          : 'Missing decision: ';

      questions.push({
        id: makeId('q'),
        linkedRequirementId: reqId,
        priority,
        question: suggestedQ.slice(0, 320),
        reason: `${reasonPrefix}${title}.`,
        answer: '',
        includeInMessage: priority !== 'low' || status === 'conflicting',
      });
    }
  }

  // Sort questions: high (conflicts first) -> medium -> low, cap at 10 concise items
  const rankMap: Record<string, number> = { high: 1, medium: 2, low: 3 };
  questions.sort((a, b) => (rankMap[a.priority] || 9) - (rankMap[b.priority] || 9));
  const finalQuestions = questions.slice(0, 10);

  const rawBrief = (parsed.brief && typeof parsed.brief === 'object' ? parsed.brief : {}) as Record<
    string,
    unknown
  >;
  const brief: Record<BriefField, string> = {
    overview: normalizeBriefField(rawBrief.overview),
    objectives: normalizeBriefField(rawBrief.objectives),
    audience: normalizeBriefField(rawBrief.audience),
    scope: normalizeBriefField(rawBrief.scope),
    features: normalizeBriefField(rawBrief.features),
    contentOwner: normalizeBriefField(rawBrief.contentOwner),
    timeline: normalizeBriefField(rawBrief.timeline),
    constraints: normalizeBriefField(rawBrief.constraints),
    definitionOfDone: normalizeBriefField(rawBrief.definitionOfDone),
  };

  const rawChecklist = Array.isArray(parsed.checklist) ? parsed.checklist : [];
  const checklist = rawChecklist
    .slice(0, 30)
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const c = entry as Record<string, unknown>;
      const text = typeof c.text === 'string' ? c.text.trim().slice(0, 200) : '';
      if (!text) return null;
      return {
        id: makeId('chk'),
        text,
        confirmed: Boolean(c.confirmed),
        completed: false,
        linkedRequirementId: null,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);

  const inferredTitle =
    typeof parsed.inferredTitle === 'string' && parsed.inferredTitle.trim()
      ? parsed.inferredTitle.trim().slice(0, 80)
      : 'Project Brief Review';

  const now = new Date().toISOString();
  const hasUnresolved =
    finalQuestions.length > 0 || requirements.some((r) => r.status === 'conflicting');

  return {
    id: makeId('proj'),
    title: input.title?.trim() || inferredTitle,
    clientName: input.clientName?.trim() || '',
    inputType: input.inputType === 'pdf' || input.inputType === 'docx' ? input.inputType : 'text',
    fileName: input.fileName ? String(input.fileName).slice(0, 180) : null,
    sourceText,
    status: hasUnresolved ? 'awaiting_client' : 'ready',
    createdAt: now,
    updatedAt: now,
    requirements,
    questions: finalQuestions,
    brief,
    checklist,
    analysisSource: modelId,
  };
}
