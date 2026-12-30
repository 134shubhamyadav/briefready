import { AlertTriangle, ArrowUpRight, CheckCircle2, ShieldAlert } from 'lucide-react';
import { computeRiskInsights } from '../../../utils/briefInsights';

function toneClass(level) {
  if (level === 'Low' || level === 'Clear') return 'text-confirmed-text bg-confirmed-bg border-confirmed-border';
  if (level === 'Medium' || level === 'Partial') return 'text-unclear-text bg-unclear-bg border-unclear-border';
  return 'text-conflict-text bg-conflict-bg border-conflict-border';
}

function inferFlagTarget(flagText) {
  const lower = flagText.toLowerCase();
  if (lower.includes('conflicting')) return { type: 'filter', filter: 'conflicting' };
  if (lower.includes('subjective') || lower.includes('vague')) return { type: 'filter', filter: 'unclear' };
  if (lower.includes('deadline') || lower.includes('milestone')) return { type: 'tab', tab: 'questions' };
  if (lower.includes('budget')) return { type: 'tab', tab: 'questions' };
  if (lower.includes('copy') || lower.includes('brand assets') || lower.includes('acceptance')) {
    return { type: 'tab', tab: 'brief' };
  }
  return { type: 'filter', filter: 'missing' };
}

export function RiskBreakdownCard({ project, onJumpToFlag }) {
  const insights = computeRiskInsights(project);

  return (
    <div className="bg-white border border-ink-200 rounded-xl p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-brand-700" aria-hidden="true" />
          <h3 className="text-xs font-semibold text-ink-900 uppercase tracking-wide">
            Risk &amp; Ambiguity Breakdown
          </h3>
        </div>
        <span className="font-mono text-xs text-ink-500 tabular-nums">
          {insights.ambiguityCount} ambiguous / conflicting
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5 text-center">
        {[
          { label: 'Scope Risk', value: insights.scopeRisk },
          { label: 'Timeline Risk', value: insights.timelineRisk },
          { label: 'Budget Clarity', value: insights.budgetClarity },
        ].map((metric) => (
          <div
            key={metric.label}
            className={`rounded-lg border px-2.5 py-2 ${toneClass(metric.value)}`}
          >
            <p className="text-[10px] font-medium opacity-80">{metric.label}</p>
            <p className="font-display text-sm font-bold">{metric.value}</p>
          </div>
        ))}
      </div>

      {insights.redFlags.length > 0 ? (
        <ul className="space-y-1 pt-1.5 border-t border-ink-100">
          {insights.redFlags.slice(0, 4).map((flag) => {
            const target = inferFlagTarget(flag);
            return (
              <li key={flag}>
                {onJumpToFlag ? (
                  <button
                    type="button"
                    onClick={() => onJumpToFlag(target)}
                    className="w-full flex items-start justify-between gap-2 text-left text-xs text-ink-700 hover:text-brand-800 hover:bg-brand-50/60 rounded-md px-1.5 py-1 -mx-1.5 transition-colors group"
                  >
                    <span className="flex items-start gap-2 min-w-0">
                      <AlertTriangle className="w-3.5 h-3.5 text-unclear-solid shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{flag}</span>
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-ink-400 group-hover:text-brand-700 shrink-0 mt-0.5" aria-hidden="true" />
                  </button>
                ) : (
                  <div className="flex items-start gap-2 text-xs text-ink-700 py-0.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-unclear-solid shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{flag}</span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="flex items-center gap-2 text-xs text-confirmed-text pt-1 border-t border-ink-100">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>No major scope, timeline, or budget red flags detected.</span>
        </div>
      )}
    </div>
  );
}
