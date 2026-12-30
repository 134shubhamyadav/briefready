import { useState } from 'react';
import { ExternalLink, Hash, Link2, Mail, MessageSquare } from 'lucide-react';
import {
  formatQuestionsForClient,
  formatQuestionsForSlack,
  formatQuestionsForWhatsApp,
} from '../../../utils/formatters';
import { buildShareClarificationUrl } from '../../../utils/shareCodec';
import { CopyButton } from '../../common/CopyButton';

const CHANNELS = [
  { id: 'email', label: 'Email', icon: Mail },
  { id: 'whatsapp', label: 'WhatsApp', icon: MessageSquare },
  { id: 'slack', label: 'Slack', icon: Hash },
];

export function ClientMessageComposer({ questions = [], projectTitle, project, onToggleAllIncluded }) {
  const [channel, setChannel] = useState('email');

  const message =
    channel === 'whatsapp'
      ? formatQuestionsForWhatsApp(questions, projectTitle)
      : channel === 'slack'
      ? formatQuestionsForSlack(questions, projectTitle)
      : formatQuestionsForClient(questions, projectTitle);

  const openCount = questions.filter((q) => !q.answer?.trim()).length;
  const includedOpenCount = questions.filter(
    (q) => q.includeInMessage !== false && !q.answer?.trim()
  ).length;

  const shareUrl = project ? buildShareClarificationUrl(project) : '';
  const mailtoHref = `mailto:?subject=${encodeURIComponent(
    `Quick clarification: ${projectTitle || 'Project Brief'}`
  )}&body=${encodeURIComponent(message)}`;

  return (
    <div className="bg-ink-950 text-white rounded-xl p-5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="space-y-0.5">
          <h3 className="font-display text-sm font-semibold">Client Follow-Up Draft</h3>
          <p className="text-xs text-ink-400 tabular-nums">
            {includedOpenCount === 0
              ? 'All selected questions are resolved.'
              : `${includedOpenCount} of ${openCount} open ${openCount === 1 ? 'question' : 'questions'} included`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {shareUrl && includedOpenCount > 0 && (
            <CopyButton
              text={shareUrl}
              label="Copy client link"
              copiedLabel="Link copied"
              toastMessage="Private client clarification link copied (no login needed)"
              variant="secondary"
              size="xs"
              id="client-share-link"
              icon={Link2}
              className="bg-white/10 text-white border-white/20 hover:bg-white/20"
            />
          )}
          {channel === 'email' && includedOpenCount > 0 && (
            <a
              href={mailtoHref}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-white/20 bg-white/10 text-white hover:bg-white/20 transition-colors"
            >
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
              Open Mail
            </a>
          )}
          <CopyButton
            text={message}
            label={`Copy ${channel === 'email' ? 'email' : channel === 'whatsapp' ? 'WhatsApp' : 'Slack'}`}
            copiedLabel="Copied"
            toastMessage="Client follow-up message copied"
            variant="secondary"
            size="xs"
            id="client-message"
            className="bg-white text-ink-900 hover:bg-ink-100 border-white"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center p-1 rounded-lg bg-white/10 border border-white/10">
          {CHANNELS.map((ch) => {
            const Icon = ch.icon;
            const active = channel === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setChannel(ch.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors ${
                  active ? 'bg-white text-ink-900' : 'text-ink-300 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3" aria-hidden="true" />
                {ch.label}
              </button>
            );
          })}
        </div>

        {onToggleAllIncluded && openCount > 0 && (
          <div className="flex items-center gap-2 text-[11px] text-ink-300">
            <button
              type="button"
              onClick={() => onToggleAllIncluded(true)}
              className="hover:text-white underline underline-offset-2"
            >
              Select all
            </button>
            <span className="text-white/20">|</span>
            <button
              type="button"
              onClick={() => onToggleAllIncluded(false)}
              className="hover:text-white underline underline-offset-2"
            >
              None
            </button>
          </div>
        )}
      </div>

      <pre className="p-4 rounded-lg bg-black/30 border border-white/10 text-xs font-mono text-ink-100 whitespace-pre-wrap leading-relaxed max-h-52 overflow-y-auto subtle-scrollbar">
        {message}
      </pre>
    </div>
  );
}
