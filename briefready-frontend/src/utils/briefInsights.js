import { BRIEF_SECTION_LABELS } from '../constants/taxonomy';
import { getReadinessPercentage } from './formatters';

export function getAnalysisSourceLabel(source) {
  const s = String(source || '');
  if (s === 'smart-ai' || s.startsWith('groq') || s.startsWith('gemini')) return 'Smart AI';
  if (s === 'rule-engine') return 'Built-in Engine';
  return 'Local Brief';
}

/**
 * Deterministic risk & ambiguity breakdown that runs locally on any brief (zero API key needed).
 */
export function computeRiskInsights(project) {
  if (!project) {
    return {
      clarityScore: 0,
      scopeRisk: 'High',
      timelineRisk: 'High',
      budgetClarity: 'Missing',
      redFlags: [],
      ambiguityCount: 0,
    };
  }

  const reqs = project.requirements || [];
  const brief = project.brief || {};
  const clarityScore = getReadinessPercentage(reqs, project.questions || []);

  const conflicts = reqs.filter((r) => r.status === 'conflicting');
  const unclear = reqs.filter((r) => r.status === 'unclear');
  const missing = reqs.filter((r) => r.status === 'missing');

  const isTbc = (val) => !val || !String(val).trim() || String(val).trim().toLowerCase() === 'to be confirmed';

  const hasScope = !isTbc(brief.scope);
  const hasTimeline = !isTbc(brief.timeline);
  const hasConstraints = !isTbc(brief.constraints);
  const hasBudget =
    hasConstraints &&
    /[\$₹€£]\s?\d|\d+\s*(?:usd|inr|eur|gbp|k)\b|\bbudget\b/i.test(String(brief.constraints));

  const scopeRisk =
    conflicts.some((c) => ['scope', 'features', 'overview'].includes(c.briefField)) || (!hasScope && missing.length >= 3)
      ? 'High'
      : !hasScope || unclear.length >= 2
      ? 'Medium'
      : 'Low';

  const timelineRisk =
    conflicts.some((c) => c.briefField === 'timeline')
      ? 'High'
      : !hasTimeline
      ? 'Medium'
      : 'Low';

  const budgetClarity = conflicts.some((c) => c.briefField === 'constraints')
    ? 'Conflicting'
    : hasBudget
    ? 'Clear'
    : hasConstraints
    ? 'Partial'
    : 'Missing';

  const redFlags = [];
  if (conflicts.length > 0) {
    redFlags.push(`${conflicts.length} conflicting ${conflicts.length === 1 ? 'requirement' : 'requirements'} could cause rework if left unresolved.`);
  }
  if (!hasTimeline) {
    redFlags.push('No confirmed calendar deadline or launch milestone.');
  }
  if (!hasBudget) {
    redFlags.push('Budget range is still unconfirmed.');
  }
  if (isTbc(brief.contentOwner)) {
    redFlags.push('Unclear who owns final copy, images, and brand assets.');
  }
  if (isTbc(brief.definitionOfDone)) {
    redFlags.push('Missing acceptance criteria or handoff definition.');
  }
  if (unclear.length >= 3) {
    redFlags.push(`${unclear.length} subjective/vague phrases need concrete definitions.`);
  }

  return {
    clarityScore,
    scopeRisk,
    timelineRisk,
    budgetClarity,
    ambiguityCount: unclear.length + conflicts.length,
    redFlags,
  };
}

export function createRevisionSnapshot(project, label = 'Manual snapshot') {
  return {
    id: `rev_${Math.random().toString(36).slice(2, 9)}`,
    createdAt: new Date().toISOString(),
    label,
    analysisSource: project.analysisSource || 'rule-engine',
    readiness: getReadinessPercentage(project.requirements || [], project.questions || []),
    brief: { ...(project.brief || {}) },
    requirementTitles: (project.requirements || []).map((r) => `${r.status}: ${r.title}`),
    requirementCount: (project.requirements || []).length,
    conflictCount: (project.requirements || []).filter((r) => r.status === 'conflicting').length,
  };
}

export function computeProjectDiff(snapshot, currentProject) {
  if (!snapshot || !currentProject) return { briefChanges: [], addedReqs: [], removedReqs: [] };

  const briefChanges = BRIEF_SECTION_LABELS.map((sec) => {
    const before = (snapshot.brief?.[sec.key] || 'To be confirmed').trim();
    const after = (currentProject.brief?.[sec.key] || 'To be confirmed').trim();
    if (before === after) return null;
    return { key: sec.key, label: sec.label, before, after };
  }).filter(Boolean);

  const prevSet = new Set(snapshot.requirementTitles || []);
  const currList = (currentProject.requirements || []).map((r) => `${r.status}: ${r.title}`);
  const currSet = new Set(currList);

  const addedReqs = currList.filter((item) => !prevSet.has(item));
  const removedReqs = (snapshot.requirementTitles || []).filter((item) => !currSet.has(item));

  return { briefChanges, addedReqs, removedReqs };
}
