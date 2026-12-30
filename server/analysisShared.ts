import crypto from 'node:crypto';
import { normalizeTemplateId, PROJECT_TEMPLATE_META } from './templates.ts';

export const BRIEF_FIELDS = [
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

export type BriefField = (typeof BRIEF_FIELDS)[number];

export const VALID_STATUSES = new Set(['confirmed', 'unclear', 'conflicting', 'missing']);
export const VALID_CATEGORIES = new Set([
  'Deliverable',
  'Feature',
  'Constraint',
  'Date',
  'Responsibility',
  'Content',
  'Technical',
  'Definition of Done',
]);
export const VALID_PRIORITIES = new Set(['high', 'medium', 'low']);
export const VALID_BRIEF_FIELDS = new Set<string>(BRIEF_FIELDS);

const PRIORITY_RANK: Record<string, number> = { high: 1, medium: 2, low: 3 };

export interface AiAnalysisInput {
  sourceText: string;
  title?: string;
  clientName?: string;
  inputType?: string;
  fileName?: string | null;
  templateId?: string;
}

function makeId(prefix: string): string {
  return `${prefix}_${crypto.randomBytes(4).toString('hex')}`;
}

export function verifyVerbatimQuote(sourceText: string, candidate: unknown): string | null {
  if (typeof candidate !== 'string') return null;
  const trimmed = candidate.trim().replace(/^["“]|["”]$/g, '').trim();
  if (trimmed.length < 2) return null;
  const idx = sourceText.toLowerCase().indexOf(trimmed.toLowerCase());
  if (idx === -1) return null;
  // Preserve original casing from the client message so source highlighting matches exactly.
  return sourceText.slice(idx, idx + trimmed.length);
}

export function normalizeBriefField(val: unknown): string {
  if (typeof val !== 'string') return 'To be confirmed';
  const trimmed = val.trim();
  return trimmed || 'To be confirmed';
}

export function buildAnalysisPrompt(input: AiAnalysisInput): {
  sourceText: string;
  templateId: ReturnType<typeof normalizeTemplateId>;
  userPrompt: string;
} {
  const sourceText = input.sourceText.trim();
  const templateId = normalizeTemplateId(input.templateId);
  const templateMeta = PROJECT_TEMPLATE_META[templateId];

  const userPrompt = [
    input.title?.trim() ? `Project title hint: ${input.title.trim()}` : null,
    input.clientName?.trim() ? `Client name: ${input.clientName.trim()}` : null,
    `Project template focus: ${templateMeta.label} (${templateMeta.promptHint})`,
    'Analyze the following raw client project request and return strict JSON.',
    '',
    '--- CLIENT REQUEST START ---',
    sourceText,
    '--- CLIENT REQUEST END ---',
  ]
    .filter((line): line is string => line !== null)
    .join('\n');

  return { sourceText, templateId, userPrompt };
}

export function parseJsonPayload(rawText: string, errorLabel: string): Record<string, unknown> {
  try {
    const cleaned = rawText.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    return JSON.parse(cleaned) as Record<string, unknown>;
  } catch {
    const err = new Error(`${errorLabel} returned an unreadable response. Please retry the analysis.`) as Error & {
      status?: number;
    };
    err.status = 502;
    throw err;
  }
}

export function buildProjectFromAiPayload(
  parsed: Record<string, unknown>,
  input: AiAnalysisInput,
  sourceText: string,
  templateId: ReturnType<typeof normalizeTemplateId>,
  analysisSource: string
) {
  const rawReqs = Array.isArray(parsed.requirements) ? parsed.requirements : [];
  const requirements = [];
  const questions = [];

  for (const item of rawReqs.slice(0, 40)) {
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    const status = VALID_STATUSES.has(String(r.status)) ? String(r.status) : 'missing';
    const category = VALID_CATEGORIES.has(String(r.category)) ? String(r.category) : 'Feature';
    const title =
      typeof r.title === 'string' && r.title.trim() ? r.title.trim().slice(0, 140) : 'Untitled requirement';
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

  questions.sort((a, b) => (PRIORITY_RANK[a.priority] || 9) - (PRIORITY_RANK[b.priority] || 9));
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
    inputType: input.inputType || 'text',
    fileName: input.fileName ? String(input.fileName).slice(0, 180) : null,
    templateId,
    sourceText,
    status: hasUnresolved ? 'awaiting_client' : 'ready',
    archived: false,
    createdAt: now,
    updatedAt: now,
    requirements,
    questions: finalQuestions,
    brief,
    checklist,
    revisions: [],
    analysisSource,
  };
}
