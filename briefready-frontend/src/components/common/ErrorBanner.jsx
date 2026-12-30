import { AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';

export function ErrorBanner({ title = 'Something went wrong', message, onRetry, className = '' }) {
  return (
    <div
      role="alert"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-missing-bg border border-missing-border text-missing-text ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-missing-solid shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold text-ink-900">{title}</p>
          {message && <p className="text-sm text-missing-text mt-0.5 leading-relaxed">{message}</p>}
        </div>
      </div>
      {onRetry && (
        <Button variant="dangerOutline" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
