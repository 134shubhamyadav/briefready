/**
 * Splits source text into plain and highlighted segments based on verbatim quotes
 * attached to requirements (confirmed, unclear, or conflicting).
 * - Matches whole words for single-word terms (so "fast" never slices inside "breakfast").
 * - Resolves overlaps by priority (active > conflicting > unclear > confirmed), then shorter
 *   targeted phrase over enclosing sentence so vague terms inside confirmed sentences stay visible.
 */
function findQuoteRange(sourceText, lowerText, rawQuote) {
  if (!rawQuote) return null;
  const trimmed = rawQuote.trim();
  if (trimmed.length < 2) return null;

  const isSingleWord = /^[a-z0-9-]+$/i.test(trimmed);
  if (isSingleWord) {
    const escaped = trimmed.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'i');
    const match = sourceText.match(regex);
    if (!match || match.index === undefined) return null;
    return { start: match.index, end: match.index + match[0].length };
  }

  const index = lowerText.indexOf(trimmed.toLowerCase());
  if (index === -1) return null;
  return { start: index, end: index + trimmed.length };
}

export function buildHighlightedSegments(text, requirements = [], activeRequirementId = null) {
  if (!text) return [];

  const matches = [];
  const lowerText = text.toLowerCase();

  const pushQuoteMatch = (req, rawQuote, isSecondary = false) => {
    const range = findQuoteRange(text, lowerText, rawQuote);
    if (!range) return;

    matches.push({
      start: range.start,
      end: range.end,
      id: req.id,
      status: req.status,
      label: isSecondary ? `${req.title} (contradicts earlier phrase)` : req.title,
      isActive: req.id === activeRequirementId,
    });
  };

  for (const req of requirements) {
    if (req.status !== 'confirmed' && req.status !== 'unclear' && req.status !== 'conflicting') {
      continue;
    }
    pushQuoteMatch(req, req.quote, false);
    if (req.status === 'conflicting' && req.conflictQuote) {
      pushQuoteMatch(req, req.conflictQuote, true);
    }
  }

  if (!matches.length) {
    return [{ type: 'text', text }];
  }

  const priorityRank = { conflicting: 3, unclear: 2, confirmed: 1 };

  // Prioritize active > higher urgency > shorter specific phrase > earlier start
  matches.sort((a, b) => {
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    if (priorityRank[a.status] !== priorityRank[b.status]) {
      return (priorityRank[b.status] || 0) - (priorityRank[a.status] || 0);
    }
    const lenDiff = (a.end - a.start) - (b.end - b.start);
    if (lenDiff !== 0) return lenDiff;
    return a.start - b.start;
  });

  // Greedily pick non-overlapping intervals
  const resolved = [];
  for (const match of matches) {
    const overlaps = resolved.some((kept) => match.start < kept.end && match.end > kept.start);
    if (!overlaps) {
      resolved.push(match);
    }
  }

  resolved.sort((a, b) => a.start - b.start);

  const segments = [];
  let cursor = 0;

  for (const match of resolved) {
    if (match.start > cursor) {
      segments.push({
        type: 'text',
        text: text.slice(cursor, match.start),
      });
    }
    segments.push({
      type: 'highlight',
      text: text.slice(match.start, match.end),
      id: match.id,
      status: match.status,
      label: match.label,
      isActive: match.isActive,
    });
    cursor = match.end;
  }

  if (cursor < text.length) {
    segments.push({
      type: 'text',
      text: text.slice(cursor),
    });
  }

  return segments;
}
