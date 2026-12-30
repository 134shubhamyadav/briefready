import { BRIEF_SECTION_LABELS, PRIORITY_LEVELS } from '../../../constants/taxonomy';
import { formatShortDate, getRequirementSummary } from '../../../utils/formatters';

import { getAnalysisSourceLabel } from '../../../utils/briefInsights';

export function PrintableBriefDocument({ project, branding = {} }) {
  if (!project) return null;
  const summary = getRequirementSummary(project.requirements || []);
  const brief = project.brief || {};
  const checklist = project.checklist || [];
  const conflictingItems = (project.requirements || []).filter((r) => r.status === 'conflicting');
  const openQuestions = (project.questions || [])
    .filter((q) => !q.answer?.trim())
    .sort((a, b) => (PRIORITY_LEVELS[a.priority]?.rank || 9) - (PRIORITY_LEVELS[b.priority]?.rank || 9));

  const sourceLabel = getAnalysisSourceLabel(project.analysisSource);
  const brandName = branding.brandName?.trim() || 'BriefReady';
  const authorName = branding.authorName?.trim() || '';
  const includeSignOff = branding.includeSignOff !== false;
  const reviewerName = branding.reviewerName?.trim() || authorName;
  const signOffDate = branding.signOffDate?.trim() || formatShortDate(project.updatedAt);
  const footerNote =
    branding.footerNote?.trim() ||
    `${brandName} · Unresolved items remain marked "To be confirmed".`;

  return (
    <article className="print-document max-w-4xl mx-auto bg-white border border-ink-200 rounded-2xl p-7 sm:p-12 space-y-9 text-ink-900">
      <header className="border-b-2 border-ink-900 pb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="font-mono text-xs text-brand-700">
            {brandName} · Draft Project Brief
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-ink-900">
            {project.title}
          </h1>
          <p className="text-xs text-ink-600">
            Client: <span className="font-semibold text-ink-900">{project.clientName || 'To be confirmed'}</span>
            {' · '}Updated {formatShortDate(project.updatedAt)}
            {authorName && (
              <>
                {' · '}Prepared by: <span className="font-semibold text-ink-900">{authorName}</span>
              </>
            )}
            {project.analysisSource && (
              <>
                {' · '}Source: <span className="font-semibold text-ink-900">{sourceLabel}</span>
              </>
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold tabular-nums">
          <span className="text-confirmed-text">{summary.confirmed} confirmed</span>
          <span className="text-unclear-text">{summary.unclear} unclear</span>
          <span className="text-conflict-text">{summary.conflicting} conflicting</span>
          <span className="text-missing-text">{summary.missing} missing</span>
        </div>
      </header>

      <section className="space-y-4">
        <h2 className="font-mono text-xs text-brand-700">
          01. Structured Brief
        </h2>
        <div className="divide-y divide-ink-200 border-t border-b border-ink-200">
          {BRIEF_SECTION_LABELS.map((sec) => {
            const val = brief[sec.key]?.trim() || 'To be confirmed';
            const isTbc = val.toLowerCase() === 'to be confirmed';
            return (
              <div key={sec.key} className="print-avoid-break py-4 grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-6">
                <h3 className="sm:col-span-4 text-xs font-semibold text-ink-600 pt-0.5">
                  {sec.label}
                </h3>
                <p
                  className={`sm:col-span-8 text-sm whitespace-pre-wrap leading-relaxed ${
                    isTbc ? 'text-unclear-text italic font-medium' : 'text-ink-900'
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
        <h2 className="font-mono text-xs text-brand-700">
          02. Deliverables Checklist
        </h2>
        {checklist.length === 0 ? (
          <p className="text-sm text-ink-500 italic">To be confirmed</p>
        ) : (
          <ul className="divide-y divide-ink-100 border-t border-b border-ink-200">
            {checklist.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <span className="flex items-center gap-3">
                  <span className="font-mono text-xs text-ink-500">
                    [{item.completed ? 'x' : ' '}]
                  </span>
                  <span className={item.completed ? 'line-through text-ink-400' : 'text-ink-900'}>
                    {item.text}
                  </span>
                </span>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    item.confirmed ? 'text-confirmed-text' : 'text-unclear-text'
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
        <h2 className="font-mono text-xs text-brand-700">
          03. Open Clarification Questions
        </h2>
        {openQuestions.length === 0 ? (
          <p className="text-sm text-confirmed-text font-medium">
            All clarification questions have been answered.
          </p>
        ) : (
          <ol className="space-y-2.5 border-t border-b border-ink-200 py-4 text-sm text-ink-800">
            {openQuestions.map((q, idx) => (
              <li key={q.id} className="flex items-baseline gap-3 leading-relaxed">
                <span className="font-mono text-xs text-ink-400 tabular-nums shrink-0">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>
                  <span className={`font-semibold text-xs mr-2 ${PRIORITY_LEVELS[q.priority]?.badgeClass || 'text-ink-600'}`}>
                    {PRIORITY_LEVELS[q.priority]?.label || 'Medium'}
                  </span>
                  {q.question}
                </span>
              </li>
            ))}
          </ol>
        )}
      </section>

      {conflictingItems.length > 0 && (
        <section className="space-y-3 print-avoid-break">
          <h2 className="font-mono text-xs text-conflict-text">
            04. Conflicting Requirements to Resolve
          </h2>
          <div className="space-y-3">
            {conflictingItems.map((item) => (
              <div key={item.id} className="border border-conflict-border bg-conflict-bg/60 rounded-lg p-4 space-y-1.5 text-sm">
                <p className="font-display font-semibold text-ink-900">{item.title}</p>
                {item.quote && (
                  <p className="text-xs font-mono text-ink-800">Quote A: &ldquo;{item.quote}&rdquo;</p>
                )}
                {item.conflictQuote && (
                  <p className="text-xs font-mono text-conflict-text">vs. Quote B: &ldquo;{item.conflictQuote}&rdquo;</p>
                )}
                {item.rationale && <p className="text-xs text-ink-600">{item.rationale}</p>}
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="space-y-2.5 print-avoid-break">
        <h2 className="font-mono text-xs text-brand-700">
          {conflictingItems.length > 0 ? '05.' : '04.'} Original Client Request
        </h2>
        <blockquote className="p-5 rounded-lg bg-ink-50 border border-ink-200 text-xs font-mono text-ink-700 whitespace-pre-wrap leading-relaxed">
          {project.sourceText}
        </blockquote>
      </section>

      {includeSignOff && (
        <section className="space-y-3 print-avoid-break">
          <h2 className="font-mono text-xs text-brand-700">
            {conflictingItems.length > 0 ? '06.' : '05.'} Scope Approval &amp; Sign-Off
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-lg border border-ink-200 bg-ink-50/60 p-4 space-y-2.5 text-xs text-ink-700">
              <p className="font-mono text-[11px] font-semibold text-ink-500 uppercase">Client Approval</p>
              <p>Name: <strong className="text-ink-900">{project.clientName || 'To be confirmed'}</strong></p>
              <p>Signature: ___________________________</p>
              <p>Date: ___________________________</p>
            </div>
            <div className="rounded-lg border border-ink-200 bg-ink-50/60 p-4 space-y-2.5 text-xs text-ink-700">
              <p className="font-mono text-[11px] font-semibold text-ink-500 uppercase">Project Lead / Reviewer</p>
              <p>Name: <strong className="text-ink-900">{reviewerName || '___________________________'}</strong></p>
              <p>Signature: ___________________________</p>
              <p>Date: {signOffDate}</p>
            </div>
          </div>
        </section>
      )}

      <footer className="pt-5 border-t border-ink-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] text-ink-500">
        <span>{footerNote}</span>
        <span>Draft requires explicit client approval before kickoff.</span>
      </footer>
    </article>
  );
}
