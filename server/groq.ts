import {
  buildAnalysisPrompt,
  buildProjectFromAiPayload,
  parseJsonPayload,
  type AiAnalysisInput,
} from './analysisShared.ts';

const DEFAULT_GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export function getActiveGroqModel(): string {
  return process.env.GROQ_MODEL?.trim() || DEFAULT_GROQ_MODEL;
}

export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY?.trim());
}

const SYSTEM_PROMPT = `You are BriefReady, a disciplined project-requirements analyst that helps freelancers and small teams clarify raw client requests BEFORE work begins.

Core rule: NEVER silently turn an assumption into a confirmed requirement.

Return STRICT JSON matching this exact object shape:
{
  "inferredTitle": "Concise 3-6 word project title",
  "requirements": [
    {
      "status": "confirmed" | "unclear" | "conflicting" | "missing",
      "title": "Short plain-English label",
      "category": "Deliverable" | "Feature" | "Constraint" | "Date" | "Responsibility" | "Content" | "Technical" | "Definition of Done",
      "quote": "EXACT verbatim substring from request (empty string for missing)",
      "conflictQuote": "For conflicting ONLY: second EXACT verbatim substring contradicting quote (empty string otherwise)",
      "rationale": "Concise explanation",
      "briefField": "overview" | "objectives" | "audience" | "scope" | "features" | "contentOwner" | "timeline" | "constraints" | "definitionOfDone" | "none",
      "suggestedQuestion": "Short concrete client question (empty string for confirmed)",
      "priority": "high" | "medium" | "low"
    }
  ],
  "brief": {
    "overview": "Confirmed facts or exactly 'To be confirmed'",
    "objectives": "Confirmed facts or exactly 'To be confirmed'",
    "audience": "Confirmed facts or exactly 'To be confirmed'",
    "scope": "Confirmed facts or exactly 'To be confirmed'",
    "features": "Confirmed facts or exactly 'To be confirmed'",
    "contentOwner": "Confirmed facts or exactly 'To be confirmed'",
    "timeline": "Confirmed facts or exactly 'To be confirmed'",
    "constraints": "Confirmed facts or exactly 'To be confirmed'",
    "definitionOfDone": "Confirmed facts or exactly 'To be confirmed'"
  },
  "checklist": [
    { "text": "Concise deliverable item", "confirmed": true }
  ]
}

Rules:
- Every non-empty quote and conflictQuote MUST appear verbatim inside the client request.
- Detect internal contradictions carefully and mark them "conflicting" with both quote and conflictQuote.
- Flag vague adjectives ("modern", "fast", "simple", "ASAP", "affordable", etc.) as "unclear".
- Unresolved brief fields MUST be EXACTLY "To be confirmed".`;

export interface GroqChatOptions {
  systemPrompt: string;
  userPrompt: string;
}

export async function callGroqJson({ systemPrompt, userPrompt }: GroqChatOptions): Promise<Record<string, unknown>> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    const err = new Error(
      'Free Groq API key is not configured yet. Add GROQ_API_KEY in .env or Settings > Secrets anytime, or run the Built-in Rule Engine right now with no key.'
    ) as Error & { status?: number; code?: string };
    err.status = 503;
    err.code = 'GROQ_KEY_MISSING';
    throw err;
  }

  const model = getActiveGroqModel();
  let response: Response;
  try {
    response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.1,
      }),
      signal: AbortSignal.timeout(40000),
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Network error';
    const wrapped = new Error(`Could not reach Groq API: ${msg}`) as Error & { status?: number };
    wrapped.status = 502;
    throw wrapped;
  }

  if (!response.ok) {
    let apiErrorMsg = `Groq API error (${response.status})`;
    try {
      const errBody = (await response.json()) as { error?: { message?: string } };
      if (errBody?.error?.message) apiErrorMsg = errBody.error.message;
    } catch {
      // Ignore non-JSON upstream error
    }

    if (response.status === 401 || response.status === 403) {
      const wrapped = new Error(
        'Groq API key was rejected. Please verify GROQ_API_KEY in .env or Settings > Secrets.'
      ) as Error & { status?: number };
      wrapped.status = response.status;
      throw wrapped;
    }
    if (response.status === 429) {
      const wrapped = new Error(
        'Groq free-tier rate limit reached. Please wait a moment, or switch to the Built-in Rule Engine or Gemini AI.'
      ) as Error & { status?: number };
      wrapped.status = 429;
      throw wrapped;
    }
    const wrapped = new Error(`Groq analysis failed: ${apiErrorMsg}`) as Error & { status?: number };
    wrapped.status = response.status >= 400 && response.status < 600 ? response.status : 502;
    throw wrapped;
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = data?.choices?.[0]?.message?.content?.trim();
  if (!content) {
    const err = new Error('Groq returned an empty response. Please try again.') as Error & { status?: number };
    err.status = 502;
    throw err;
  }

  return parseJsonPayload(content, 'Groq');
}

export type GroqAnalysisInput = AiAnalysisInput;

export async function analyzeRequestWithGroq(input: GroqAnalysisInput) {
  const { sourceText, templateId, userPrompt } = buildAnalysisPrompt(input);
  const model = getActiveGroqModel();
  const parsed = await callGroqJson({ systemPrompt: SYSTEM_PROMPT, userPrompt });
  return buildProjectFromAiPayload(parsed, input, sourceText, templateId, `groq:${model}`);
}
