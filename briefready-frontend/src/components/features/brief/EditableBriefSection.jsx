import { BRIEF_SECTION_LABELS } from '../../../constants/taxonomy';

export function EditableBriefSection({ brief = {}, onChange }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-brand-50 border border-brand-200 px-4 py-3 text-xs text-brand-900 leading-relaxed">
        <strong className="font-semibold">No-Assumption Rule:</strong> Only confirmed details appear here automatically. Unresolved fields remain explicitly marked{' '}
        <span className="font-mono font-medium">To be confirmed</span> until you edit them or apply a client answer.
      </div>

      <div className="space-y-3">
        {BRIEF_SECTION_LABELS.map((section) => {
          const rawValue = brief[section.key] ?? 'To be confirmed';
          const isTbc = !rawValue.trim() || rawValue.trim().toLowerCase() === 'to be confirmed';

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
