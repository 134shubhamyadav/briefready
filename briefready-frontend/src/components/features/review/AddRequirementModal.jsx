import { useState } from 'react';
import { REQUIREMENT_CATEGORIES } from '../../../constants/taxonomy';
import { Button } from '../../ui/Button';
import { Modal } from '../../ui/Modal';

export function AddRequirementModal({ isOpen, onClose, onAdd }) {
  const [title, setTitle] = useState('');
  const [status, setStatus] = useState('confirmed');
  const [category, setCategory] = useState('Feature');
  const [quote, setQuote] = useState('');
  const [conflictQuote, setConflictQuote] = useState('');
  const [rationale, setRationale] = useState('');
  const [error, setError] = useState('');

  const reset = () => {
    setTitle('');
    setStatus('confirmed');
    setCategory('Feature');
    setQuote('');
    setConflictQuote('');
    setRationale('');
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter a short summary for this item.');
      return;
    }
    onAdd({
      id: `req_${Math.random().toString(36).slice(2, 9)}`,
      title: title.trim(),
      status,
      category,
      quote: quote.trim() || null,
      conflictQuote: status === 'conflicting' ? conflictQuote.trim() || null : null,
      rationale: rationale.trim() || 'Added manually during human review.',
      briefField: category === 'Date' ? 'timeline' : category === 'Deliverable' ? 'scope' : null,
    });
    reset();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Add Requirement Manually"
      description="Capture an explicit detail, ambiguous term, or missing decision not caught automatically."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-ink-700 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-ink-200 rounded-lg bg-white"
            >
              <option value="confirmed">Confirmed</option>
              <option value="unclear">Unclear</option>
              <option value="conflicting">Conflicting</option>
              <option value="missing">Missing</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-ink-700 mb-1">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-ink-200 rounded-lg bg-white"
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
          <label className="block text-xs font-medium text-ink-700 mb-1">Title *</label>
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="e.g., Blog RSS feed requested"
            className="w-full px-3 py-2 text-sm border border-ink-200 rounded-lg"
          />
          {error && <p className="mt-1 text-xs text-missing-text">{error}</p>}
        </div>

        <div>
          <label className="block text-xs font-medium text-ink-700 mb-1">
            Original Quote (optional)
          </label>
          <input
            type="text"
            value={quote}
            onChange={(e) => setQuote(e.target.value)}
            placeholder="Paste the exact phrase from the client request"
            className="w-full px-3 py-2 text-sm font-mono border border-ink-200 rounded-lg"
          />
        </div>

        {status === 'conflicting' && (
          <div>
            <label className="block text-xs font-semibold text-conflict-text mb-1">
              Contradicting Phrase (optional)
            </label>
            <input
              type="text"
              value={conflictQuote}
              onChange={(e) => setConflictQuote(e.target.value)}
              placeholder="Paste the second phrase that conflicts with the first"
              className="w-full px-3 py-2 text-sm font-mono border border-conflict-border bg-conflict-bg/50 rounded-lg"
            />
          </div>
        )}

        <div>
          <label className="block text-xs font-medium text-ink-700 mb-1">Notes / Rationale</label>
          <textarea
            rows={2}
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            placeholder="Why is this confirmed, unclear, or missing?"
            className="w-full px-3 py-2 text-sm border border-ink-200 rounded-lg resize-none"
          />
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <Button
            variant="secondary"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancel
          </Button>
          <Button variant="primary" type="submit">
            Add item
          </Button>
        </div>
      </form>
    </Modal>
  );
}
