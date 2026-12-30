import { GoogleGenAI } from '@google/genai';
import { callGroqJson } from './groq.ts';
import { getActiveGeminiModel } from './gemini.ts';
import { buildTfIdfSimilarityMatrix } from './ml/classifier.ts';

export interface OpenQuestionInput {
  id: string;
  question: string;
  reason?: string;
}

export interface MatchedAnswer {
  questionId: string;
  answer: string;
  confidence: 'high' | 'medium' | 'low';
  method: 'numbered' | 'tfidf' | 'ai';
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'have', 'will', 'would', 'could', 'should',
  'what', 'which', 'when', 'where', 'your', 'you', 'are', 'our', 'can', 'need', 'needs', 'about',
  'into', 'please', 'share', 'confirm', 'exact', 'specific', 'any', 'also', 'there', 'they', 'them',
  'been', 'like', 'how', 'who', 'all', 'not', 'but', 'does', 'more', 'some', 'much', 'very',
]);

function extractKeywords(text: string): Set<string> {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .map((w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w))
    .filter((w) => w.length >= 3 && !STOP_WORDS.has(w));
  return new Set(words);
}

/**
 * Free, zero-key rule-based matcher for client reply emails / WhatsApp replies.
 * Handles:
 *  - Numbered replies ("1. ...", "2) ...", "Q1: ...")
 *  - Bullet / line-by-line replies matching question keywords
 */
export function matchRepliesWithRules(
  replyText: string,
  questions: OpenQuestionInput[]
): MatchedAnswer[] {
  const text = replyText.trim();
  if (!text || !questions.length) return [];

  // 1. Try numbered format: "1. Answer" or "1) Answer" or "Q1: Answer"
  const numberedRegex = /(?:^|\n)\s*(?:Q?\s*(\d{1,2})\s*[.):\-]\s*)([^\n]+(?:\n(?!\s*(?:Q?\s*\d{1,2}\s*[.):\-]))[^\n]+)*)/gi;
  const numberedMap = new Map<number, string>();
  let match: RegExpExecArray | null;
  while ((match = numberedRegex.exec(text)) !== null) {
    const idx = Number(match[1]);
    const body = match[2].replace(/\s+/g, ' ').trim();
    if (idx >= 1 && idx <= questions.length && body.length >= 2) {
      numberedMap.set(idx - 1, body.slice(0, 600));
    }
  }

  if (numberedMap.size > 0) {
    const matches: MatchedAnswer[] = [];
    for (const [idx, answer] of numberedMap.entries()) {
      matches.push({
        questionId: questions[idx].id,
        answer,
        confidence: 'high',
        method: 'numbered',
      });
    }
    return matches;
  }

  // 2. Fallback: Split reply into segments and rank via TF-IDF cosine similarity + domain boosts
  const segments = text
    .split(/\n{1,}|(?<=[.!?])\s+/)
    .map((s) => s.replace(/^[-*•]\s*/, '').trim())
    .filter((s) => s.length >= 4);

  if (segments.length === 0) return [];

  const qTexts = questions.map((q) => `${q.question} ${q.reason || ''}`.trim());
  const simMatrix = buildTfIdfSimilarityMatrix(qTexts, segments);

  const usedSegments = new Set<number>();
  const results: MatchedAnswer[] = [];

  questions.forEach((q, qIdx) => {
    const qKeys = extractKeywords(qTexts[qIdx]);
    let bestIdx = -1;
    let bestScore = 0;

    segments.forEach((seg, segIdx) => {
      if (usedSegments.has(segIdx)) return;
      const cosine = simMatrix[qIdx]?.[segIdx] || 0;
      const segKeys = extractKeywords(seg);
      let overlap = 0;
      for (const k of qKeys) {
        if (segKeys.has(k)) overlap += 1;
      }
      // Combine TF-IDF cosine similarity with explicit domain cues
      let score = cosine * 3.5 + overlap * 0.45;
      if (
        /\b(date|deadline|launch|timeline|week|month)\b/i.test(q.question) &&
        /\b(\d{1,2}[/-]\d{1,2}|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec|week|month|day)\b/i.test(seg)
      ) {
        score += 1.4;
      }
      if (
        /\b(budget|cost|price|range)\b/i.test(q.question) &&
        /[$₹€£]\s?\d|\d+\s*(usd|inr|eur|gbp|k)\b/i.test(seg)
      ) {
        score += 1.5;
      }
      if (
        /\b(who|owner|provide|supply|copy|assets?|host|domain)\b/i.test(q.question) &&
        /\b(we will|our team|i will|client|agency|you handle|we handle|in-house)\b/i.test(seg)
      ) {
        score += 1.1;
      }
      if (
        /\b(payment|gateway|pay|checkout|currenc|billing)\b/i.test(q.question) &&
        /\b(stripe|razorpay|paypal|cod|upi|card|payment|payments|gateway|checkout)\b/i.test(seg)
      ) {
        score += 1.4;
      }
      if (score > bestScore) {
        bestScore = score;
        bestIdx = segIdx;
      }
    });

    if (bestIdx !== -1 && bestScore >= 1.0) {
      usedSegments.add(bestIdx);
      results.push({
        questionId: q.id,
        answer: segments[bestIdx].slice(0, 600),
        confidence: bestScore >= 2.2 ? 'high' : bestScore >= 1.4 ? 'medium' : 'low',
        method: 'tfidf',
      });
    }
  });

  return results;
}

const AI_REPLY_SYSTEM = `You match a client's reply message against a list of open clarification questions.
Return STRICT JSON:
{
  "matches": [
    { "questionId": "exact id", "answer": "concise factual answer copied or cleanly summarized from the reply", "confidence": "high" | "medium" | "low" }
  ]
}
Only include questions that the client reply ACTUALLY answers. Never invent answers.`;

export async function matchRepliesWithAI(
  replyText: string,
  questions: OpenQuestionInput[],
  mode: 'groq' | 'gemini'
): Promise<MatchedAnswer[]> {
  const validIds = new Set(questions.map((q) => q.id));
  const userPrompt = [
    'Open clarification questions:',
    ...questions.map((q, i) => `${i + 1}. [id=${q.id}] ${q.question}`),
    '',
    'Client reply message:',
    '--- START REPLY ---',
    replyText.trim(),
    '--- END REPLY ---',
  ].join('\n');

  let parsed: Record<string, unknown>;
  if (mode === 'groq') {
    parsed = await callGroqJson({ systemPrompt: AI_REPLY_SYSTEM, userPrompt });
  } else {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey) {
      const err = new Error(
        'Smart AI is not configured on the server yet.'
      ) as Error & { status?: number; code?: string };
      err.status = 503;
      err.code = 'AI_KEY_MISSING';
      throw err;
    }
    const ai = new GoogleGenAI({ apiKey });
    const interaction = await ai.interactions.create({
      model: getActiveGeminiModel(),
      input: userPrompt,
      system_instruction: AI_REPLY_SYSTEM,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            matches: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionId: { type: 'string' },
                  answer: { type: 'string' },
                  confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
                },
                required: ['questionId', 'answer', 'confidence'],
              },
            },
          },
          required: ['matches'],
        },
      },
      store: false,
    });
    const raw = interaction.output_text?.trim() || '{}';
    parsed = JSON.parse(raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, ''));
  }

  const rawMatches = Array.isArray(parsed.matches) ? parsed.matches : [];
  return rawMatches
    .map((m): MatchedAnswer | null => {
      if (!m || typeof m !== 'object') return null;
      const obj = m as Record<string, unknown>;
      const qId = String(obj.questionId || '');
      const answer = typeof obj.answer === 'string' ? obj.answer.trim().slice(0, 600) : '';
      if (!validIds.has(qId) || answer.length < 2) return null;
      const conf = obj.confidence === 'high' || obj.confidence === 'medium' || obj.confidence === 'low'
        ? obj.confidence
        : 'medium';
      return { questionId: qId, answer, confidence: conf, method: 'ai' };
    })
    .filter((item): item is MatchedAnswer => item !== null);
}
