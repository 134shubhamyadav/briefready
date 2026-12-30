import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, Copy, FileQuestion } from 'lucide-react';
import { WorkspaceLayout } from '../layouts/WorkspaceLayout';
import { parseShareClarificationHash } from '../utils/shareCodec';
import { PRIORITY_LEVELS } from '../constants/taxonomy';
import { ROUTES } from '../constants/routes';
import { Button } from '../components/ui/Button';
import { ProgressBar } from '../components/ui/ProgressBar';
import { EmptyState } from '../components/common/EmptyState';
import { CopyButton } from '../components/common/CopyButton';

function getShareStorageKey(hash) {
  return `briefready_share_answers_${(hash || '').slice(-24)}`;
}

export function ShareClarificationPage() {
  const location = useLocation();
  const payload = useMemo(() => parseShareClarificationHash(location.hash), [location.hash]);
  const storageKey = useMemo(() => getShareStorageKey(location.hash), [location.hash]);
  const [answers, setAnswers] = useState(() => {
    try {
      const raw = sessionStorage.getItem(getShareStorageKey(location.hash));
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    if (!payload) return;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(answers));
    } catch {
      // Ignore storage failure
    }
  }, [answers, payload, storageKey]);

  if (!payload) {
    return (
      <WorkspaceLayout>
        <div className="max-w-xl mx-auto px-4 py-16">
          <EmptyState
            icon={FileQuestion}
            title="Invalid or empty clarification link"
            description="Ask your project lead to generate a fresh share link from their BriefReady Questions tab."
            action={
              <Link to={ROUTES.HOME}>
                <Button variant="primary">Go to BriefReady</Button>
              </Link>
            }
          />
        </div>
      </WorkspaceLayout>
    );
  }

  const formattedReply = payload.questions
    .map((q, idx) => {
      const val = (answers[q.id] || '').trim();
      return `${idx + 1}. ${val || 'To be confirmed'}`;
    })
    .join('\n');

  const answeredCount = payload.questions.filter((q) => (answers[q.id] || '').trim()).length;
  const pct = payload.questions.length
    ? Math.round((answeredCount / payload.questions.length) * 100)
    : 0;

  return (
    <WorkspaceLayout>
      <div className="max-w-2xl w-full mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="space-y-3 border-b border-ink-200 pb-5">
          <div className="space-y-1.5">
            <p className="font-mono text-xs text-brand-700">Client Clarification Form</p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-ink-900">
              {payload.title}
            </h1>
            <p className="text-sm text-ink-600">
              {payload.clientName ? `Hi ${payload.clientName}, p` : 'P'}lease answer the questions below to finalize the project scope. Your answers auto-save locally in this browser until you copy and send them back.
            </p>
          </div>
          {payload.questions.length > 0 && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-ink-500 tabular-nums">
                <span>{answeredCount} of {payload.questions.length} answered ({pct}%)</span>
                {answeredCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setAnswers({})}
                    className="text-ink-500 hover:text-missing-text underline underline-offset-2"
                  >
                    Clear answers
                  </button>
                )}
              </div>
              <ProgressBar value={pct} tone={pct === 100 ? 'emerald' : 'amber'} height="h-1.5" />
            </div>
          )}
        </div>

        {payload.questions.length === 0 ? (
          <div className="bg-confirmed-bg border border-confirmed-border rounded-xl p-6 text-center space-y-2">
            <CheckCircle2 className="w-6 h-6 text-confirmed-solid mx-auto" />
            <p className="text-sm font-semibold text-confirmed-text">No open questions remaining!</p>
          </div>
        ) : (
          <div className="space-y-4">
            {payload.questions.map((q, idx) => (
              <div key={q.id} className="bg-white border border-ink-200 rounded-xl p-5 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <label htmlFor={`share-q-${q.id}`} className="text-sm font-semibold text-ink-900 leading-snug">
                    <span className="font-mono text-brand-700 mr-2 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    {q.question}
                  </label>
                  <span className={`text-[11px] font-semibold shrink-0 ${PRIORITY_LEVELS[q.priority]?.badgeClass || 'text-ink-600'}`}>
                    {PRIORITY_LEVELS[q.priority]?.label || 'Medium'}
                  </span>
                </div>
                <textarea
                  id={`share-q-${q.id}`}
                  rows={2}
                  value={answers[q.id] || ''}
                  onChange={(e) =>
                    setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                  }
                  placeholder="Type your answer..."
                  className="w-full px-3 py-2 text-sm bg-ink-50/50 border border-ink-200 rounded-lg focus:bg-white focus:border-brand-700 resize-y"
                />
              </div>
            ))}

            <div className="bg-ink-950 text-white rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-display text-sm font-semibold">Ready to send back</p>
                  <p className="text-xs text-ink-400 tabular-nums">
                    {answeredCount} of {payload.questions.length} answered
                  </p>
                </div>
                <CopyButton
                  text={formattedReply}
                  label="Copy Answers"
                  copiedLabel="Copied!"
                  toastMessage="Answers copied — paste into email or WhatsApp reply"
                  variant="secondary"
                  size="sm"
                  id="share-copy-reply"
                  icon={Copy}
                  className="bg-white text-ink-900 hover:bg-ink-100 border-white"
                />
              </div>
              <pre className="p-3 rounded-lg bg-black/30 border border-white/10 text-xs font-mono text-ink-100 whitespace-pre-wrap leading-relaxed">
                {formattedReply}
              </pre>
            </div>
          </div>
        )}
      </div>
    </WorkspaceLayout>
  );
}
