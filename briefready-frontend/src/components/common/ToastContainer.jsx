import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';

const STYLES = {
  success: {
    wrap: 'bg-ink-900 text-white border-ink-800',
    icon: CheckCircle2,
    iconClass: 'text-emerald-400',
  },
  error: {
    wrap: 'bg-rose-950 text-white border-rose-800',
    icon: AlertTriangle,
    iconClass: 'text-rose-400',
  },
  info: {
    wrap: 'bg-white text-ink-900 border-ink-200 shadow-elevated',
    icon: Info,
    iconClass: 'text-brand-700',
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();
  if (!toasts.length) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((toast) => {
        const meta = STYLES[toast.type] || STYLES.info;
        const Icon = meta.icon;
        return (
          <div
            key={toast.id}
            className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border shadow-elevated text-sm animate-fade-in ${meta.wrap}`}
            role="status"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="opacity-70 hover:opacity-100 p-0.5 rounded"
              aria-label="Dismiss notification"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
