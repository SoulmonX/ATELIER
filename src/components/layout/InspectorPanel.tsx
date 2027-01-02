import { useEffect, useState, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronDown, ChevronUp, X } from 'lucide-react';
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
  const [expanded, setExpanded] = useState(false);

  // Reset back to live-preview split height whenever the sheet closes
  useEffect(() => {
    if (!inspectorOpen) {
      setExpanded(false);
    }
  }, [inspectorOpen]);

  if (isMobile) {
    return (
      <AnimatePresence initial={false}>
        {inspectorOpen && (
          <motion.aside
            key="inspector-mobile-split"
            initial={{ height: 0, opacity: 0.6 }}
            animate={{ height: expanded ? '72dvh' : '42dvh', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 420, damping: 38 }}
            className="relative z-40 flex w-full shrink-0 flex-col overflow-hidden rounded-t-3xl border-t border-hairline-strong bg-surface shadow-[0_-12px_36px_rgba(0,0,0,0.45)]"
          >
            {/* Tap handle pill to toggle 42% live-preview split vs 72% tall mode */}
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="flex w-full shrink-0 cursor-pointer justify-center pt-2.5 pb-1"
              aria-label={expanded ? 'Compact inspector' : 'Expand inspector'}
            >
              <div className="h-1 w-10 rounded-full bg-hairline-strong" />
            </button>

            {/* Sheet header */}
            <div className="flex h-9 shrink-0 items-center justify-between border-b border-hairline px-4">
              <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-secondary">
                {title}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setExpanded((prev) => !prev)}
                  className="cursor-pointer rounded-md p-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
                  aria-label={expanded ? 'Show more preview' : 'Expand controls'}
                  title={expanded ? 'Show more preview' : 'Expand controls'}
                >
                  {expanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronUp className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  className="cursor-pointer rounded-md p-1.5 text-ink-muted hover:bg-elevated hover:text-ink"
                  aria-label="Close inspector"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Scrollable controls */}
            <div
              className="flex-1 space-y-5 overflow-y-auto px-4 pt-3.5"
              style={{ paddingBottom: 'calc(1.5rem + env(safe-area-inset-bottom, 0px))' }}
            >
              {children}
            </div>
          </motion.aside>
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