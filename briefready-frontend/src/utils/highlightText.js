/**
 * Splits source text into plain and highlighted segments based on verbatim quotes
 * attached to requirements (confirmed or unclear). Handles overlapping ranges cleanly
 * by preferring the active requirement, then unclear, then confirmed.
 */
export function buildHighlightedSegments(text, requirements = [], activeRequirementId = null) {
  if (!text) return [];

  const matches = [];
  const lowerText = text.toLowerCase();

  for (const req of requirements) {
    if (!req.quote || (req.status !== 'confirmed' && req.status !== 'unclear')) continue;
    const needle = req.quote.trim().toLowerCase();
    if (needle.length < 2) continue;

    const index = lowerText.indexOf(needle);
    if (index === -1) continue;

    matches.push({
      start: index,
      end: index + needle.length,
      id: req.id,
      status: req.status,
      label: req.title,
      isActive: req.id === activeRequirementId,
    });
  }

  if (!matches.length) {
    return [{ type: 'text', text }];
  }

  // Sort: active first, then earlier start, then longer match
  matches.sort((a, b) => {
    if (a.start !== b.start) return a.start - b.start;
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    return b.end - a.end;
  });

  // Resolve overlaps so segments remain strictly sequential
  const resolved = [];
  for (const match of matches) {
    const prev = resolved[resolved.length - 1];
    if (!prev || match.start >= prev.end) {
      resolved.push(match);
    } else if (match.isActive && !prev.isActive) {
      // Replace overlapped non-active match with active match
      resolved[resolved.length - 1] = match;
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
