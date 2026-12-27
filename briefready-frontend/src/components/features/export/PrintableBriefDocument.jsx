import { BRIEF_SECTION_LABELS, PRIORITY_LEVELS } from '../../../constants/taxonomy';
import { formatShortDate, getRequirementSummary } from '../../../utils/formatters';

export function PrintableBriefDocument({ project }) {
  if (!project) return null;
  const summary = getRequirementSummary(project.requirements || []);
  const brief = project.brief || {};
  const checklist = project.checklist || [];
  const openQuestions = (project.questions || [])
    .filter((q) => !q.answer?.trim())
    .sort((a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9));

  return (
    <article className="print-document max-w-4xl mx-auto bg-white border border-ink-200 rounded-2xl shadow-card p-6 sm:p-10 space-y-8 text-ink-900">
      <header className="border-b border-ink-200 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-brand-700">
            BriefReady · Draft Project Brief
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-ink-900">
            {project.title}
          </h1>
          <p className="mt-1 text-sm text-ink-600">
            Client: <span className="font-medium text-ink-900">{project.clientName || 'To be confirmed'}</span>
            {' · '}Updated {formatShortDate(project.updatedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs font-semibold">
          <span className="px-2.5 py-1 rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
            {summary.confirmed} Confirmed
          </span>
          <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200">
            {summary.unclear} Unclear
          </span>
          <span className="px-2.5 py-1 rounded-md bg-rose-50 text-rose-800 border border-rose-200">
            {summary.missing} Missing
          </span>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink-500">
          1. Structured Brief
        </h2>
        <div className="grid grid-cols-1 gap-4">
          {BRIEF_SECTION_LABELS.map((sec) => {
            const val = brief[sec.key]?.trim() || 'To be confirmed';
            const isTbc = val.toLowerCase() === 'to be confirmed';
            return (
              <div key={sec.key} className="print-avoid-break border border-ink-200 rounded-lg p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-ink-500 mb-1.5">
                  {sec.label}
                </h3>
                <p
                  className={`text-sm whitespace-pre-wrap leading-relaxed ${
                    isTbc ? 'text-amber-800 italic font-medium' : 'text-ink-900'
                  }`}
                >
                  {val}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="space-y-3 print-avoid-break">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink-500">
          2. Deliverables Checklist
        </h2>
        {checklist.length === 0 ? (
          <p className="text-sm text-ink-500 italic">To be confirmed</p>
        ) : (
          <ul className="divide-y divide-ink-100 border border-ink-200 rounded-lg">
            {checklist.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <span className="flex items-center gap-2.5">
                  <span className="font-mono text-xs text-ink-500">
                    [{item.completed ? 'x' : ' '}]
                  </span>
                  <span className={item.completed ? 'line-through text-ink-500' : 'text-ink-900'}>
                    {item.text}
                  </span>
                </span>
                <span
                  className={`text-[11px] font-medium px-2 py-0.5 rounded-full border ${
                    item.confirmed
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-amber-50 text-amber-800 border-amber-200'
                  }`}
                >
                  {item.confirmed ? 'Confirmed' : 'To be confirmed'}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3 print-avoid-break">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink-500">
          3. Open Clarification Questions
        </h2>
        {openQuestions.length === 0 ? (
          <p className="text-sm text-emerald-700">
            All clarification questions have been answered.
          </p>
        ) : (
          <ol className="space-y-2 list-decimal list-inside border border-ink-200 rounded-lg p-4 text-sm text-ink-800">
            {openQuestions.map((q) => (
              <li key={q.id} className="leading-relaxed">
                <span className="font-semibold text-xs uppercase text-ink-500 mr-1.5">
                  [{PRIORITY_LEVELS[q.priority]?.label || 'Medium'}]
                </span>
                {q.question}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className="space-y-2 print-avoid-break">
        <h2 className="text-sm font-bold uppercase tracking-wider text-ink-500">
          4. Original Client Request (Quoted Source)
        </h2>
        <blockquote className="p-4 rounded-lg bg-ink-50 border border-ink-200 text-xs font-mono text-ink-700 whitespace-pre-wrap leading-relaxed">
          {project.sourceText}
        </blockquote>
      </section>

      <footer className="pt-4 border-t border-ink-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-ink-500">
        <span>Generated with BriefReady · Unresolved items remain marked &ldquo;To be confirmed&rdquo;.</span>
        <span>Draft requires explicit client approval before kickoff.</span>
      </footer>
    </article>
  );
}
