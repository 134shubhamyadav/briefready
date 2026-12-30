import { useEffect, useMemo, useRef } from 'react';
import { FileText, AlignLeft } from 'lucide-react';
import { buildHighlightedSegments } from '../../../utils/highlightText';
import { CopyButton } from '../../common/CopyButton';

export function HighlightedSourcePane({
  sourceText,
  inputType = 'text',
  fileName = null,
  requirements = [],
  activeRequirementId,
  onSelectRequirement,
}) {
  const containerRef = useRef(null);

  const segments = useMemo(
    () => buildHighlightedSegments(sourceText, requirements, activeRequirementId),
    [sourceText, requirements, activeRequirementId]
  );

  useEffect(() => {
    if (!activeRequirementId || !containerRef.current) return;
    const target = containerRef.current.querySelector(`[data-req-id="${activeRequirementId}"]`);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeRequirementId]);

  const confirmedCount = requirements.filter((r) => r.status === 'confirmed' && r.quote).length;
  const unclearCount = requirements.filter((r) => r.status === 'unclear' && r.quote).length;
  const conflictingCount = requirements.filter(
    (r) => r.status === 'conflicting' && (r.quote || r.conflictQuote)
  ).length;

  return (
    <div className="flex flex-col h-full bg-white border border-ink-200 rounded-xl overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-ink-200 bg-ink-50/70">
        <div className="flex items-center gap-2.5 min-w-0">
          {inputType === 'text' ? (
            <AlignLeft className="w-4 h-4 text-ink-500 shrink-0" aria-hidden="true" />
          ) : (
            <FileText className="w-4 h-4 text-brand-700 shrink-0" aria-hidden="true" />
          )}
          <div className="min-w-0">
            <h2 className="font-display text-sm font-semibold text-ink-900 truncate">
              Original Client Request
            </h2>
            {fileName && (
              <p className="text-[11px] font-mono text-ink-500 truncate">{fileName}</p>
            )}
          </div>
        </div>
        <CopyButton
          text={sourceText}
          label="Copy"
          size="xs"
          id="source-text"
          toastMessage="Original request copied"
        />
      </div>

      <div
        ref={containerRef}
        className="flex-1 overflow-y-auto subtle-scrollbar p-6 text-[15px] leading-[1.75] text-ink-800 whitespace-pre-wrap"
      >
        {segments.map((seg, idx) => {
          if (seg.type === 'text') {
            return <span key={idx}>{seg.text}</span>;
          }

          const isConfirmed = seg.status === 'confirmed';
          const isConflicting = seg.status === 'conflicting';
          const classes = isConfirmed
            ? `highlight-confirmed ${seg.isActive ? 'highlight-confirmed-active' : ''}`
            : isConflicting
            ? `highlight-conflicting ${seg.isActive ? 'highlight-conflicting-active' : ''}`
            : `highlight-unclear ${seg.isActive ? 'highlight-unclear-active' : ''}`;
          const statusLabel = isConfirmed ? 'Confirmed' : isConflicting ? 'Conflicting' : 'Unclear';

          return (
            <mark
              key={`${seg.id}-${idx}`}
              data-req-id={seg.id}
              onClick={() => onSelectRequirement?.(seg.id)}
              title={`${statusLabel}: ${seg.label} (click to highlight in review)`}
              className={classes}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectRequirement?.(seg.id);
                }
              }}
            >
              {seg.text}
            </mark>
          );
        })}
      </div>

      <div className="px-5 py-3 border-t border-ink-100 bg-ink-50/50 flex flex-wrap items-center justify-between gap-2 text-[11px] text-ink-600 tabular-nums">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-confirmed-bg border border-confirmed-solid" />
            Confirmed ({confirmedCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-unclear-bg border border-unclear-solid border-dashed" />
            Unclear ({unclearCount})
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-conflict-bg border border-conflict-solid" />
            Conflicts ({conflictingCount})
          </span>
        </div>
        <span className="text-ink-400">Click highlight to jump</span>
      </div>
    </div>
  );
}
