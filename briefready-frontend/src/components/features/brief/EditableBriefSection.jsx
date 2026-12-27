import { BRIEF_SECTION_LABELS } from '../../../constants/taxonomy';
import { Badge } from '../../ui/Badge';

export function EditableBriefSection({ brief = {}, onChange }) {
  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-blue-50/70 border border-blue-200 px-4 py-3 text-xs text-blue-900">
        <strong>No-Assumption Rule:</strong> Only confirmed details appear here automatically. Unresolved fields stay explicitly marked{' '}
        <span className="font-mono font-semibold">To be confirmed</span> until you edit them or apply a client answer.
      </div>

      <div className="space-y-3">
        {BRIEF_SECTION_LABELS.map((section) => {
          const rawValue = brief[section.key] ?? 'To be confirmed';
          const isTbc = !rawValue.trim() || rawValue.trim().toLowerCase() === 'to be confirmed';

          return (
            <div
              key={section.key}
              className="bg-white border border-ink-200 rounded-xl p-4 shadow-card space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor={`brief-${section.key}`}
                  className="text-xs font-semibold uppercase tracking-wide text-ink-700"
                >
                  {section.label}
                </label>
                {isTbc ? (
                  <Badge className="bg-amber-50 text-amber-800 border-amber-200" size="xs">
                    To be confirmed
                  </Badge>
                ) : (
                  <Badge className="bg-emerald-50 text-emerald-800 border-emerald-200" size="xs">
                    Confirmed
                  </Badge>
                )}
              </div>
              <textarea
                id={`brief-${section.key}`}
                rows={isTbc ? 2 : Math.min(5, Math.max(2, rawValue.split('\n').length + 1))}
                value={rawValue}
                onChange={(e) => onChange?.(section.key, e.target.value)}
                placeholder="To be confirmed"
                className={`w-full px-3 py-2 text-sm rounded-lg border resize-y transition-colors leading-relaxed ${
                  isTbc
                    ? 'border-amber-200 bg-amber-50/30 text-ink-600 italic focus:bg-white focus:text-ink-900 focus:not-italic focus:border-brand-600'
                    : 'border-ink-200 bg-white text-ink-900 focus:border-brand-600'
                }`}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
