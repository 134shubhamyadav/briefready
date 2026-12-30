export function ProjectStatsRow({ projects = [] }) {
  const totalBriefs = projects.length;
  const totalConfirmed = projects.reduce(
    (sum, p) => sum + (p.requirements || []).filter((r) => r.status === 'confirmed').length,
    0
  );
  const totalUnclear = projects.reduce(
    (sum, p) => sum + (p.requirements || []).filter((r) => r.status === 'unclear').length,
    0
  );
  const totalConflicts = projects.reduce(
    (sum, p) => sum + (p.requirements || []).filter((r) => r.status === 'conflicting').length,
    0
  );
  const openQuestions = projects.reduce(
    (sum, p) => sum + (p.questions || []).filter((q) => !q.answer?.trim()).length,
    0
  );

  const stats = [
    { label: 'Saved briefs', value: totalBriefs, tone: 'text-ink-900' },
    { label: 'Confirmed points', value: totalConfirmed, tone: 'text-confirmed-text' },
    { label: 'Vague terms', value: totalUnclear, tone: 'text-unclear-text' },
    { label: 'Conflicts found', value: totalConflicts, tone: 'text-conflict-text' },
    { label: 'Open questions', value: openQuestions, tone: 'text-missing-text' },
  ];

  return (
    <div className="bg-white border border-ink-200 rounded-xl grid grid-cols-2 md:grid-cols-5 divide-y md:divide-y-0 md:divide-x divide-ink-200">
      {stats.map((stat) => (
        <div key={stat.label} className="px-5 py-4 space-y-1">
          <p className="text-xs font-medium text-ink-500">{stat.label}</p>
          <p className={`font-display text-3xl font-bold tracking-tight tabular-nums ${stat.tone}`}>
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}
