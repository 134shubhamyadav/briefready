import { AnimatePresence, motion } from 'framer-motion';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { SPRING_SNAPPY } from '../ui/MotionPrimitives';

const STYLES = {
  success: {
    wrap: 'bg-ink-900 text-white border-ink-800',
    icon: CheckCircle2,
    iconClass: 'text-[#81baa6]',
  },
  error: {
    wrap: 'bg-missing-text text-white border-missing-solid',
    icon: AlertTriangle,
    iconClass: 'text-[#f2c6bf]',
  },
  info: {
    wrap: 'bg-white text-ink-900 border-ink-200',
    icon: Info,
    iconClass: 'text-brand-700',
  },
};

export function ToastContainer() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const meta = STYLES[toast.type] || STYLES.info;
          const Icon = meta.icon;
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 24, scale: 0.95 }}
              transition={SPRING_SNAPPY}
              className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border shadow-elevated text-sm ${meta.wrap}`}
              role="status"
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${meta.iconClass}`} aria-hidden="true" />
              <p className="flex-1 leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-70 hover:opacity-100 p-0.5 rounded transition-opacity"
                aria-label="Dismiss notification"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
