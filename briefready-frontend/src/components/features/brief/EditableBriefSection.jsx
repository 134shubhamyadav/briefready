import { BRIEF_SECTION_LABELS } from '../../../constants/taxonomy';
import { ProgressBar } from '../../ui/ProgressBar';

export function EditableBriefSection({ brief = {}, onChange }) {
  const isTbcValue = (raw) => !String(raw || '').trim() || String(raw).trim().toLowerCase() === 'to be confirmed';
  const confirmedCount = BRIEF_SECTION_LABELS.filter((sec) => !isTbcValue(brief[sec.key])).length;
  const totalCount = BRIEF_SECTION_LABELS.length;
  const pct = Math.round((confirmedCount / Math.max(1, totalCount)) * 100);
  const nextTbc = BRIEF_SECTION_LABELS.find((sec) => isTbcValue(brief[sec.key]));

  const jumpToNextTbc = () => {
    if (!nextTbc) return;
    const el = document.getElementById(`brief-${nextTbc.key}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.focus();
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-brand-50 border border-brand-200 px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-brand-900">
          <span>
            <strong className="font-semibold">No-Assumption Rule:</strong>{' '}
            <span className="tabular-nums font-mono">{confirmedCount}/{totalCount}</span> sections confirmed.
          </span>
          {nextTbc ? (
            <button
              type="button"
              onClick={jumpToNextTbc}
              className="text-[11px] font-semibold text-brand-700 hover:text-brand-800 underline underline-offset-2"
            >
              Jump to next TBC ({nextTbc.label})
            </button>
          ) : (
            <span className="text-[11px] font-semibold text-confirmed-text">All sections filled</span>
          )}
        </div>
        <ProgressBar value={pct} tone={pct === 100 ? 'emerald' : 'amber'} height="h-1.5" label="Brief section completion" />
      </div>

      <div className="space-y-3">
        {BRIEF_SECTION_LABELS.map((section) => {
          const rawValue = brief[section.key] ?? 'To be confirmed';
          const isTbc = isTbcValue(rawValue);

          return (
            <div
              key={section.key}
              className="bg-white border border-ink-200 rounded-xl p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`brief-${section.key}`}
                  className="text-xs font-semibold text-ink-800"
                >
                  {section.label}
                </label>
                <span
                  className={`text-[11px] font-semibold ${
                    isTbc ? 'text-unclear-text' : 'text-confirmed-text'
                  }`}
                >
                  {isTbc ? 'To be confirmed' : 'Confirmed'}
                </span>
              </div>
              <textarea
                id={`brief-${section.key}`}
                rows={isTbc ? 2 : Math.min(5, Math.max(2, rawValue.split('\n').length + 1))}
                value={rawValue}
                onChange={(e) => onChange?.(section.key, e.target.value)}
                placeholder="To be confirmed"
                className={`w-full px-3 py-2 text-sm rounded-lg border resize-y transition-colors leading-relaxed ${
                  isTbc
                    ? 'border-unclear-border bg-unclear-bg/40 text-ink-600 italic focus:bg-white focus:text-ink-900 focus:not-italic focus:border-brand-700'
                    : 'border-ink-200 bg-white text-ink-900 focus:border-brand-700'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
