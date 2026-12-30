import { useState } from 'react';
import { Check, Cpu, Loader2, Sparkles } from 'lucide-react';
import { Modal } from '../../ui/Modal';
import { Button } from '../../ui/Button';
import { ErrorBanner } from '../../common/ErrorBanner';
import { analysisService } from '../../../services/analysisService';

export function ReplyMatcherModal({ isOpen, onClose, openQuestions = [], onApplyMatches }) {
  const [replyText, setReplyText] = useState('');
  const [mode, setMode] = useState('rules');
  const [isMatching, setIsMatching] = useState(false);
  const [error, setError] = useState(null);
  const [matches, setMatches] = useState(null);
  const [engineLabel, setEngineLabel] = useState('');
  const [fallbackNote, setFallbackNote] = useState('');

  const handleMatch = async () => {
    setError(null);
    if (replyText.trim().length < 3) {
      setError('Paste the client reply message before matching.');
      return;
    }
    setIsMatching(true);
    try {
      const res = await analysisService.matchClientReplies({
        replyText,
        questions: openQuestions.map((q) => ({
          id: q.id,
          question: q.question,
          reason: q.reason,
        })),
        mode,
      });
      setMatches(res.matches || []);
      setEngineLabel(res.engine || 'Built-in Engine');
      setFallbackNote(res.usedFallback ? res.fallbackNote || '' : '');
    } catch (err) {
      setError(err.message || 'Could not match client reply.');
    } finally {
      setIsMatching(false);
    }
  };

  const handleApply = () => {
    if (!matches?.length) return;
    onApplyMatches(matches);
    setReplyText('');
    setMatches(null);
    setError(null);
    onClose();
  };

  const qById = new Map(openQuestions.map((q) => [q.id, q]));

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Paste Client Reply to Auto-Fill Answers" maxWidth="max-w-2xl">
      <div className="space-y-4">
        <p className="text-xs text-ink-600 leading-relaxed">
          Paste the client&apos;s reply email or chat message (numbered replies like <span className="font-mono">1. ...</span> work best). BriefReady matches answers to your open questions and updates the brief automatically.
        </p>

        <div className="inline-flex items-center p-1 rounded-lg bg-ink-100">
          {[
            { id: 'rules', label: 'Built-in', icon: Cpu },
            { id: 'ai', label: 'Smart AI', icon: Sparkles },
          ].map((opt) => {
            const Icon = opt.icon;
            const active = mode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setMode(opt.id);
                  setError(null);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                  active
                    ? 'bg-white text-ink-900 shadow-card'
                    : 'text-ink-600 hover:text-ink-900'
                }`}
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <textarea
          rows={6}
          value={replyText}
          onChange={(e) => {
            setReplyText(e.target.value);
            setMatches(null);
            setError(null);
          }}
          placeholder={`Example:\n1. We need 5 pages: Home, Shop, Product, About, Contact.\n2. Target launch date is March 15, 2027.\n3. Budget is around $4,000 USD.`}
          className="w-full px-3.5 py-2.5 text-sm bg-ink-50/60 border border-ink-200 rounded-xl focus:bg-white focus:border-brand-700 resize-y"
        />

        {error && <ErrorBanner message={error} />}

        <div className="flex justify-end">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            disabled={isMatching || openQuestions.length === 0}
            icon={isMatching ? Loader2 : Check}
            onClick={handleMatch}
          >
            {isMatching ? 'Matching...' : 'Match Answers'}
          </Button>
        </div>

        {matches && (
          <div className="space-y-3 pt-3 border-t border-ink-200">
            {fallbackNote && (
              <p className="rounded-lg bg-ink-100 px-3 py-2 text-[11px] text-ink-600">
                {fallbackNote}
              </p>
            )}
            <p className="text-xs font-semibold text-ink-800">
              {matches.length === 0
                ? 'No confident matches found. Try numbering the client answers (1., 2., 3.) or switching to Smart AI.'
                : `Found ${matches.length} matched ${matches.length === 1 ? 'answer' : 'answers'} (${engineLabel}):`}
            </p>
            <div className="space-y-2.5 max-h-60 overflow-y-auto subtle-scrollbar pr-1">
              {matches.map((m, idx) => {
                const q = qById.get(m.questionId);
                return (
                  <div key={m.questionId} className="p-3 rounded-lg bg-ink-50 border border-ink-200 space-y-1.5">
                    <p className="text-xs font-semibold text-ink-800">
                      Q: {q?.question || m.questionId}
                    </p>
                    <input
                      type="text"
                      value={m.answer}
                      onChange={(e) => {
                        const val = e.target.value;
                        setMatches((prev) =>
                          prev.map((item, i) => (i === idx ? { ...item, answer: val } : item))
                        );
                      }}
                      className="w-full px-2.5 py-1.5 text-xs bg-white border border-ink-200 rounded-md focus:border-brand-700"
                    />
                  </div>
                );
              })}
            </div>

            {matches.length > 0 && (
              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="ghost" size="sm" onClick={onClose}>
                  Cancel
                </Button>
                <Button type="button" variant="primary" size="sm" icon={Check} onClick={handleApply}>
                  Apply {matches.length} {matches.length === 1 ? 'Answer' : 'Answers'} to Brief
                </Button>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
