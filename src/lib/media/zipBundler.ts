import JSZip from 'jszip';
import type { ExportedMediaAsset } from '../../types/studio';
import { inferMediaMimeType } from './iosShare';

export interface ZipEntry {
  filename: string;
  data: Blob | Uint8Array | ArrayBuffer | string;
}

const zipMediaRegistry = new WeakMap<Blob, ExportedMediaAsset[]>();

export function getZipMediaAssets(zipBlob: Blob): ExportedMediaAsset[] | undefined {
  return zipMediaRegistry.get(zipBlob);
}

export async function createZipBlob(
  entries: ZipEntry[],
  onProgress?: (percent: number) => void,
): Promise<Blob> {
  const zip = new JSZip();
  const mediaAssets: ExportedMediaAsset[] = [];

  for (const entry of entries) {
    zip.file(entry.filename, entry.data);

    const fallbackType = entry.data instanceof Blob ? entry.data.type : undefined;
    const mimeType = inferMediaMimeType(entry.filename, fallbackType);

    if (mimeType) {
      const blob =
        entry.data instanceof Blob
          ? entry.data.type === mimeType
            ? entry.data
            : new Blob([entry.data], { type: mimeType })
          : entry.data instanceof Uint8Array
            ? new Blob([new Uint8Array(entry.data)], { type: mimeType })
            : new Blob([entry.data], { type: mimeType });

      mediaAssets.push({
        filename: entry.filename.split('/').pop() || entry.filename,
        blob,
        mimeType,
        size: blob.size,
      });
    }
  }

  const zipBlob = await zip.generateAsync(
    {
      type: 'blob',
      compression: 'STORE',
    },
    (metadata) => {
      onProgress?.(Math.round(metadata.percent));
    },
  );

  if (mediaAssets.length > 0) {
    zipMediaRegistry.set(zipBlob, mediaAssets);
  }

  return zipBlob;
}