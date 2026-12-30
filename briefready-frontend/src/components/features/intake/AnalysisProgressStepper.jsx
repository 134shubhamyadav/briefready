import { CheckCircle2, Loader2 } from 'lucide-react';
import { ANALYSIS_STEPS } from '../../../constants/taxonomy';

export function AnalysisProgressStepper({ currentStageId, mode = 'rules' }) {
  const activeIdx = Math.max(
    0,
    ANALYSIS_STEPS.findIndex((s) => s.id === currentStageId)
  );

  const steps = ANALYSIS_STEPS.map((s) =>
    s.id === 'extract'
      ? {
          ...s,
          label:
            mode === 'gemini'
              ? 'Extracting explicit requirements with Gemini AI'
              : 'Extracting explicit requirements with Rule Engine',
        }
      : s
  );

  return (
    <div
      className="bg-white border border-ink-200 rounded-xl p-6 space-y-4 animate-fade-in"
      role="status"
      aria-live="polite"
    >
      <div className="flex items-center gap-3">
        <Loader2 className="w-5 h-5 text-brand-700 animate-spin shrink-0" />
        <div>
          <h3 className="font-display text-sm font-semibold text-ink-900">Reviewing project request...</h3>
          <p className="text-xs text-ink-500">
            Extracting explicit requirements, quoting phrases verbatim, and flagging missing decisions.
          </p>
        </div>
      </div>

      <ol className="space-y-2.5 pt-2 border-t border-ink-100">
        {steps.map((step, idx) => {
          const isDone = idx < activeIdx;
          const isCurrent = idx === activeIdx;
          return (
            <li key={step.id} className="flex items-center gap-2.5 text-sm">
              {isDone ? (
                <CheckCircle2 className="w-4 h-4 text-confirmed-solid shrink-0" />
              ) : isCurrent ? (
                <Loader2 className="w-4 h-4 text-brand-700 animate-spin shrink-0" />
              ) : (
                <span className="w-4 h-4 rounded-full border-2 border-ink-200 shrink-0" />
              )}
              <span
                className={
                  isDone
                    ? 'text-ink-500 line-through decoration-ink-300'
                    : isCurrent
                    ? 'text-ink-900 font-medium'
                    : 'text-ink-400'
                }
              >
                {step.label}
              </span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
