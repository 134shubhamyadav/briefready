import { useEffect, useState } from 'react';
import { ArrowRight, Trash2 } from 'lucide-react';
import { PRIORITY_LEVELS } from '../../../constants/taxonomy';
import { Button } from '../../ui/Button';

export function QuestionCard({
  question,
  index,
  onUpdate,
  onDelete,
  onResolveAnswer,
}) {
  const [answerDraft, setAnswerDraft] = useState(question.answer || '');
  useEffect(() => {
    setAnswerDraft(question.answer || '');
  }, [question.answer]);

  const priority = PRIORITY_LEVELS[question.priority] || PRIORITY_LEVELS.medium;
  const isAnswered = Boolean(question.answer?.trim());

  const handleSaveAnswer = () => {
    if (!answerDraft.trim()) return;
    onResolveAnswer?.(question, answerDraft.trim());
  };

  return (
    <div
      className={`bg-white border rounded-xl p-4 space-y-3 transition-all duration-200 ${
        isAnswered ? 'border-confirmed-border bg-confirmed-bg/25' : 'border-ink-200 hover:border-ink-300'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0 flex-1">
          <input
            type="checkbox"
            checked={question.includeInMessage !== false}
            onChange={(e) => onUpdate?.(question.id, { includeInMessage: e.target.checked })}
            className="mt-1 w-4 h-4 rounded border-ink-300 text-brand-700 focus:ring-brand-700 cursor-pointer accent-[#0f5c4d]"
            aria-label={`Include question ${index + 1} in client message`}
          />
          <div className="space-y-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
              <span className="font-mono text-ink-400 tabular-nums">Q{index + 1}</span>
              <span className="text-ink-300" aria-hidden="true">·</span>
              <span className={`font-semibold ${priority.badgeClass}`}>
                {priority.label} priority
              </span>
              {isAnswered && (
                <>
                  <span className="text-ink-300" aria-hidden="true">·</span>
                  <span className="font-semibold text-confirmed-text">Answered</span>
                </>
              )}
            </div>
            <p className="text-sm font-semibold text-ink-900 leading-snug">{question.question}</p>
            {question.reason && (
              <p className="text-xs text-ink-500">{question.reason}</p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete?.(question.id)}
          className="p-1.5 rounded-md text-ink-400 hover:text-missing-text hover:bg-missing-bg shrink-0"
          aria-label="Remove question"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="pl-6 space-y-2">
        <label className="block text-[11px] font-medium text-ink-500">
          Client answer (promotes resolved item to Confirmed brief)
        </label>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={answerDraft}
            onChange={(e) => setAnswerDraft(e.target.value)}
            placeholder="Record the client's reply here..."
            className="flex-1 px-3 py-1.5 text-sm bg-white border border-ink-200 rounded-lg focus:border-brand-700"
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
