import { BRIEF_SECTION_LABELS, PRIORITY_LEVELS } from '../constants/taxonomy';

export function formatShortDate(isoString) {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoString) {
  if (!isoString) return '';
  const diffMs = Date.now() - new Date(isoString).getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;
  return formatShortDate(isoString);
}

export function formatQuestionsForClient(questions = [], projectTitle = 'your project') {
  const included = (Array.isArray(questions) ? questions : [])
    .filter((q) => q.includeInMessage !== false && !q.answer?.trim())
    .sort((a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9));

  if (included.length === 0) {
    return `Hi,\n\nAll key questions for ${projectTitle} have been answered! I'll proceed with the confirmed brief and share the next update shortly.\n\nBest regards,`;
  }

  const lines = included.map((q, idx) => `${idx + 1}. ${q.question}`);
  return [
    `Hi,`,
    ``,
    `Thanks for sharing the request for ${projectTitle}. Before kicking off work, I reviewed the scope and would love to confirm a few details so we stay fully aligned:`,
    ``,
    ...lines,
    ``,
    `Once you confirm these points, I'll lock in the final scope, timeline, and deliverables checklist.`,
    ``,
    `Best regards,`,
  ].join('\n');
}

export function formatQuestionsForWhatsApp(questions = [], projectTitle = 'your project') {
  const included = (Array.isArray(questions) ? questions : [])
    .filter((q) => q.includeInMessage !== false && !q.answer?.trim())
    .sort((a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9));

  if (included.length === 0) {
    return `Hi! All key questions for *${projectTitle}* are confirmed. I'll share the next update shortly.`;
  }

  return [
    `Hi! Quick clarification for *${projectTitle}* before we start:`,
    ``,
    ...included.map((q, idx) => `${idx + 1}. ${q.question}`),
    ``,
    `Reply with the numbers (e.g. 1. ..., 2. ...) and I'll lock in the final brief!`,
  ].join('\n');
}

export function formatQuestionsForSlack(questions = [], projectTitle = 'your project') {
  const included = (Array.isArray(questions) ? questions : [])
    .filter((q) => q.includeInMessage !== false && !q.answer?.trim())
    .sort((a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9));

  if (included.length === 0) {
    return `*${projectTitle}* — all clarification questions are resolved :white_check_mark:`;
  }

  return [
    `*Clarifications needed — ${projectTitle}*`,
    ...included.map(
      (q, idx) => `${idx + 1}. *[${(PRIORITY_LEVELS[q.priority]?.label || 'Medium').toUpperCase()}]* ${q.question}`
    ),
    `_Reply in thread with numbers so we can finalize the brief._`,
  ].join('\n');
}

export function formatBriefAsMarkdown(project) {
  if (!project) return '';
  const brief = project.brief || {};
  const checklist = project.checklist || [];
  const requirements = project.requirements || [];
  const questions = project.questions || [];

  const confirmed = requirements.filter((r) => r.status === 'confirmed');
  const unclear = requirements.filter((r) => r.status === 'unclear');
  const conflicting = requirements.filter((r) => r.status === 'conflicting');
  const missing = requirements.filter((r) => r.status === 'missing');

  const sectionLines = BRIEF_SECTION_LABELS.map((sec) => {
    const val = brief[sec.key]?.trim() || 'To be confirmed';
    return `### ${sec.label}\n${val}`;
  });

  const checklistLines = checklist.map((item) => {
    const box = item.completed ? 'x' : ' ';
    const tag = item.confirmed ? '' : ' *(To be confirmed)*';
    return `- [${box}] ${item.text}${tag}`;
  });

  const openQuestions = questions
    .filter((q) => !q.answer?.trim())
    .sort((a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9))
    .map((q, i) => `${i + 1}. **[${PRIORITY_LEVELS[q.priority]?.label || 'Medium'}]** ${q.question}`);

  return [
    `# Project Brief: ${project.title}`,
    ``,
    `**Client:** ${project.clientName || 'To be confirmed'}  `,
    `**Updated:** ${formatShortDate(project.updatedAt)}  `,
    `**Status:** ${confirmed.length} Confirmed · ${unclear.length} Unclear · ${conflicting.length} Conflicting · ${missing.length} Missing`,
    ``,
    `---`,
    ``,
    `## Draft Brief`,
    ``,
    ...sectionLines.flatMap((s) => [s, ``]),
    `---`,
    ``,
    `## Deliverables Checklist`,
    ``,
    ...(checklistLines.length ? checklistLines : ['- [ ] To be confirmed']),
    ``,
    `---`,
    ``,
    `## Open Questions for Client`,
    ``,
    ...(openQuestions.length ? openQuestions : ['All clarification questions have been answered.']),
    ...(conflicting.length
      ? [
          ``,
          `---`,
          ``,
          `## Conflicting Requirements to Resolve`,
          ``,
          ...conflicting.map(
            (c) =>
              `- **${c.title}**: "${c.quote || 'N/A'}" vs. "${c.conflictQuote || 'N/A'}" — ${c.rationale}`
          ),
        ]
      : []),
    ``,
    `---`,
    ``,
    `## Source Review Summary`,
    ``,
    `> "${(project.sourceText || '').trim().replace(/\n+/g, ' ')}"`,
    ``,
    `Unresolved items remain marked "To be confirmed" until explicitly approved.`,
  ].join('\n');
}

export function formatBriefAsPlainText(project) {
  if (!project) return '';
  const brief = project.brief || {};
  const checklist = project.checklist || [];
  const questions = project.questions || [];

  const sections = BRIEF_SECTION_LABELS.map((sec) => {
    const val = brief[sec.key]?.trim() || 'To be confirmed';
    return `${sec.label.toUpperCase()}\n${val}`;
  }).join('\n\n');

  const checklistText = checklist.length
    ? checklist
        .map((item) => `[${item.completed ? 'x' : ' '}] ${item.text}${item.confirmed ? '' : ' (To be confirmed)'}`)
        .join('\n')
    : 'To be confirmed';

  const openQuestions = questions
    .filter((q) => !q.answer?.trim())
    .sort((a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9));

  const questionsText = openQuestions.length
    ? openQuestions
        .map((q, i) => `${i + 1}. [${PRIORITY_LEVELS[q.priority]?.label || 'Medium'}] ${q.question}`)
        .join('\n')
    : 'None — all questions answered.';

  const conflicting = (project.requirements || []).filter((r) => r.status === 'conflicting');
  const conflictsSection = conflicting.length
    ? [
        ``,
        `==================================================`,
        `CONFLICTING REQUIREMENTS TO RESOLVE`,
        ...conflicting.map(
          (c) => `- ${c.title}: "${c.quote || 'N/A'}" vs. "${c.conflictQuote || 'N/A'}" (${c.rationale})`
        ),
      ]
    : [];

  return [
    `PROJECT BRIEF: ${project.title}`,
    `Client: ${project.clientName || 'To be confirmed'}`,
    `Last Updated: ${formatShortDate(project.updatedAt)}`,
    `==================================================`,
    ``,
    sections,
    ``,
    `==================================================`,
    `DELIVERABLES CHECKLIST`,
    checklistText,
    ...conflictsSection,
    ``,
    `==================================================`,
    `OPEN QUESTIONS FOR CLIENT`,
    questionsText,
    ``,
    `--------------------------------------------------`,
    `Unresolved items are marked "To be confirmed".`,
  ].join('\n');
}

export function getRequirementSummary(requirements = []) {
  return requirements.reduce(
    (acc, item) => {
      if (item.status === 'confirmed') acc.confirmed += 1;
      else if (item.status === 'unclear') acc.unclear += 1;
      else if (item.status === 'conflicting') acc.conflicting += 1;
      else if (item.status === 'missing') acc.missing += 1;
      acc.total += 1;
      return acc;
    },
    { confirmed: 0, unclear: 0, conflicting: 0, missing: 0, total: 0 }
  );
}

export function getReadinessPercentage(requirements = [], questions = []) {
  if (!requirements.length && !questions.length) return 0;
  const confirmedCount = requirements.filter((r) => r.status === 'confirmed').length;
  const unlinkedAnswered = questions.filter((q) => !q.linkedRequirementId && q.answer?.trim()).length;
  const unlinkedTotal = questions.filter((q) => !q.linkedRequirementId).length;
  const resolved = confirmedCount + unlinkedAnswered;
  const total = requirements.length + unlinkedTotal;
  return Math.round((resolved / Math.max(1, total)) * 100);
}

export function slugifyFilename(title = 'project-brief') {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'project-brief';
}
