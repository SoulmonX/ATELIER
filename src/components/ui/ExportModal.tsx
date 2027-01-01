import { AnimatePresence, motion } from 'motion/react';
import { CheckCircle2, AlertCircle, Loader2, X } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { Button } from './Button';

export function ExportModal() {
  const { exportJob, closeExport } = useStudioStore();

  const handleCancel = () => {
    if (exportJob.onCancel) {
      exportJob.onCancel();
    }
    closeExport();
  };

  return (
    <AnimatePresence>
      {exportJob.isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className="w-full max-w-md rounded-2xl border border-hairline bg-surface p-5 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                {exportJob.error ? (
                  <AlertCircle className="h-5 w-5 text-danger" />
                ) : exportJob.isComplete ? (
                  <CheckCircle2 className="h-5 w-5 text-success" />
                ) : (
                  <Loader2 className="h-5 w-5 animate-spin text-accent" />
                )}
                <div>
                  <h3 className="text-sm font-semibold text-ink">{exportJob.title}</h3>
                  <p className="font-mono text-[11px] text-ink-muted">
                    {exportJob.error ? 'Export failed' : exportJob.stage}
                  </p>
                </div>
              </div>

              {(exportJob.isComplete || exportJob.error) && (
                <button
                  type="button"
                  onClick={closeExport}
                  className="cursor-pointer rounded-md p-1 text-ink-muted hover:bg-elevated hover:text-ink"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {exportJob.error ? (
              <div className="mt-4 rounded-xl border border-danger/30 bg-danger/10 p-3 font-mono text-xs text-danger">
                {exportJob.error}
              </div>
            ) : (
              <div className="mt-5 space-y-2">
                <div className="flex items-center justify-between font-mono text-[11px]">
                  <span className="text-ink-secondary">LOCAL ENCODE PROGRESS</span>
                  <span className="font-semibold text-ink">{exportJob.progress}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-elevated">
                  <motion.div
                    className="h-full rounded-full bg-accent"
                    initial={{ width: 0 }}
                    animate={{ width: `${exportJob.progress}%` }}
                    transition={{ ease: 'easeOut', duration: 0.2 }}
                  />
                </div>
              </div>
            )}

            <div className="mt-5 flex justify-end gap-2">
              {!exportJob.isComplete && !exportJob.error && (
                <Button variant="secondary" size="sm" onClick={handleCancel}>
                  Cancel
                </Button>
              )}
              {(exportJob.isComplete || exportJob.error) && (
                <Button variant="primary" size="sm" onClick={closeExport}>
                  Done
                </Button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}