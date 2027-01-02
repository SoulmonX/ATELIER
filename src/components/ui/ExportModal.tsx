import { useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  AlertCircle,
  CheckCircle2,
  Coffee,
  Download,
  Film,
  Image as ImageIcon,
  Loader2,
  Share,
  X,
} from 'lucide-react';
import type { ExportedMediaAsset } from '../../types/studio';
import { useStudioStore } from '../../store/useStudioStore';
import { canShareMediaFiles, isIOSDevice, shareMediaFiles } from '../../lib/media/iosShare';
import { forceBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes } from '../../lib/utils';
import { Button } from './Button';

const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/hardiksolanki';

export function ExportModal() {
  const { exportJob, closeExport, pushToast } = useStudioStore();
  const [sharingKey, setSharingKey] = useState<string | null>(null);

  const handleCancel = () => {
    if (exportJob.onCancel) {
      exportJob.onCancel();
    }
    closeExport();
  };

  const canSaveToPhotos =
    exportJob.isComplete &&
    !exportJob.error &&
    exportJob.assets.length > 0 &&
    canShareMediaFiles(exportJob.assets);

  const showIOSPhotosFlow = canSaveToPhotos && isIOSDevice();

  const handleShareAssets = async (assets: ExportedMediaAsset[], key: string) => {
    setSharingKey(key);
    try {
      const result = await shareMediaFiles(assets, exportJob.title || 'Atelier Export');
      if (result === 'shared') {
        pushToast('Opened Share Sheet — tap Save to add to Photos', 'success');
      } else if (result === 'unsupported') {
        pushToast('Batch share not supported for this mix — save each item below', 'warning');
      }
    } catch {
      pushToast('Could not share all together — try saving individual items below', 'warning');
    } finally {
      setSharingKey(null);
    }
  };

  const handleDirectDownload = () => {
    if (!exportJob.primaryDownload) return;
    forceBlobDownload(exportJob.primaryDownload.blob, exportJob.primaryDownload.filename);
    pushToast(`Downloaded ${exportJob.primaryDownload.filename}`, 'success');
  };

  const isZipDownload = exportJob.primaryDownload?.filename.toLowerCase().endsWith('.zip');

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

            {showIOSPhotosFlow && (
              <div className="mt-4 space-y-3">
                <div className="rounded-xl border border-hairline bg-elevated/60 p-3">
                  <Button
                    variant="primary"
                    size="sm"
                    className="w-full justify-center gap-2"
                    disabled={sharingKey !== null}
                    onClick={() => handleShareAssets(exportJob.assets, 'all')}
                  >
                    <Share className="h-4 w-4" />
                    {sharingKey === 'all'
                      ? 'Opening Share Sheet...'
                      : exportJob.assets.length === 1
                        ? 'Save to Photos'
                        : `Save All (${exportJob.assets.length}) to Photos`}
                  </Button>
                  <p className="mt-2 text-center font-mono text-[10px] text-ink-muted">
                    Tap Save Image / Save Video in the iOS Share Sheet
                  </p>
                </div>

                {exportJob.assets.length > 1 && (
                  <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
                    {exportJob.assets.map((asset, index) => {
                      const isVideo = asset.mimeType.startsWith('video/');
                      const itemKey = `${asset.filename}-${index}`;
                      return (
                        <div
                          key={itemKey}
                          className="flex items-center justify-between gap-2 rounded-lg border border-hairline bg-canvas/70 px-2.5 py-1.5"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            {isVideo ? (
                              <Film className="h-3.5 w-3.5 shrink-0 text-accent" />
                            ) : (
                              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-ink-secondary" />
                            )}
                            <span className="truncate font-mono text-[11px] text-ink">
                              {asset.filename}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-ink-muted">
                              {formatBytes(asset.size)}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={sharingKey !== null}
                            onClick={() => handleShareAssets([asset], itemKey)}
                            className="shrink-0 cursor-pointer rounded-md border border-hairline bg-elevated px-2 py-1 font-mono text-[10px] font-medium text-ink hover:border-accent hover:text-accent disabled:opacity-50"
                          >
                            {sharingKey === itemKey ? '...' : 'Save'}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {exportJob.isComplete && !exportJob.error && (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-hairline bg-canvas/70 px-3 py-2">
                <span className="text-[11px] text-ink-secondary">
                  Saved you time?
                </span>
                <a
                  href={BUY_ME_A_COFFEE_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-accent/35 bg-accent/12 px-2.5 py-1 font-mono text-[11px] font-medium text-accent transition-colors hover:bg-accent/20"
                >
                  <Coffee className="h-3.5 w-3.5" />
                  <span>Buy me a coffee</span>
                </a>
              </div>
            )}

            <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
              {!exportJob.isComplete && !exportJob.error && (
                <Button variant="secondary" size="sm" onClick={handleCancel}>
                  Cancel
                </Button>
              )}

              {exportJob.isComplete && !exportJob.error && exportJob.primaryDownload && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="gap-1.5"
                  onClick={handleDirectDownload}
                >
                  <Download className="h-3.5 w-3.5" />
                  {showIOSPhotosFlow
                    ? isZipDownload
                      ? 'Download ZIP'
                      : 'Save to Files'
                    : 'Download Again'}
                </Button>
              )}

              {(exportJob.isComplete || exportJob.error) && (
                <Button
                  variant={showIOSPhotosFlow ? 'secondary' : 'primary'}
                  size="sm"
                  onClick={closeExport}
                >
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