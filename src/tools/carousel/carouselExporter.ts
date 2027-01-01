import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { createZipBlob, type ZipEntry } from '../../lib/media/zipBundler';
import { drawRoundedRectPath } from '../../lib/canvas/drawRoundedMedia';
import { drawWallpaper, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import {
  SLIDE_WIDTH,
  getLayerSlideIndices,
  getSlideHeight,
  type CarouselAspect,
  type CarouselLayer,
  type CarouselQualityPreset,
} from './types';

export interface ExportCarouselOptions {
  slideCount: number;
  aspect: CarouselAspect;
  quality: CarouselQualityPreset;
  bgColor: string;
  wallpaper: WallpaperPreset | null;
  layers: CarouselLayer[];
  maxVideoDurationSec: number;
  fps?: number;
  onProgress?: (percent: number, stage: string) => void;
  signal?: AbortSignal;
}

function seekVideo(video: HTMLVideoElement, targetTime: number): Promise<void> {
  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
  const wrapped = targetTime % duration;

  if (Math.abs(video.currentTime - wrapped) < 0.008) {
    return Promise.resolve();
  }

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', done);
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, 260);
    video.addEventListener('seeked', done, { once: true });
    video.currentTime = wrapped;
  });
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  lineHeight: number,
  align: 'left' | 'center' | 'right',
): void {
  const paragraphs = text.split('\n');
  let y = 0;

  for (const para of paragraphs) {
    const words = para.split(/\s+/);
    let line = '';

    for (let i = 0; i < words.length; i++) {
      const testLine = line ? `${line} ${words[i]}` : words[i];
      const metrics = ctx.measureText(testLine);
      if (metrics.width > maxWidth && line) {
        const drawX = align === 'center' ? maxWidth / 2 : align === 'right' ? maxWidth : 0;
        ctx.fillText(line, drawX, y);
        line = words[i];
        y += lineHeight;
      } else {
        line = testLine;
      }
    }
    const drawX = align === 'center' ? maxWidth / 2 : align === 'right' ? maxWidth : 0;
    ctx.fillText(line, drawX, y);
    y += lineHeight;
  }
}

function renderSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  slideIndex: number,
  slideCount: number,
  slideHeight: number,
  scaleFactor: number,
  bgColor: string,
  wallpaper: WallpaperPreset | null,
  layers: CarouselLayer[],
): void {
  const offsetX = slideIndex * SLIDE_WIDTH;
  const totalWidth = slideCount * SLIDE_WIDTH;

  ctx.save();
  ctx.setTransform(scaleFactor, 0, 0, scaleFactor, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, SLIDE_WIDTH, slideHeight);

  // Continuous background across all slides
  ctx.save();
  ctx.translate(-offsetX, 0);
  if (wallpaper) {
    drawWallpaper(ctx, totalWidth, slideHeight, wallpaper);
  } else {
    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, totalWidth, slideHeight);
  }
  ctx.restore();

  // Render every layer in z-order shifted into this slide's viewport
  for (const layer of layers) {
    ctx.save();
    ctx.globalAlpha = layer.opacity;
    ctx.translate(layer.x - offsetX, layer.y);
    ctx.rotate((layer.rotation * Math.PI) / 180);

    if (layer.kind === 'image' && layer.imageEl) {
      if (layer.cornerRadius > 0) {
        drawRoundedRectPath(ctx, 0, 0, layer.width, layer.height, layer.cornerRadius);
        ctx.clip();
      }
      ctx.drawImage(layer.imageEl, 0, 0, layer.width, layer.height);
    } else if (layer.kind === 'video' && layer.videoEl) {
      if (layer.cornerRadius > 0) {
        drawRoundedRectPath(ctx, 0, 0, layer.width, layer.height, layer.cornerRadius);
        ctx.clip();
      }
      ctx.drawImage(layer.videoEl, 0, 0, layer.width, layer.height);
    } else if (layer.kind === 'text' && layer.text) {
      const fontSize = layer.fontSize ?? 72;
      const fontFamily = layer.fontFamily ?? 'Inter';
      const fontStyle = layer.fontStyle ?? 'bold';
      const stylePrefix =
        fontStyle === 'bold' ? '700 ' : fontStyle === 'italic' ? 'italic 400 ' : '500 ';

      ctx.font = `${stylePrefix}${fontSize}px "${fontFamily}", sans-serif`;
      ctx.fillStyle = layer.fill ?? '#FFFFFF';
      ctx.textBaseline = 'top';
      const align = layer.align ?? 'left';
      ctx.textAlign = align;
      drawWrappedText(ctx, layer.text, layer.width, fontSize * 1.15, align);
    }

    ctx.restore();
  }

  ctx.restore();
}

export async function exportCarouselToZip(
  options: ExportCarouselOptions,
): Promise<{ blob: Blob; jpgCount: number; mp4Count: number }> {
  const {
    slideCount,
    aspect,
    quality,
    bgColor,
    wallpaper,
    layers,
    maxVideoDurationSec,
    fps = 30,
    onProgress,
    signal,
  } = options;

  const slideHeight = getSlideHeight(aspect);
  const canvas = document.createElement('canvas');
  canvas.width = SLIDE_WIDTH * quality.scale;
  canvas.height = slideHeight * quality.scale;

  // Prefer Display-P3 wide color gamut on 4K master when supported
  let ctx: CanvasRenderingContext2D | null = null;
  if (quality.id === '4k-uhd') {
    try {
      ctx = canvas.getContext('2d', { colorSpace: 'display-p3' });
    } catch {
      ctx = null;
    }
  }
  if (!ctx) {
    ctx = canvas.getContext('2d');
  }
  if (!ctx) throw new Error('Unable to acquire 2D canvas for carousel export.');

  const videoLayers = layers.filter((l) => l.kind === 'video' && l.videoEl);
  const wasPlaying = videoLayers.map((l) => Boolean(l.videoEl && !l.videoEl.paused));
  videoLayers.forEach((l) => l.videoEl?.pause());

  const entries: ZipEntry[] = [];
  let jpgCount = 0;
  let mp4Count = 0;

  try {
    for (let i = 0; i < slideCount; i++) {
      if (signal?.aborted) {
        throw new DOMException('Carousel export cancelled', 'AbortError');
      }

      const slideNum = String(i + 1).padStart(2, '0');
      const basePct = Math.round((i / slideCount) * 90);
      const slideSpan = 90 / slideCount;

      const touchingVideos = videoLayers.filter((v) =>
        getLayerSlideIndices(v, slideCount).includes(i),
      );

      if (touchingVideos.length === 0) {
        onProgress?.(basePct, `Rendering ${quality.label} Slide ${slideNum} (.jpg)…`);
        renderSlideToCanvas(
          ctx,
          i,
          slideCount,
          slideHeight,
          quality.scale,
          bgColor,
          wallpaper,
          layers,
        );

        const jpgBlob = await new Promise<Blob>((resolve, reject) => {
          canvas.toBlob(
            (b) => (b ? resolve(b) : reject(new Error(`Failed to encode Slide ${slideNum}`))),
            'image/jpeg',
            quality.jpegQuality,
          );
        });

        entries.push({ filename: `slide-${slideNum}.jpg`, data: jpgBlob });
        jpgCount++;
      } else {
        const longestDur = Math.max(
          ...touchingVideos.map((v) => v.durationSec ?? 4),
          1,
        );
        const durationSec = Math.min(maxVideoDurationSec, Math.max(1, longestDur));

        const mp4Blob = await encodeCanvasAnimationToMp4({
          canvas,
          fps,
          durationSec,
          bitrate: quality.bitrate,
          signal,
          onProgress: (subPct) => {
            const overall = basePct + Math.round((subPct / 100) * slideSpan);
            onProgress?.(
              overall,
              `Encoding ${quality.label} Slide ${slideNum} (.mp4) · ${subPct}%`,
            );
          },
          renderFrame: async (frameCtx, timeSec) => {
            await Promise.all(
              touchingVideos.map((v) =>
                v.videoEl ? seekVideo(v.videoEl, timeSec) : Promise.resolve(),
              ),
            );
            renderSlideToCanvas(
              frameCtx,
              i,
              slideCount,
              slideHeight,
              quality.scale,
              bgColor,
              wallpaper,
              layers,
            );
          },
        });

        entries.push({ filename: `slide-${slideNum}.mp4`, data: mp4Blob });
        mp4Count++;
      }
    }

    onProgress?.(94, 'Bundling slides into ZIP archive…');
    const zipBlob = await createZipBlob(entries, (zipPct) => {
      onProgress?.(94 + Math.round(zipPct * 0.06), 'Bundling slides into ZIP archive…');
    });

    return { blob: zipBlob, jpgCount, mp4Count };
  } finally {
    videoLayers.forEach((l, idx) => {
      if (wasPlaying[idx] && l.videoEl) {
        void l.videoEl.play().catch(() => {});
      }
    });
  }
}