import { drawFramedMedia, drawRoundedRectPath } from '../../lib/canvas/drawRoundedMedia';
import { drawWallpaper, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { formatDuration } from '../../lib/utils';

export type WaveformStyle = 'mirrored' | 'equalizer' | 'radial' | 'signal';

export interface AudiogramRenderConfig {
  width: number;
  height: number;
  scale?: number; // e.g., 0.5 for silky 60fps preview, 1 for 1080x1920 export
  wallpaper: WallpaperPreset;
  ambientCoverBlur: boolean;
  blurredCoverCanvas: HTMLCanvasElement | null;
  coverImage: HTMLImageElement | null;
  showLabel: string;
  episodeTitle: string;
  subtitle: string;
  waveformStyle: WaveformStyle;
  accentColor: string;
  levels: number[]; // normalized 0..1 array
  sensitivity: number;
  currentTimeSec: number;
  totalDurationSec: number;
}

/**
 * Pre-renders the blurred ambient cover backdrop once onto a lightweight offscreen canvas
 * so neither live preview nor MP4 export pays per-frame blur cost.
 */
export function buildBlurredCoverCache(coverImage: HTMLImageElement): HTMLCanvasElement {
  const cache = document.createElement('canvas');
  cache.width = 270;
  cache.height = 480;
  const ctx = cache.getContext('2d');
  if (ctx) {
    ctx.filter = 'blur(22px) brightness(0.42) saturate(1.35)';
    ctx.drawImage(coverImage, -36, -36, cache.width + 72, cache.height + 72);
    ctx.filter = 'none';
  }
  return cache;
}

function drawWrappedCenterText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  startY: number,
  maxWidth: number,
  lineHeight: number,
  maxLines = 3,
): number {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';

  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const visible = lines.slice(0, maxLines);
  visible.forEach((l, i) => {
    ctx.fillText(l, centerX, startY + i * lineHeight);
  });
  return startY + visible.length * lineHeight;
}

export function renderAudiogramFrame(
  ctx: CanvasRenderingContext2D,
  cfg: AudiogramRenderConfig,
): void {
  const {
    width,
    height,
    scale = 1,
    wallpaper,
    ambientCoverBlur,
    blurredCoverCanvas,
    coverImage,
    showLabel,
    episodeTitle,
    subtitle,
    waveformStyle,
    accentColor,
    levels,
    sensitivity,
    currentTimeSec,
    totalDurationSec,
  } = cfg;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // 1. Backdrop (instant cached blur draw)
  if (ambientCoverBlur && blurredCoverCanvas) {
    ctx.drawImage(blurredCoverCanvas, 0, 0, width, height);
  } else {
    drawWallpaper(ctx, width, height, wallpaper);
  }

  // Subtle editorial border frame
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  ctx.lineWidth = 2;
  drawRoundedRectPath(ctx, 48, 48, width - 96, height - 96, 36);
  ctx.stroke();

  // 2. Top Show Pill
  const topLabel = (showLabel || 'ATELIER PODCAST').toUpperCase();
  ctx.font = '600 24px "JetBrains Mono", monospace';
  const pillW = Math.min(width - 180, ctx.measureText(topLabel).width + 76);
  const pillX = (width - pillW) / 2;
  const pillY = 128;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
  drawRoundedRectPath(ctx, pillX, pillY, pillW, 56, 28);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.fillStyle = accentColor;
  ctx.beginPath();
  ctx.arc(pillX + 30, pillY + 28, 7, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#F4F4F6';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(topLabel, width / 2 + 10, pillY + 29);

  // 3. Cover Art Card (Centered)
  const artSize = waveformStyle === 'radial' ? 540 : 640;
  const artX = (width - artSize) / 2;
  const artY = waveformStyle === 'radial' ? 340 : 270;

  if (waveformStyle === 'radial') {
    const cx = width / 2;
    const cy = artY + artSize / 2;
    const baseR = artSize / 2 + 34;
    const count = levels.length;

    ctx.save();
    for (let i = 0; i < count; i++) {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      const amp = Math.min(1, levels[i] * sensitivity);
      const len = 18 + amp * 125;
      const x1 = cx + Math.cos(angle) * baseR;
      const y1 = cy + Math.sin(angle) * baseR;
      const x2 = cx + Math.cos(angle) * (baseR + len);
      const y2 = cy + Math.sin(angle) * (baseR + len);

      ctx.strokeStyle = accentColor;
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.globalAlpha = 0.45 + amp * 0.55;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    }
    ctx.restore();
  }

  if (coverImage) {
    drawFramedMedia(ctx, coverImage, coverImage.naturalWidth, coverImage.naturalHeight, {
      x: artX,
      y: artY,
      width: artSize,
      height: artSize,
      radius: waveformStyle === 'radial' ? artSize / 2 : 36,
      shadowBlur: 52,
      shadowAlpha: 0.5,
      fit: 'cover',
    });
  } else {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 44;
    ctx.fillStyle = '#16161A';
    drawRoundedRectPath(
      ctx,
      artX,
      artY,
      artSize,
      artSize,
      waveformStyle === 'radial' ? artSize / 2 : 36,
    );
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    drawRoundedRectPath(
      ctx,
      artX,
      artY,
      artSize,
      artSize,
      waveformStyle === 'radial' ? artSize / 2 : 36,
    );
    ctx.stroke();

    const cx = artX + artSize / 2;
    const cy = artY + artSize / 2;
    [200, 150, 100].forEach((r) => {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.fillStyle = accentColor;
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B0B0C';
    ctx.beginPath();
    ctx.arc(cx, cy, 10, 0, Math.PI * 2);
    ctx.fill();
  }

  // 4. Episode Title & Subtitle
  const titleY = artY + artSize + (waveformStyle === 'radial' ? 145 : 88);
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '400 72px "Instrument Serif", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const afterTitleY = drawWrappedCenterText(
    ctx,
    episodeTitle || 'Designing Without Noise',
    width / 2,
    titleY,
    width - 160,
    80,
    2,
  );

  ctx.fillStyle = 'rgba(244, 244, 246, 0.72)';
  ctx.font = '500 28px "Inter", sans-serif';
  ctx.fillText(subtitle || 'With Hardik · Studio Sessions', width / 2, afterTitleY + 18);

  // 5. Linear Waveforms (Mirrored / Equalizer / Signal Line)
  const waveX = 110;
  const waveW = width - 220;
  const waveCenterY = 1520;
  const maxBarH = 220;
  const count = Math.max(8, levels.length);

  if (waveformStyle === 'mirrored') {
    const gap = 8;
    const barW = Math.max(4, (waveW - gap * (count - 1)) / count);
    for (let i = 0; i < count; i++) {
      const amp = Math.min(1, levels[i] * sensitivity);
      const h = Math.max(12, amp * maxBarH);
      const x = waveX + i * (barW + gap);
      const y = waveCenterY - h / 2;

      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.4 + amp * 0.6;
      drawRoundedRectPath(ctx, x, y, barW, h, barW / 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (waveformStyle === 'equalizer') {
    const gap = 8;
    const barW = Math.max(4, (waveW - gap * (count - 1)) / count);
    const baselineY = waveCenterY + maxBarH * 0.48;
    for (let i = 0; i < count; i++) {
      const amp = Math.min(1, levels[i] * sensitivity);
      const h = Math.max(10, amp * maxBarH);
      const x = waveX + i * (barW + gap);
      const y = baselineY - h;

      ctx.fillStyle = accentColor;
      ctx.globalAlpha = 0.35 + amp * 0.65;
      drawRoundedRectPath(ctx, x, y, barW, h, Math.min(barW / 2, 8));
      ctx.fill();

      ctx.globalAlpha = 0.95;
      ctx.fillStyle = '#FFFFFF';
      drawRoundedRectPath(ctx, x, y - 10, barW, 5, 2.5);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (waveformStyle === 'signal') {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1);
      const x = waveX + t * waveW;
      const amp = Math.min(1, levels[i] * sensitivity);
      const sign = i % 2 === 0 ? -1 : 1;
      const y = waveCenterY + sign * amp * (maxBarH * 0.55);
      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        const prevX = waveX + ((i - 1) / (count - 1)) * waveW;
        const midX = (prevX + x) / 2;
        ctx.quadraticCurveTo(prevX, waveCenterY, midX, y);
      }
    }
    ctx.strokeStyle = accentColor;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.shadowColor = accentColor;
    ctx.shadowBlur = 18;
    ctx.stroke();
    ctx.restore();
  }

  // 6. Bottom Progress Bar & Monospace Timecode
  const barY = 1720;
  const barW = width - 220;
  const progress =
    totalDurationSec > 0 ? Math.max(0, Math.min(1, currentTimeSec / totalDurationSec)) : 0;

  ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
  drawRoundedRectPath(ctx, waveX, barY, barW, 8, 4);
  ctx.fill();

  ctx.fillStyle = accentColor;
  drawRoundedRectPath(ctx, waveX, barY, Math.max(8, barW * progress), 8, 4);
  ctx.fill();

  ctx.font = '500 22px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(244, 244, 246, 0.72)';
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillText(formatDuration(currentTimeSec), waveX, barY + 24);
  ctx.textAlign = 'right';
  ctx.fillText(formatDuration(totalDurationSec), waveX + barW, barY + 24);

  ctx.restore();
}