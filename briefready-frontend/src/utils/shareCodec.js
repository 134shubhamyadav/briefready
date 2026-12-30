/**
 * Encodes/decodes open clarification questions into a self-contained URL hash fragment.
 * Data stays strictly inside the URL fragment (#data=...) — never sent to a server or database.
 */
function toBase64Url(str) {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(b64) {
  const padded = b64.replace(/-/g, '+').replace(/_/g, '/');
  const mod = padded.length % 4;
  const full = mod ? padded + '='.repeat(4 - mod) : padded;
  const binary = atob(full);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export function buildShareClarificationUrl(project, origin = window.location.origin) {
  const openQuestions = (project.questions || [])
    .filter((q) => q.includeInMessage !== false && !q.answer?.trim())
    .slice(0, 12)
    .map((q) => ({
      id: q.id,
      priority: q.priority || 'medium',
      question: String(q.question || '').slice(0, 320),
    }));

  const payload = {
    v: 1,
    t: String(project.title || 'Project Brief').slice(0, 100),
    c: String(project.clientName || '').slice(0, 80),
    q: openQuestions,
  };

  return `${origin}/share#data=${toBase64Url(JSON.stringify(payload))}`;
}

export function parseShareClarificationHash(hash = '') {
  try {
    const cleaned = hash.startsWith('#') ? hash.slice(1) : hash;
    const params = new URLSearchParams(cleaned);
    const data = params.get('data');
    if (!data) return null;
    const parsed = JSON.parse(fromBase64Url(data));
    if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.q)) return null;
    return {
      title: typeof parsed.t === 'string' ? parsed.t : 'Project Brief',
      clientName: typeof parsed.c === 'string' ? parsed.c : '',
      questions: parsed.q
        .filter((item) => item && typeof item.question === 'string')
        .slice(0, 15)
        .map((item, idx) => ({
          id: typeof item.id === 'string' ? item.id : `q_${idx + 1}`,
          priority: item.priority === 'high' || item.priority === 'low' ? item.priority : 'medium',
          question: item.question,
        })),
    };
  } catch {
    return null;
  }
}
