import type { ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

interface InspectorPanelProps {
  title: string;
  children: ReactNode;
}

export function InspectorPanel({ title, children }: InspectorPanelProps) {
  const { inspectorOpen, setInspectorOpen } = useStudioStore();

  return (
    <AnimatePresence initial={false}>
      {inspectorOpen && (
        <motion.aside
          initial={{ x: 320, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 320, opacity: 0 }}
          transition={{ type: 'spring', stiffness: 420, damping: 36 }}
          className="studio-glass z-20 m-3 ml-0 flex w-[300px] shrink-0 flex-col overflow-hidden rounded-2xl border border-hairline shadow-xl"
        >
          <div className="flex h-11 shrink-0 items-center justify-between border-b border-hairline px-4">
            <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary">
              {title}
            </span>
            <button
              type="button"
              onClick={() => setInspectorOpen(false)}
              className="cursor-pointer rounded-md p-1 text-ink-muted hover:bg-elevated hover:text-ink"
              aria-label="Close inspector"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4 pb-20">{children}</div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}