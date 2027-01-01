import JSZip from 'jszip';

export interface ZipEntry {
  filename: string;
  data: Blob | Uint8Array | ArrayBuffer | string;
}

export async function createZipBlob(
  entries: ZipEntry[],
  onProgress?: (percent: number) => void,
): Promise<Blob> {
  const zip = new JSZip();

  for (const entry of entries) {
    zip.file(entry.filename, entry.data);
  }

  return zip.generateAsync(
    {
      type: 'blob',
      compression: 'STORE',
    },
    (metadata) => {
      onProgress?.(Math.round(metadata.percent));
    },
  );
}