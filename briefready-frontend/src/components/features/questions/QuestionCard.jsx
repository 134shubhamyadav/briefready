import { useState } from 'react';
import { ArrowRight, CheckCircle2, Trash2 } from 'lucide-react';
import { PRIORITY_LEVELS } from '../../../constants/taxonomy';
import { Badge } from '../../ui/Badge';
import { Button } from '../../ui/Button';

export function QuestionCard({
  question,
  index,
  onUpdate,
  onDelete,
  onResolveAnswer,
}) {
  const [answerDraft, setAnswerDraft] = useState(question.answer || '');
  const priority = PRIORITY_LEVELS[question.priority] || PRIORITY_LEVELS.medium;
  const isAnswered = Boolean(question.answer?.trim());

  const handleSaveAnswer = () => {
    if (!answerDraft.trim()) return;
    onResolveAnswer?.(question, answerDraft.trim());
  };

  return (
    <div
      className={`bg-white border rounded-xl p-4 space-y-3 transition-colors shadow-card ${
        isAnswered ? 'border-emerald-200 bg-emerald-50/20' : 'border-ink-200'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <input
            type="checkbox"
            checked={question.includeInMessage !== false}
            onChange={(e) => onUpdate?.(question.id, { includeInMessage: e.target.checked })}
            className="mt-1 w-4 h-4 rounded border-ink-300 text-brand-700 focus:ring-brand-600 cursor-pointer"
            aria-label={`Include question ${index + 1} in client message`}
          />
          <div className="space-y-1.5 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-mono text-ink-400">Q{index + 1}</span>
              <Badge className={priority.badgeClass} size="xs">
                {priority.label} priority
              </Badge>
              {isAnswered && (
                <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200" size="xs">
                  <CheckCircle2 className="w-3 h-3" />
                  Answered
                </Badge>
              )}
            </div>
            <p className="text-sm font-medium text-ink-900 leading-snug">{question.question}</p>
            {question.reason && (
              <p className="text-xs text-ink-500">{question.reason}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete?.(question.id)}
          className="p-1.5 rounded-md text-ink-400 hover:text-rose-700 hover:bg-rose-50 shrink-0"
          aria-label="Remove question"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="pl-6 space-y-2">
        <label className="block text-[11px] font-medium text-ink-600">
          Client answer (promotes resolved item to Confirmed brief)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={answerDraft}
            onChange={(e) => setAnswerDraft(e.target.value)}
            placeholder="Record the client's reply here..."
            className="flex-1 px-3 py-1.5 text-sm bg-white border border-ink-200 rounded-lg focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            onKeyDown={(e) => {
              if (e.key === 'Enter' && answerDraft.trim()) {
                e.preventDefault();
                handleSaveAnswer();
              }
            }}
          />
          <Button
            variant={isAnswered ? 'secondary' : 'dark'}
            size="sm"
            disabled={!answerDraft.trim() || answerDraft.trim() === (question.answer || '').trim()}
            onClick={handleSaveAnswer}
            iconRight={ArrowRight}
          >
            {isAnswered ? 'Update answer' : 'Apply to brief'}
          </Button>
        </div>
      </div>
    </div>
  );
}
