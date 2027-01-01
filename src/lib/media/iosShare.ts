import type { ExportedMediaAsset } from '../../types/studio';

const MEDIA_MIME_BY_EXT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  mp4: 'video/mp4',
  mov: 'video/quicktime',
};

export function inferMediaMimeType(filename: string, fallbackType?: string): string | null {
  const ext = filename.split('.').pop()?.toLowerCase() ?? '';
  if (ext && MEDIA_MIME_BY_EXT[ext]) {
    return MEDIA_MIME_BY_EXT[ext];
  }
  if (fallbackType && (fallbackType.startsWith('image/') || fallbackType.startsWith('video/'))) {
    return fallbackType;
  }
  return null;
}

export function isIOSDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isClassicIOS = /iPad|iPhone|iPod/.test(ua);
  const isIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isClassicIOS || isIPadOS;
}

export function toShareableFile(asset: ExportedMediaAsset): File {
  const mimeType = inferMediaMimeType(asset.filename, asset.mimeType) ?? asset.mimeType;
  return new File([asset.blob], asset.filename, { type: mimeType });
}

export function canShareMediaFiles(assets: ExportedMediaAsset[]): boolean {
  if (
    typeof navigator === 'undefined' ||
    typeof navigator.share !== 'function' ||
    typeof navigator.canShare !== 'function' ||
    assets.length === 0
  ) {
    return false;
  }

  try {
    const sampleFile = toShareableFile(assets[0]);
    return navigator.canShare({ files: [sampleFile] });
  } catch {
    return false;
  }
}

export async function shareMediaFiles(
  assets: ExportedMediaAsset[],
  title = 'Atelier Export',
): Promise<'shared' | 'cancelled' | 'unsupported'> {
  if (!canShareMediaFiles(assets)) {
    return 'unsupported';
  }

  const files = assets.map(toShareableFile);

  try {
    if (!navigator.canShare({ files })) {
      return 'unsupported';
    }
    await navigator.share({
      title,
      files,
    });
    return 'shared';
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return 'cancelled';
    }
    throw err;
  }
}