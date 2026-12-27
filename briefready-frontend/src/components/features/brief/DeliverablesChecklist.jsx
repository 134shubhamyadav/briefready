import { useState } from 'react';
import { CheckSquare, Plus, Square, Trash2 } from 'lucide-react';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';
import { ProgressBar } from '../../ui/ProgressBar';

export function DeliverablesChecklist({ checklist = [], onToggle, onAdd, onDelete }) {
  const [newItemText, setNewItemText] = useState('');
  const [newItemConfirmed, setNewItemConfirmed] = useState(true);
  const [filter, setFilter] = useState('all');

  const completedCount = checklist.filter((i) => i.completed).length;
  const pct = checklist.length ? Math.round((completedCount / checklist.length) * 100) : 0;

  const visibleItems = checklist.filter((item) => {
    if (filter === 'confirmed') return item.confirmed;
    if (filter === 'tbc') return !item.confirmed;
    return true;
  });

  const handleAdd = (e) => {
    e.preventDefault();
    if (!newItemText.trim()) return;
    onAdd?.({
      id: `chk_${Math.random().toString(36).slice(2, 9)}`,
      text: newItemText.trim(),
      confirmed: newItemConfirmed,
      completed: false,
      linkedRequirementId: null,
    });
    setNewItemText('');
  };

  return (
    <div className="bg-white border border-ink-200 rounded-xl p-4 sm:p-5 shadow-card space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-ink-900">Deliverables Checklist</h3>
          <p className="text-xs text-ink-500">
            {completedCount} of {checklist.length} deliverables checked off ({pct}%)
          </p>
        </div>

        <div className="inline-flex items-center p-0.5 rounded-lg bg-ink-100 border border-ink-200 text-xs">
          {[
            { value: 'all', label: 'All' },
            { value: 'confirmed', label: 'Confirmed' },
            { value: 'tbc', label: 'To be confirmed' },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setFilter(opt.value)}
              className={`px-2 py-1 rounded-md font-medium transition-colors ${
                filter === opt.value
                  ? 'bg-white text-ink-900 shadow-sm'
                  : 'text-ink-600 hover:text-ink-900'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <ProgressBar value={pct} tone="emerald" label="Deliverables checklist completion" />

      {visibleItems.length === 0 ? (
        <p className="text-xs text-ink-500 text-center py-6 bg-ink-50 rounded-lg border border-dashed border-ink-200">
          No checklist items match this filter.
        </p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {visibleItems.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-3 py-2.5 group"
            >
              <button
                type="button"
                onClick={() => onToggle?.(item.id)}
                className="flex items-start gap-2.5 text-left flex-1 min-w-0"
              >
                {item.completed ? (
                  <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <Square className="w-4 h-4 text-ink-400 shrink-0 mt-0.5" />
                )}
                <span
                  className={`text-sm leading-snug ${
                    item.completed ? 'text-ink-400 line-through' : 'text-ink-800'
                  }`}
                >
                  {item.text}
                </span>
              </button>

              <div className="flex items-center gap-2 shrink-0">
                {item.confirmed ? (
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200" size="xs">
                    Confirmed
                  </Badge>
                ) : (
                  <Badge className="bg-amber-50 text-amber-800 border-amber-200" size="xs">
                    To be confirmed
                  </Badge>
                )}
                <button
                  type="button"
                  onClick={() => onDelete?.(item.id)}
                  className="p-1 rounded text-ink-400 hover:text-rose-700 hover:bg-rose-50 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
                  aria-label={`Remove ${item.text}`}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={handleAdd} className="pt-3 border-t border-ink-100 flex flex-col sm:flex-row gap-2">
        <input
          type="text"
          value={newItemText}
          onChange={(e) => setNewItemText(e.target.value)}
          placeholder="Add a deliverable or sign-off item..."
          className="flex-1 px-3 py-1.5 text-sm border border-ink-200 rounded-lg focus:border-brand-600"
        />
        <select
          value={newItemConfirmed ? 'confirmed' : 'tbc'}
          onChange={(e) => setNewItemConfirmed(e.target.value === 'confirmed')}
          className="px-2.5 py-1.5 text-xs font-medium border border-ink-200 rounded-lg bg-white text-ink-700"
          aria-label="Deliverable confirmation status"
        >
          <option value="confirmed">Confirmed</option>
          <option value="tbc">To be confirmed</option>
        </select>
        <Button type="submit" variant="secondary" size="sm" icon={Plus}>
          Add
        </Button>
      </form>
    </div>
  );
}
