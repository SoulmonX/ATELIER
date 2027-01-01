import type { ExportedMediaAsset } from '../../types/studio';
import { useStudioStore } from '../../store/useStudioStore';
import { canShareMediaFiles, inferMediaMimeType, isIOSDevice } from './iosShare';
import { getZipMediaAssets } from './zipBundler';

interface TrackedUrl {
  url: string;
  scope: string;
}

class ObjectUrlRegistry {
  private entries = new Map<string, TrackedUrl>();

  create(source: Blob | MediaSource, scope = 'global'): string {
    const url = URL.createObjectURL(source);
    this.entries.set(url, { url, scope });
    return url;
  }

  revoke(url: string | null | undefined): void {
    if (!url) return;
    if (this.entries.has(url)) {
      URL.revokeObjectURL(url);
      this.entries.delete(url);
    } else if (url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
  }

  revokeScope(scope: string): void {
    for (const [url, entry] of this.entries.entries()) {
      if (entry.scope === scope) {
        URL.revokeObjectURL(url);
        this.entries.delete(url);
      }
    }
  }

  revokeAll(): void {
    for (const url of this.entries.keys()) {
      URL.revokeObjectURL(url);
    }
    this.entries.clear();
  }

  count(scope?: string): number {
    if (!scope) return this.entries.size;
    let total = 0;
    for (const entry of this.entries.values()) {
      if (entry.scope === scope) total++;
    }
    return total;
  }
}

export const objectUrlRegistry = new ObjectUrlRegistry();

export function forceBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 1500);
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const primaryDownload = { filename, blob };
  const zipAssets = getZipMediaAssets(blob);

  let mediaAssets: ExportedMediaAsset[] = [];
  if (zipAssets && zipAssets.length > 0) {
    mediaAssets = zipAssets;
  } else {
    const mimeType = inferMediaMimeType(filename, blob.type);
    if (mimeType) {
      const normalizedBlob = blob.type === mimeType ? blob : new Blob([blob], { type: mimeType });
      mediaAssets = [
        {
          filename,
          blob: normalizedBlob,
          mimeType,
          size: normalizedBlob.size,
        },
      ];
    }
  }

  const store = useStudioStore.getState();

  // On iPhone/iPad, hand media exports to ExportModal so the user gets a one-tap "Save to Photos" sheet
  if (mediaAssets.length > 0 && isIOSDevice() && canShareMediaFiles(mediaAssets)) {
    if (store.exportJob.isOpen) {
      store.setExportAssets(mediaAssets, primaryDownload);
    } else {
      const label = mediaAssets.length === 1 ? '1 item ready for Photos' : `${mediaAssets.length} items ready for Photos`;
      store.openExportReady('Ready to Save', label, mediaAssets, primaryDownload);
    }
    return;
  }

  // On laptop/desktop (or non-media files like .xml), download immediately as before
  if (store.exportJob.isOpen) {
    store.setExportAssets(mediaAssets, primaryDownload);
  }
  forceBlobDownload(blob, filename);
}