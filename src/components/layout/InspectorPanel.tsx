import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';

interface InspectorPanelProps {
  title: string;
  children: ReactNode;
}

function useIsMobileViewport(): boolean {
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false,
  );

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const handleChange = () => setIsMobile(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  return isMobile;
}

export function InspectorPanel({ title, children }: InspectorPanelProps) {
  const { inspectorOpen, setInspectorOpen } = useStudioStore();
  const isMobile = useIsMobileViewport();

  if (isMobile) {
    return (
      <AnimatePresence>
        {inspectorOpen && (
          <>
            {/* Dimmed backdrop — tap outside to close */}
            <motion.div
              key="inspector-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setInspectorOpen(false)}
              className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px]"
            />

            {/* Slide-up iOS-style bottom sheet */}
            <motion.aside
              key="inspector-sheet"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 420, damping: 38 }}
              className="fixed inset-x-0 bottom-0 z-50 flex max-h-[75dvh] flex-col overflow-hidden rounded-t-3xl border-t border-hairline bg-surface shadow-2xl"
            >
              {/* Handle pill */}
              <div className="flex justify-center pt-2.5 pb-1">
                <div className="h-1 w-10 rounded-full bg-hairline-strong" />
              </div>

              {/* Sheet header */}
              <div className="flex h-10 shrink-0 items-center justify-between border-b border-hairline px-4">
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary">
                  {title}
                </span>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  className="cursor-pointer rounded-md p-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
                  aria-label="Close inspector"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Scrollable controls */}
              <div
                className="flex-1 space-y-5 overflow-y-auto px-4 pt-4"
                style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
              >
                {children}
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    );
  }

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