import { useState } from 'react';
import { Pencil, Quote, Trash2, Check, X } from 'lucide-react';
import { REQUIREMENT_CATEGORIES, STATUS_META } from '../../../constants/taxonomy';
import { StatusBadge } from '../../common/StatusBadge';
import { Button } from '../../ui/Button';

export function RequirementCard({
  requirement,
  isActive,
  onSelect,
  onUpdate,
  onDelete,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draft, setDraft] = useState({
    title: requirement.title,
    status: requirement.status,
    category: requirement.category,
    rationale: requirement.rationale || '',
    quote: requirement.quote || '',
  });

  const meta = STATUS_META[requirement.status] || STATUS_META.missing;

  const handleSave = () => {
    if (!draft.title.trim()) return;
    onUpdate?.(requirement.id, {
      title: draft.title.trim(),
      status: draft.status,
      category: draft.category,
      rationale: draft.rationale.trim(),
      quote: draft.quote.trim() || null,
    });
    setIsEditing(false);
  };

  if (isEditing) {
    return (
      <div className="bg-white border-2 border-brand-300 rounded-xl p-4 space-y-3 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div>
            <label className="block text-[11px] font-medium text-ink-600 mb-1">Status</label>
            <select
              value={draft.status}
              onChange={(e) => setDraft({ ...draft, status: e.target.value })}
              className="w-full px-2.5 py-1.5 text-sm border border-ink-200 rounded-lg bg-white"
            >
              <option value="confirmed">Confirmed</option>
              <option value="unclear">Unclear</option>
              <option value="missing">Missing</option>
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-medium text-ink-600 mb-1">Category</label>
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
          <label className="block text-[11px] font-medium text-ink-600 mb-1">Point Title</label>
          <input
            type="text"
            value={draft.title}
            onChange={(e) => setDraft({ ...draft, title: e.target.value })}
            className="w-full px-2.5 py-1.5 text-sm border border-ink-200 rounded-lg"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-ink-600 mb-1">
            Quoted phrase (optional, exact wording from request)
          </label>
          <input
            type="text"
            value={draft.quote}
            onChange={(e) => setDraft({ ...draft, quote: e.target.value })}
            className="w-full px-2.5 py-1.5 text-sm font-mono border border-ink-200 rounded-lg"
            placeholder="Exact quote from original request..."
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-ink-600 mb-1">Why this matters</label>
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
      onClick={() => requirement.quote && onSelect?.(requirement.id)}
      className={`group bg-white border border-ink-200 border-l-4 ${meta.accentBorder} rounded-xl p-4 transition-all ${
        requirement.quote ? 'cursor-pointer' : ''
      } ${
        isActive
          ? 'ring-2 ring-brand-500/35 border-brand-300 shadow-elevated'
          : 'hover:border-slate-300 shadow-card'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <StatusBadge status={requirement.status} size="xs" />
          <span className="text-[11px] font-medium text-ink-500 bg-ink-100 px-2 py-0.5 rounded-full">
            {requirement.category}
          </span>
        </div>

        <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
          <select
            value={requirement.status}
            onClick={(e) => e.stopPropagation()}
            onChange={(e) => onUpdate?.(requirement.id, { status: e.target.value })}
            aria-label="Change requirement status"
            className="text-[11px] font-medium px-1.5 py-1 rounded border border-ink-200 bg-ink-50 text-ink-700 hover:bg-white cursor-pointer"
          >
            <option value="confirmed">Confirmed</option>
            <option value="unclear">Unclear</option>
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
            className="p-1.5 rounded-md text-ink-400 hover:text-rose-700 hover:bg-rose-50"
            aria-label="Delete requirement"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      <h3 className="mt-2.5 text-sm font-semibold text-ink-900">{requirement.title}</h3>

      {requirement.quote && (
        <blockquote className="mt-2 flex items-start gap-2 px-3 py-2 rounded-lg bg-ink-50 border border-ink-100 text-xs font-mono text-ink-700">
          <Quote className="w-3.5 h-3.5 text-ink-400 shrink-0 mt-0.5" aria-hidden="true" />
          <span className="break-words">&ldquo;{requirement.quote}&rdquo;</span>
        </blockquote>
      )}

      {requirement.rationale && (
        <p className="mt-2 text-xs leading-relaxed text-ink-600">{requirement.rationale}</p>
      )}

      {!requirement.quote && requirement.status === 'missing' && (
        <p className="mt-2 text-[11px] font-medium text-rose-700">
          No quote available — not stated in the client request.
        </p>
      )}
    </article>
  );
}
