import { createZipBlob, type ZipEntry } from '../../lib/media/zipBundler';
import { drawWallpaper, type WallpaperPreset } from '../../lib/canvas/wallpapers';

export type BgModelQuality = 'isnet_quint8' | 'isnet_fp16';
export type BackdropMode = 'transparent' | 'solid' | 'wallpaper';
export type ExportImageFormat = 'png' | 'jpg';
export type SocialRatioId = '16:9' | '9:16' | '4:5' | '1:1';

export interface SocialRatioSpec {
  id: SocialRatioId;
  label: string;
  platform: string;
  width: number;
  height: number;
}

export const SOCIAL_RATIO_SPECS: SocialRatioSpec[] = [
  { id: '16:9', label: '16:9', platform: 'YouTube / Banner', width: 1920, height: 1080 },
  { id: '9:16', label: '9:16', platform: 'Reels / TikTok', width: 1080, height: 1920 },
  { id: '4:5', label: '4:5', platform: 'IG Portrait', width: 1080, height: 1350 },
  { id: '1:1', label: '1:1', platform: 'Square / Avatar', width: 1080, height: 1080 },
];

export interface ResizeRenderOptions {
  image: HTMLImageElement;
  width: number;
  height: number;
  backdropMode: BackdropMode;
  solidColor: string;
  wallpaper: WallpaperPreset;
  subjectScalePct: number; // 40..160
  offsetXPct: number; // -40..40
  offsetYPct: number; // -40..40
  dropShadow: boolean;
}

export async function runLocalBgRemoval(
  sourceFile: File,
  model: BgModelQuality,
  onProgress?: (percent: number, stage: string) => void,
): Promise<Blob> {
  onProgress?.(4, 'Loading local AI segmentation engine…');
  const mod = await import('@imgly/background-removal');
  const removeBgFn = mod.removeBackground;

  const resultBlob = await removeBgFn(sourceFile, {
    model,
    output: {
      format: 'image/png',
      quality: 1,
    },
    progress: (key: string, current: number, total: number) => {
      if (total > 0) {
        const pct = Math.min(95, Math.max(5, Math.round((current / total) * 100)));
        const label = key.includes('fetch')
          ? `Downloading AI model (${pct}%)…`
          : `Segmenting subject locally (${pct}%)…`;
        onProgress?.(pct, label);
      }
    },
  });

  onProgress?.(100, 'Transparent cutout ready');
  return resultBlob;
}

export function renderResizedCanvas(
  canvas: HTMLCanvasElement,
  opts: ResizeRenderOptions,
): void {
  const {
    image,
    width,
    height,
    backdropMode,
    solidColor,
    wallpaper,
    subjectScalePct,
    offsetXPct,
    offsetYPct,
    dropShadow,
  } = opts;

  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, width, height);

  // 1. Backdrop
  if (backdropMode === 'solid') {
    ctx.fillStyle = solidColor;
    ctx.fillRect(0, 0, width, height);
  } else if (backdropMode === 'wallpaper') {
    drawWallpaper(ctx, width, height, wallpaper);
  }

  // 2. Smart Contain + User Scale & Offset
  const baseScale = Math.min(
    (width * 0.88) / Math.max(1, image.naturalWidth),
    (height * 0.88) / Math.max(1, image.naturalHeight),
  );
  const finalScale = baseScale * (subjectScalePct / 100);
  const drawW = image.naturalWidth * finalScale;
  const drawH = image.naturalHeight * finalScale;
  const dx = (width - drawW) / 2 + (offsetXPct / 100) * width;
  const dy = (height - drawH) / 2 + (offsetYPct / 100) * height;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (dropShadow) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.42)';
    ctx.shadowBlur = Math.round(Math.min(width, height) * 0.04);
    ctx.shadowOffsetY = Math.round(Math.min(width, height) * 0.02);
  }
  ctx.drawImage(image, dx, dy, drawW, drawH);
  ctx.restore();
}

export async function renderSingleRatioBlob(
  spec: SocialRatioSpec,
  format: ExportImageFormat,
  opts: Omit<ResizeRenderOptions, 'width' | 'height'>,
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  const effectiveFormat: ExportImageFormat =
    opts.backdropMode === 'transparent' ? 'png' : format;

  renderResizedCanvas(canvas, {
    ...opts,
    width: spec.width,
    height: spec.height,
  });

  const mime = effectiveFormat === 'png' ? 'image/png' : 'image/jpeg';
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error(`Failed to render ${spec.id}`))),
      mime,
      effectiveFormat === 'jpg' ? 0.95 : undefined,
    );
  });
}

export async function exportMagicResizePack(options: {
  baseName: string;
  selectedRatios: SocialRatioId[];
  format: ExportImageFormat;
  renderOpts: Omit<ResizeRenderOptions, 'width' | 'height'>;
  onProgress?: (pct: number, stage: string) => void;
}): Promise<{ blob: Blob; count: number }> {
  const { baseName, selectedRatios, format, renderOpts, onProgress } = options;
  const effectiveExt = renderOpts.backdropMode === 'transparent' ? 'png' : format;
  const specs = SOCIAL_RATIO_SPECS.filter((s) => selectedRatios.includes(s.id));
  const entries: ZipEntry[] = [];

  const cleanBase = baseName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9-_]/g, '_') || 'asset';

  for (let i = 0; i < specs.length; i++) {
    const spec = specs[i];
    onProgress?.(
      Math.round((i / specs.length) * 85),
      `Rendering ${spec.id} (${spec.width}×${spec.height})…`,
    );
    const blob = await renderSingleRatioBlob(spec, format, renderOpts);
    entries.push({
      filename: `${cleanBase}-${spec.id.replace(':', 'x')}-${spec.width}x${spec.height}.${effectiveExt}`,
      data: blob,
    });
  }

  onProgress?.(90, 'Bundling resized assets into ZIP…');
  const zipBlob = await createZipBlob(entries, (pct) => {
    onProgress?.(90 + Math.round(pct * 0.1), 'Bundling resized assets into ZIP…');
  });

  return { blob: zipBlob, count: entries.length };
}