import { Mail } from 'lucide-react';
import { formatQuestionsForClient } from '../../../utils/formatters';
import { CopyButton } from '../../common/CopyButton';

export function ClientMessageComposer({ questions = [], projectTitle }) {
  const message = formatQuestionsForClient(questions, projectTitle);
  const includedOpenCount = questions.filter(
    (q) => q.includeInMessage !== false && !q.answer?.trim()
  ).length;

  return (
    <div className="bg-ink-900 text-white rounded-xl p-4 sm:p-5 space-y-3 shadow-card">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Mail className="w-4 h-4 text-brand-200" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold">Client Follow-Up Draft</h3>
            <p className="text-xs text-ink-400">
              {includedOpenCount === 0
                ? 'All selected questions are resolved.'
                : `${includedOpenCount} checked open ${includedOpenCount === 1 ? 'question' : 'questions'} ready to send`}
            </p>
          </div>
        </div>
        <CopyButton
          text={message}
          label="Copy message"
          copiedLabel="Copied message"
          toastMessage="Client follow-up message copied"
          variant="secondary"
          size="xs"
          id="client-message"
          className="bg-white text-ink-900 hover:bg-ink-100 border-white"
        />
      </div>

      <pre className="p-3.5 rounded-lg bg-ink-950/70 border border-white/10 text-xs font-mono text-slate-200 whitespace-pre-wrap leading-relaxed max-h-52 overflow-y-auto subtle-scrollbar">
        {message}
      </pre>
    </div>
  );
}
