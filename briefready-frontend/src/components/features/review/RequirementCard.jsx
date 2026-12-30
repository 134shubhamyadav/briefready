import { useState } from 'react';
import { AlertTriangle, HelpCircle, Pencil, Quote, Trash2, Check, X } from 'lucide-react';
import { REQUIREMENT_CATEGORIES } from '../../../constants/taxonomy';
import { StatusBadge } from '../../common/StatusBadge';
import { Button } from '../../ui/Button';

export function RequirementCard({
  requirement,
  isActive,
  onSelect,
  onUpdate,
  onDelete,
  onAskQuestion,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({
    title: requirement.title,
    status: requirement.status,
    category: requirement.category,
    rationale: requirement.rationale || '',
    quote: requirement.quote || '',
    conflictQuote: requirement.conflictQuote || '',
  });

  const handleSave = () => {
    if (!draft.title.trim()) return;
    onUpdate?.(requirement.id, {
      title: draft.title.trim(),
      status: draft.status,
      category: draft.category,
      rationale: draft.rationale.trim(),
      quote: draft.quote.trim() || null,
      conflictQuote: draft.status === 'conflicting' ? draft.conflictQuote.trim() || null : null,
    });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="bg-white border border-brand-400 rounded-xl p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-semibold text-ink-600 mb-1">Status</label>
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
              className="w-full px-2.5 py-1.5 text-sm border border-ink-200 rounded-lg bg-white"
            >
              <option value="confirmed">Confirmed</option>
              <option value="unclear">Unclear</option>
              <option value="conflicting">Conflicting</option>
              <option value="missing">Missing</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-ink-600 mb-1">Category</label>
            <select
              value={draft.category}
              onChange={(e) => setDraft({ ...draft, category: e.target.value })}
              className="w-full px-2.5 py-1.5 text-sm border border-ink-200 rounded-lg bg-white"
            >
              {REQUIREMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-ink-600 mb-1">Point title</label>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="w-full px-2.5 py-1.5 text-sm border border-ink-200 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-[11px] font-semibold text-ink-600 mb-1">
            Quoted phrase (exact wording from request)
          </label>
          <input
            type="text"
            value={draft.quote}
            onChange={(e) => setDraft({ ...draft, quote: e.target.value })}
            className="w-full px-2.5 py-1.5 text-sm font-mono border border-ink-200 rounded-lg"
            placeholder="Exact quote from original request..."
          />
        </div>
        {draft.status === 'conflicting' && (
          <div>
            <label className="block text-[11px] font-semibold text-conflict-text mb-1">
              Contradicting phrase (exact wording from request)
            </label>
            <input
              type="text"
              value={draft.conflictQuote}
              onChange={(e) => setDraft({ ...draft, conflictQuote: e.target.value })}
              className="w-full px-2.5 py-1.5 text-sm font-mono border border-conflict-border bg-conflict-bg/50 rounded-lg"
              placeholder="Second quote that conflicts with the first..."
            />
          </div>
        )}
        <div>
          <label className="block text-[11px] font-semibold text-ink-600 mb-1">Why this matters</label>
          <textarea
            rows={2}
            value={draft.rationale}
            onChange={(e) => setDraft({ ...draft, rationale: e.target.value })}
            className="w-full px-2.5 py-1.5 text-sm border border-ink-200 rounded-lg resize-none"
          />
        </div>
        <div className="flex items-center justify-end gap-2">
          <Button variant="ghost" size="xs" icon={X} onClick={() => setIsEditing(false)}>
            Cancel
          </Button>
          <Button variant="primary" size="xs" icon={Check} onClick={handleSave}>
            Save changes
          </Button>
        </div>
      </div>
    );
  }

  return (
    <article
      data-card-id={requirement.id}
      onClick={() => (requirement.quote || requirement.conflictQuote) && onSelect?.(requirement.id)}
      className={`group bg-white border rounded-xl p-4 transition-all duration-200 ${
        requirement.quote || requirement.conflictQuote ? 'cursor-pointer hover:-translate-y-px' : ''
      } ${
        isActive
          ? 'border-brand-700 ring-1 ring-brand-700/30 shadow-card'
          : 'border-ink-200 hover:border-brand-300'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs min-w-0">
          <StatusBadge status={requirement.status} size="xs" />
          <span className="text-ink-300" aria-hidden="true">·</span>
          <span className="text-[11px] font-medium text-ink-500">{requirement.category}</span>
          {typeof requirement.mlConfidence === 'number' && requirement.mlConfidence > 0 && (
            <>
              <span className="text-ink-300" aria-hidden="true">·</span>
              <span
                className="font-mono text-[10px] text-ink-500 tabular-nums"
                title={
                  requirement.mlPredictedStatus && requirement.mlPredictedStatus !== requirement.status
                    ? `Classifier suggested ${requirement.mlPredictedStatus}`
                    : 'Local classifier confidence'
                }
              >
                {requirement.mlDetected ? 'ML · ' : ''}
                {Math.round(requirement.mlConfidence * 100)}%
              </span>
            </>
          )}
        </div>

        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
          <select
            value={requirement.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => {
              const nextStatus = e.target.value;
              onUpdate?.(
                requirement.id,
                nextStatus === 'conflicting'
                  ? { status: nextStatus }
                  : { status: nextStatus, conflictQuote: null }
              );
            }}
            aria-label="Change requirement status"
            className="text-[11px] font-medium px-1.5 py-1 rounded border border-ink-200 bg-ink-50 text-ink-700 hover:bg-white cursor-pointer"
          >
            <option value="confirmed">Confirmed</option>
            <option value="unclear">Unclear</option>
            <option value="conflicting">Conflicting</option>
            <option value="missing">Missing</option>
          </select>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setDraft({
                title: requirement.title,
                status: requirement.status,
                category: requirement.category,
                rationale: requirement.rationale || '',
                quote: requirement.quote || '',
                conflictQuote: requirement.conflictQuote || '',
              });
              setIsEditing(true);
            }}
            className="p-1.5 rounded-md text-ink-400 hover:text-ink-800 hover:bg-ink-100"
            aria-label="Edit requirement"
          >
            <Pencil className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(requirement.id);
            }}
            className="p-1.5 rounded-md text-ink-400 hover:text-missing-text hover:bg-missing-bg"
            aria-label="Delete requirement"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <h3 className="mt-2 font-display text-[15px] font-semibold text-ink-900">
        {requirement.title}
      </h3>

      {requirement.status === 'conflicting' && (requirement.quote || requirement.conflictQuote) ? (
        <div className="mt-2.5 grid grid-cols-1 gap-1.5">
          {requirement.quote && (
            <blockquote className="flex items-start gap-2 px-3 py-2 rounded-lg bg-ink-50 text-xs font-mono text-ink-800">
              <Quote className="w-3.5 h-3.5 text-ink-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">&ldquo;{requirement.quote}&rdquo;</span>
            </blockquote>
          )}
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-conflict-text pl-1">
            <AlertTriangle className="w-3 h-3" aria-hidden="true" />
            <span>Conflicts with</span>
          </div>
          {requirement.conflictQuote && (
            <blockquote className="flex items-start gap-2 px-3 py-2 rounded-lg bg-conflict-bg text-xs font-mono text-conflict-text">
              <Quote className="w-3.5 h-3.5 text-conflict-solid shrink-0 mt-0.5" aria-hidden="true" />
              <span className="break-words">&ldquo;{requirement.conflictQuote}&rdquo;</span>
            </blockquote>
          )}
        </div>
      ) : (
        requirement.quote && (
          <blockquote className="mt-2.5 flex items-start gap-2 px-3 py-2 rounded-lg bg-ink-50 text-xs font-mono text-ink-700">
            <Quote className="w-3.5 h-3.5 text-ink-400 shrink-0 mt-0.5" aria-hidden="true" />
            <span className="break-words">&ldquo;{requirement.quote}&rdquo;</span>
          </blockquote>
        )
      )}

      {requirement.rationale && (
        <p className="mt-2.5 text-xs leading-relaxed text-ink-600">{requirement.rationale}</p>
      )}

      {(requirement.status !== 'confirmed' && onAskQuestion) && (
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-ink-100">
          <span className="text-[11px] text-ink-500">
            {!requirement.quote && requirement.status === 'missing'
              ? 'Not stated in the client request.'
              : 'Needs client confirmation.'}
          </span>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onAskQuestion(requirement);
            }}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700 hover:text-brand-800 transition-colors"
          >
            <HelpCircle className="w-3 h-3" aria-hidden="true" />
            Ask client
          </button>
        </div>
      )}
    </article>
  );
}
