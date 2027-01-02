import { useEffect } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Download, X } from 'lucide-react';
import { Button } from './Button';

export interface ExportOptionItem {
  id: string;
  label: string;
  spec: string;
  badge?: string;
}

export interface ExportSecondaryAction {
  label: string;
  onClick: () => void;
}

interface ExportOptionsModalProps {
  open: boolean;
  title: string;
  subtitle?: string;
  sectionLabel?: string;
  options: ExportOptionItem[];
  selectedId: string;
  onSelect: (id: string) => void;
  primaryLabel: string;
  onConfirm: () => void;
  secondaryActions?: ExportSecondaryAction[];
  onClose: () => void;
}

export function ExportOptionsModal({
  open,
  title,
  subtitle,
  sectionLabel = 'Choose Format / Quality',
  options,
  selectedId,
  onSelect,
  primaryLabel,
  onConfirm,
  secondaryActions,
  onClose,
}: ExportOptionsModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const useGrid = options.length >= 4;

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 6 }}
            transition={{ type: 'spring', stiffness: 440, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[85dvh] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-hairline-strong bg-surface shadow-[0_24px_70px_rgba(0,0,0,0.6)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-3.5">
              <div>
                <h2 className="text-sm font-semibold text-ink">{title}</h2>
                {subtitle && (
                  <p className="mt-0.5 font-mono text-[10px] text-ink-muted">{subtitle}</p>
                )}
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                aria-label="Close export options"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Options */}
            <div className="flex-1 space-y-3 overflow-y-auto px-5 py-4">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                {sectionLabel}
              </p>

              <div className={useGrid ? 'grid grid-cols-2 gap-2' : 'space-y-2'}>
                {options.map((opt) => {
                  const active = opt.id === selectedId;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onSelect(opt.id)}
                      className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                        active
                          ? 'border-accent bg-accent/15'
                          : 'border-hairline bg-canvas hover:border-hairline-strong'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className={`truncate text-xs font-semibold ${active ? 'text-accent' : 'text-ink'}`}>
                            {opt.label}
                          </p>
                          {opt.badge && (
                            <span className="rounded bg-elevated px-1 py-0.5 font-mono text-[9px] uppercase text-ink-muted">
                              {opt.badge}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate font-mono text-[10px] text-ink-muted">
                          {opt.spec}
                        </p>
                      </div>
                      {!useGrid && active && (
                        <span className="h-2 w-2 shrink-0 rounded-full bg-accent" />
                      )}
                    </button>
                  );
                })}
              </div>

              {secondaryActions && secondaryActions.length > 0 && (
                <div className="space-y-2 border-t border-hairline pt-3">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                    Also Export As
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    {secondaryActions.map((act) => (
                      <Button
                        key={act.label}
                        variant="secondary"
                        size="sm"
                        onClick={() => {
                          onClose();
                          act.onClick();
                        }}
                      >
                        {act.label}
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="flex shrink-0 items-center justify-end gap-2 border-t border-hairline px-5 py-3.5">
              <Button variant="ghost" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  onClose();
                  onConfirm();
                }}
                icon={<Download className="h-3.5 w-3.5" />}
              >
                {primaryLabel}
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}