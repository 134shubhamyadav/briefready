import { AlertCircle } from 'lucide-react';
import { Button } from '../ui/Button';

export function ErrorBanner({ title = 'Something went wrong', message, onRetry, className = '' }) {
  return (
    <div
      role="alert"
      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <p className="text-sm font-semibold">{title}</p>
          {message && <p className="text-sm text-rose-800/90 mt-0.5">{message}</p>}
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
