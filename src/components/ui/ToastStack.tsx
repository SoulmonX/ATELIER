import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertTriangle, AlertCircle, Info, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import type { ToastItem } from '../../types/studio';

const TONE_ICON: Record<ToastItem['tone'], typeof Info> = {
  info: Info,
  success: CheckCircle2,
  warning: AlertTriangle,
  error: AlertCircle,
};

const TONE_COLOR: Record<ToastItem['tone'], string> = {
  info: 'text-ink-secondary',
  success: 'text-success',
  warning: 'text-warning',
  error: 'text-danger',
};

export function ToastStack() {
  const { toasts, dismissToast } = useStudioStore();

  return (
    <div className="pointer-events-none fixed top-15 right-4 z-50 flex flex-col gap-2">
      <AnimatePresence mode="popLayout">
        {toasts.map((toast) => {
          const Icon = TONE_ICON[toast.tone];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, x: 24, scale: 0.96 }}
              animate={{ opacity: 1, x: 0, scale: 1 }}
              exit={{ opacity: 0, x: 20, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 450, damping: 32 }}
              className="studio-glass pointer-events-auto flex max-w-xs items-center gap-2.5 rounded-xl border border-hairline px-3.5 py-2.5 shadow-lg"
            >
              <Icon className={`h-4 w-4 shrink-0 ${TONE_COLOR[toast.tone]}`} />
              <span className="text-xs font-medium text-ink">{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="ml-1 cursor-pointer rounded p-0.5 text-ink-muted hover:text-ink"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}