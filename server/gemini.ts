import { GoogleGenAI } from '@google/genai';
import {
  BRIEF_FIELDS,
  buildAnalysisPrompt,
  buildProjectFromAiPayload,
  parseJsonPayload,
  type AiAnalysisInput,
} from './analysisShared.ts';

const DEFAULT_MODEL_ID = 'gemini-3.5-flash-lite';

export function getActiveGeminiModel(): string {
  const configured = process.env.GEMINI_MODEL?.trim();
  return configured || DEFAULT_MODEL_ID;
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
  return new GoogleGenAI({ apiKey });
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

export type AnalysisInput = AiAnalysisInput;

export async function analyzeRequestWithGemini(input: AnalysisInput) {
  const ai = getAiClient();
  const { sourceText, templateId, userPrompt } = buildAnalysisPrompt(input);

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

  const parsed = parseJsonPayload(rawText, 'Gemini');
  return buildProjectFromAiPayload(parsed, input, sourceText, templateId, modelId);
}
