import { drawMediaCover, drawRoundedRectPath } from '../../lib/canvas/drawRoundedMedia';

export type StoryTemplateId = 'polaroid' | 'film-35mm' | 'editorial' | 'split-screen';

export type StoryPaletteId = 'warm-paper' | 'obsidian' | 'sandstone' | 'sage';

export type StoryFilterId =
  | 'none'
  | 'bw-noir'
  | 'polaroid-warm'
  | 'portra-400'
  | 'vintage-fade'
  | 'cinema-cool'
  | 'vivid-pop';

export interface StoryFilterPreset {
  id: StoryFilterId;
  name: string;
  cssFilter: string;
}

export const STORY_FILTERS: StoryFilterPreset[] = [
  { id: 'none', name: 'Original', cssFilter: 'none' },
  {
    id: 'bw-noir',
    name: 'B&W Noir',
    cssFilter: 'grayscale(100%) contrast(1.25) brightness(0.98)',
  },
  {
    id: 'polaroid-warm',
    name: 'Polaroid Warm',
    cssFilter: 'sepia(0.22) contrast(1.06) saturate(1.16) brightness(1.04)',
  },
  {
    id: 'portra-400',
    name: 'Portra 400',
    cssFilter: 'contrast(0.96) saturate(1.15) sepia(0.14) brightness(1.05)',
  },
  {
    id: 'vintage-fade',
    name: 'Vintage Fade',
    cssFilter: 'contrast(0.86) brightness(1.08) sepia(0.25) saturate(0.82)',
  },
  {
    id: 'cinema-cool',
    name: 'Cinema Cool',
    cssFilter: 'contrast(1.15) saturate(0.9) hue-rotate(-8deg) brightness(0.97)',
  },
  {
    id: 'vivid-pop',
    name: 'Vivid Pop',
    cssFilter: 'contrast(1.12) saturate(1.32) brightness(1.02)',
  },
];

export interface StoryPalette {
  id: StoryPaletteId;
  name: string;
  bg: string;
  card: string;
  ink: string;
  muted: string;
  accent: string;
}

export const STORY_PALETTES: StoryPalette[] = [
  {
    id: 'warm-paper',
    name: 'Warm Paper',
    bg: '#EFECE4',
    card: '#FAF9F5',
    ink: '#171614',
    muted: '#6E6B63',
    accent: '#D94E1F',
  },
  {
    id: 'obsidian',
    name: 'Matte Obsidian',
    bg: '#0E0E10',
    card: '#18181C',
    ink: '#F4F4F6',
    muted: '#9A9AA3',
    accent: '#FF4D00',
  },
  {
    id: 'sandstone',
    name: 'Sandstone',
    bg: '#DDD2C4',
    card: '#F5EFE6',
    ink: '#261E18',
    muted: '#78685B',
    accent: '#B5471C',
  },
  {
    id: 'sage',
    name: 'Sage Studio',
    bg: '#1A2420',
    card: '#24312C',
    ink: '#EEF2EF',
    muted: '#9AB0A6',
    accent: '#E07A47',
  },
];

export interface StoryTemplateMeta {
  id: StoryTemplateId;
  name: string;
  subtitle: string;
  supportsTwoSlots: boolean;
}

export const STORY_TEMPLATES: StoryTemplateMeta[] = [
  {
    id: 'polaroid',
    name: 'Polaroid Classic',
    subtitle: 'Instant frame · tape · italic caption',
    supportsTwoSlots: false,
  },
  {
    id: 'film-35mm',
    name: '35mm Film Strip',
    subtitle: 'Sprocket borders · Kodak edge code',
    supportsTwoSlots: true,
  },
  {
    id: 'editorial',
    name: 'Editorial Magazine',
    subtitle: 'Kinfolk masthead · serif typography',
    supportsTwoSlots: false,
  },
  {
    id: 'split-screen',
    name: 'Minimal Split',
    subtitle: 'Dual-frame vertical diptych',
    supportsTwoSlots: true,
  },
];

export interface StoryMediaSlot {
  kind: 'image' | 'video';
  name: string;
  objectUrl: string;
  imageEl?: HTMLImageElement;
  videoEl?: HTMLVideoElement;
  durationSec?: number;
}

export interface StoryRenderConfig {
  width: number;
  height: number;
  scale?: number;
  templateId: StoryTemplateId;
  palette: StoryPalette;
  filterCss: string;
  textScalePct: number; // 60..150
  slot1: StoryMediaSlot | null;
  slot2: StoryMediaSlot | null;
  headline: string;
  caption: string;
  dateStamp: string;
  showDateStamp: boolean;
  enableMotion: boolean;
  enableGrain: boolean;
  grainCanvas: HTMLCanvasElement | null;
  timeSec: number;
  durationSec: number;
}

// ── iOS Safari Canvas Filter Detection & Pixel-Grading Fallback ──────────

let cachedNativeFilterSupport: boolean | null = null;

function supportsNativeCanvasFilter(): boolean {
  if (cachedNativeFilterSupport !== null) return cachedNativeFilterSupport;
  if (typeof document === 'undefined') {
    cachedNativeFilterSupport = false;
    return false;
  }

  try {
    const test = document.createElement('canvas');
    test.width = 2;
    test.height = 2;
    const ctx = test.getContext('2d', { willReadFrequently: true });
    if (!ctx || !('filter' in ctx)) {
      cachedNativeFilterSupport = false;
      return false;
    }

    ctx.filter = 'grayscale(100%)';
    ctx.fillStyle = '#FF0000';
    ctx.fillRect(0, 0, 2, 2);
    const [r, g] = ctx.getImageData(0, 0, 1, 1).data;
    // If grayscale worked, R and G are equal; on iOS Safari R stays 255 and G stays 0
    cachedNativeFilterSupport = Math.abs(r - g) < 5;
  } catch {
    cachedNativeFilterSupport = false;
  }

  return cachedNativeFilterSupport;
}

interface FilterGradeSpec {
  grayscale?: number;
  sepia?: number;
  contrast?: number;
  saturate?: number;
  brightness?: number;
  hueRotateDeg?: number;
}

const FILTER_SPECS_BY_ID: Record<StoryFilterId, FilterGradeSpec> = {
  none: {},
  'bw-noir': { grayscale: 1, contrast: 1.25, brightness: 0.98 },
  'polaroid-warm': { sepia: 0.22, contrast: 1.06, saturate: 1.16, brightness: 1.04 },
  'portra-400': { sepia: 0.14, contrast: 0.96, saturate: 1.15, brightness: 1.05 },
  'vintage-fade': { sepia: 0.25, contrast: 0.86, saturate: 0.82, brightness: 1.08 },
  'cinema-cool': { contrast: 1.15, saturate: 0.9, hueRotateDeg: -8, brightness: 0.97 },
  'vivid-pop': { contrast: 1.12, saturate: 1.32, brightness: 1.02 },
};

function resolveFilterId(filterCss: string): StoryFilterId {
  if (!filterCss || filterCss === 'none') return 'none';
  const match = STORY_FILTERS.find((f) => f.cssFilter === filterCss);
  return match ? match.id : 'none';
}

function applyPixelFilterToCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  filterId: StoryFilterId,
): void {
  if (filterId === 'none') return;
  const spec = FILTER_SPECS_BY_ID[filterId];
  const imgData = ctx.getImageData(0, 0, w, h);
  const data = imgData.data;

  const gray = spec.grayscale ?? 0;
  const sep = spec.sepia ?? 0;
  const sat = spec.saturate ?? 1;
  const con = spec.contrast ?? 1;
  const bri = spec.brightness ?? 1;

  // Precompute optional hue rotation matrix
  let hasHue = false;
  let h00 = 1, h01 = 0, h02 = 0;
  let h10 = 0, h11 = 1, h12 = 0;
  let h20 = 0, h21 = 0, h22 = 1;
  if (spec.hueRotateDeg) {
    hasHue = true;
    const rad = (spec.hueRotateDeg * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    h00 = 0.213 + cos * 0.787 - sin * 0.213;
    h01 = 0.715 - cos * 0.715 - sin * 0.715;
    h02 = 0.072 - cos * 0.072 + sin * 0.928;
    h10 = 0.213 - cos * 0.213 + sin * 0.143;
    h11 = 0.715 + cos * 0.285 + sin * 0.14;
    h12 = 0.072 - cos * 0.072 - sin * 0.283;
    h20 = 0.213 - cos * 0.213 - sin * 0.787;
    h21 = 0.715 - cos * 0.715 + sin * 0.715;
    h22 = 0.072 + cos * 0.928 + sin * 0.072;
  }

  for (let i = 0; i < data.length; i += 4) {
    let r = data[i];
    let g = data[i + 1];
    let b = data[i + 2];

    if (sep > 0) {
      const sr = r * 0.393 + g * 0.769 + b * 0.189;
      const sg = r * 0.349 + g * 0.686 + b * 0.168;
      const sb = r * 0.272 + g * 0.534 + b * 0.131;
      r = r + (sr - r) * sep;
      g = g + (sg - g) * sep;
      b = b + (sb - b) * sep;
    }

    if (gray > 0) {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = r + (l - r) * gray;
      g = g + (l - g) * gray;
      b = b + (l - b) * gray;
    }

    if (hasHue) {
      const nr = r * h00 + g * h01 + b * h02;
      const ng = r * h10 + g * h11 + b * h12;
      const nb = r * h20 + g * h21 + b * h22;
      r = nr;
      g = ng;
      b = nb;
    }

    if (sat !== 1) {
      const l = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      r = l + (r - l) * sat;
      g = l + (g - l) * sat;
      b = l + (b - l) * sat;
    }

    if (con !== 1) {
      r = (r - 128) * con + 128;
      g = (g - 128) * con + 128;
      b = (b - 128) * con + 128;
    }

    if (bri !== 1) {
      r *= bri;
      g *= bri;
      b *= bri;
    }

    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }

  ctx.putImageData(imgData, 0, 0);
}

const filteredImageCache = new WeakMap<HTMLImageElement, Map<StoryFilterId, HTMLCanvasElement>>();
let videoScratchCanvas: HTMLCanvasElement | null = null;

function getFilteredImageCanvas(
  img: HTMLImageElement,
  filterId: StoryFilterId,
): HTMLCanvasElement {
  let byFilter = filteredImageCache.get(img);
  if (!byFilter) {
    byFilter = new Map();
    filteredImageCache.set(img, byFilter);
  }

  const existing = byFilter.get(filterId);
  if (existing) return existing;

  // Cap offscreen graded copy at 1400px max side so it's fast on iPhone & sharp for 1080p export
  const maxDim = 1400;
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));

  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.drawImage(img, 0, 0, w, h);
    applyPixelFilterToCanvas(ctx, w, h, filterId);
  }

  byFilter.set(filterId, c);
  return c;
}

function getFilteredVideoCanvas(
  video: HTMLVideoElement,
  slotW: number,
  slotH: number,
  renderScale: number,
  filterId: StoryFilterId,
): HTMLCanvasElement {
  const targetW = Math.max(2, Math.round(slotW * renderScale));
  const targetH = Math.max(2, Math.round(slotH * renderScale));

  if (!videoScratchCanvas) {
    videoScratchCanvas = document.createElement('canvas');
  }
  if (videoScratchCanvas.width !== targetW || videoScratchCanvas.height !== targetH) {
    videoScratchCanvas.width = targetW;
    videoScratchCanvas.height = targetH;
  }

  const ctx = videoScratchCanvas.getContext('2d', { willReadFrequently: true });
  if (ctx) {
    ctx.clearRect(0, 0, targetW, targetH);
    drawMediaCover(
      ctx,
      video,
      video.videoWidth || 1080,
      video.videoHeight || 1920,
      0,
      0,
      targetW,
      targetH,
    );
    applyPixelFilterToCanvas(ctx, targetW, targetH, filterId);
  }

  return videoScratchCanvas;
}

// ── Grain & Motion Helpers ───────────────────────────────────────────────

export function buildFilmGrainCache(): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 240;
  c.height = 426;
  const ctx = c.getContext('2d');
  if (!ctx) return c;

  const img = ctx.createImageData(c.width, c.height);
  const data = img.data;
  for (let i = 0; i < data.length; i += 4) {
    const v = Math.floor(Math.random() * 255);
    data[i] = v;
    data[i + 1] = v;
    data[i + 2] = v;
    data[i + 3] = 24;
  }
  ctx.putImageData(img, 0, 0);
  return c;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function drawSlotContent(
  ctx: CanvasRenderingContext2D,
  slot: StoryMediaSlot | null,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  kenBurnsZoom: number,
  filterCss: string,
  renderScale: number,
  placeholderLabel: string,
  mutedColor: string,
): void {
  const filterId = resolveFilterId(filterCss);
  const useNativeFilter = filterId === 'none' || supportsNativeCanvasFilter();

  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (slot?.kind === 'image' && slot.imageEl) {
    const cx = x + w / 2;
    const cy = y + h / 2;
    ctx.translate(cx, cy);
    ctx.scale(kenBurnsZoom, kenBurnsZoom);
    ctx.translate(-cx, -cy);

    if (useNativeFilter) {
      ctx.filter = filterCss;
      drawMediaCover(
        ctx,
        slot.imageEl,
        slot.imageEl.naturalWidth,
        slot.imageEl.naturalHeight,
        x,
        y,
        w,
        h,
      );
      ctx.filter = 'none';
    } else {
      const graded = getFilteredImageCanvas(slot.imageEl, filterId);
      drawMediaCover(ctx, graded, graded.width, graded.height, x, y, w, h);
    }
  } else if (slot?.kind === 'video' && slot.videoEl && slot.videoEl.readyState >= 2) {
    if (useNativeFilter) {
      ctx.filter = filterCss;
      drawMediaCover(
        ctx,
        slot.videoEl,
        slot.videoEl.videoWidth || 1080,
        slot.videoEl.videoHeight || 1920,
        x,
        y,
        w,
        h,
      );
      ctx.filter = 'none';
    } else {
      const gradedFrame = getFilteredVideoCanvas(slot.videoEl, w, h, renderScale, filterId);
      ctx.drawImage(gradedFrame, x, y, w, h);
    }
  } else {
    ctx.fillStyle = 'rgba(128, 128, 128, 0.14)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(128, 128, 128, 0.25)';
    ctx.lineWidth = 2;
    ctx.setLineDash([12, 10]);
    ctx.strokeRect(x + 16, y + 16, w - 32, h - 32);
    ctx.setLineDash([]);

    ctx.fillStyle = mutedColor;
    ctx.font = '500 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(placeholderLabel, x + w / 2, y + h / 2);
  }

  ctx.restore();
}

export function renderStoryFrame(
  ctx: CanvasRenderingContext2D,
  cfg: StoryRenderConfig,
): void {
  const {
    width,
    height,
    scale = 1,
    templateId,
    palette,
    filterCss,
    textScalePct,
    slot1,
    slot2,
    headline,
    caption,
    dateStamp,
    showDateStamp,
    enableMotion,
    enableGrain,
    grainCanvas,
    timeSec,
    durationSec,
  } = cfg;

  const enter = enableMotion ? easeOutCubic(timeSec / 0.85) : 1;
  const progress = durationSec > 0 ? Math.min(1, timeSec / durationSec) : 0;
  const kenBurns = enableMotion ? 1 + progress * 0.075 : 1;
  const tScale = textScalePct / 100;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // ── 1. POLAROID CLASSIC ──────────────────────────────────────────────
  if (templateId === 'polaroid') {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = palette.muted;
    ctx.font = `500 ${Math.round(22 * tScale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((headline || 'STUDIO ARCHIVE').toUpperCase(), width / 2, 150);

    const cardW = 860;
    const cardH = 1080;
    const cardX = (width - cardW) / 2;
    const cardY = 340 + (1 - enter) * 70;
    const swayDeg = enableMotion ? Math.sin(timeSec * 1.1) * 1.1 - 1.6 : -1.6;

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.translate(width / 2, cardY + cardH / 2);
    ctx.rotate((swayDeg * Math.PI) / 180);
    ctx.translate(-width / 2, -(cardY + cardH / 2));

    ctx.save();
    ctx.shadowColor = 'rgba(0, 0, 0, 0.28)';
    ctx.shadowBlur = 54;
    ctx.shadowOffsetY = 24;
    ctx.fillStyle = palette.card;
    drawRoundedRectPath(ctx, cardX, cardY, cardW, cardH, 10);
    ctx.fill();
    ctx.restore();

    const pad = 44;
    const photoW = cardW - pad * 2;
    const photoH = 810;
    drawSlotContent(
      ctx,
      slot1,
      cardX + pad,
      cardY + pad,
      photoW,
      photoH,
      4,
      kenBurns,
      filterCss,
      scale,
      'DROP PHOTO OR VIDEO',
      palette.muted,
    );

    ctx.fillStyle = 'rgba(230, 222, 206, 0.72)';
    ctx.fillRect(width / 2 - 120, cardY - 26, 240, 52);

    ctx.fillStyle = palette.ink;
    ctx.font = `italic 400 ${Math.round(54 * tScale)}px "Instrument Serif", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(caption || 'Golden hour in the studio', width / 2, cardY + photoH + 136);

    if (showDateStamp) {
      ctx.fillStyle = palette.accent;
      ctx.font = `600 ${Math.round(22 * tScale)}px "JetBrains Mono", monospace`;
      ctx.fillText(dateStamp || '01 · 01 · 27', width / 2, cardY + photoH + 196);
    }

    ctx.restore();
  }

  // ── 2. 35MM FILM STRIP ───────────────────────────────────────────────
  else if (templateId === 'film-35mm') {
    ctx.fillStyle = '#0D0D0F';
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = '#232329';
    const holeW = 46;
    const holeH = 66;
    const driftY = enableMotion ? (timeSec * 14) % 116 : 0;
    for (let y = -116; y < height + 116; y += 116) {
      drawRoundedRectPath(ctx, 26, y + driftY, holeW, holeH, 10);
      ctx.fill();
      drawRoundedRectPath(ctx, width - 26 - holeW, y + driftY, holeW, holeH, 10);
      ctx.fill();
    }

    ctx.fillStyle = '#FF6B2B';
    ctx.font = `700 ${Math.round(24 * tScale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((headline || 'PORTRA 400 · 36A').toUpperCase(), 112, 92);

    if (showDateStamp) {
      ctx.fillStyle = '#A1A1AA';
      ctx.textAlign = 'right';
      ctx.fillText(dateStamp || '01 · 01 · 27', width - 112, 92);
    }

    const frameX = 112;
    const frameW = width - 224;
    const offsetY = (1 - enter) * 45;

    ctx.save();
    ctx.globalAlpha = enter;

    if (slot2) {
      drawSlotContent(ctx, slot1, frameX, 150 + offsetY, frameW, 740, 14, kenBurns, filterCss, scale, 'FRAME 01', '#71717A');
      drawSlotContent(ctx, slot2, frameX, 940 + offsetY, frameW, 740, 14, kenBurns, filterCss, scale, 'FRAME 02', '#71717A');
    } else {
      drawSlotContent(
        ctx,
        slot1,
        frameX,
        150 + offsetY,
        frameW,
        1520,
        16,
        kenBurns,
        filterCss,
        scale,
        'DROP PHOTO OR VIDEO',
        '#71717A',
      );
    }

    ctx.restore();

    ctx.fillStyle = '#F4F4F6';
    ctx.font = `italic 400 ${Math.round(48 * tScale)}px "Instrument Serif", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(caption || 'Shot on 35mm · Local Cut', width / 2, 1786);

    ctx.fillStyle = '#FF6B2B';
    ctx.font = '600 20px "JetBrains Mono", monospace';
    ctx.fillText('▲ 14A     24 FPS     KODAK SAFETY FILM', width / 2, 1852);
  }

  // ── 3. EDITORIAL MAGAZINE ────────────────────────────────────────────
  else if (templateId === 'editorial') {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    ctx.fillStyle = palette.ink;
    ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('ISSUE NO. 01', 84, 110);
    ctx.textAlign = 'right';
    ctx.fillText(showDateStamp ? dateStamp || 'JAN 2027' : 'ATELIER', width - 84, 110);

    ctx.strokeStyle = palette.ink;
    ctx.globalAlpha = 0.25;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(84, 148);
    ctx.lineTo(width - 84, 148);
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.globalAlpha = enter;
    ctx.fillStyle = palette.ink;
    ctx.font = `400 ${Math.round(108 * tScale)}px "Instrument Serif", Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(headline || 'The Quiet Edit', width / 2, 255 + (1 - enter) * 28);

    const mediaX = 84;
    const mediaY = 360 + (1 - enter) * 40;
    const mediaW = width - 168;
    const mediaH = 1230;

    drawSlotContent(
      ctx,
      slot1,
      mediaX,
      mediaY,
      mediaW,
      mediaH,
      8,
      kenBurns,
      filterCss,
      scale,
      'DROP EDITORIAL MEDIA',
      palette.muted,
    );

    ctx.strokeStyle = palette.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 60, 1656);
    ctx.lineTo(width / 2 + 60, 1656);
    ctx.stroke();

    ctx.fillStyle = palette.ink;
    ctx.font = `500 ${Math.round(32 * tScale)}px "Inter", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText(caption || 'Crafted locally · Zero templates wasted', width / 2, 1696);

    ctx.fillStyle = palette.muted;
    ctx.font = '500 20px "JetBrains Mono", monospace';
    ctx.fillText('ATELIER EDITORIAL STUDIO', width / 2, 1774);
    ctx.restore();
  }

  // ── 4. MINIMAL SPLIT-SCREEN ──────────────────────────────────────────
  else if (templateId === 'split-screen') {
    ctx.fillStyle = palette.bg;
    ctx.fillRect(0, 0, width, height);

    const pad = 64;
    const gap = 36;
    const slotW = width - pad * 2;
    const slotH = 770;
    const topY = 170 + (1 - enter) * 40;
    const botY = topY + slotH + gap;

    ctx.save();
    ctx.globalAlpha = enter;

    ctx.fillStyle = palette.ink;
    ctx.font = `600 ${Math.round(22 * tScale)}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText((headline || 'DAILY FRAMES').toUpperCase(), pad, 106);

    if (showDateStamp) {
      ctx.fillStyle = palette.accent;
      ctx.textAlign = 'right';
      ctx.fillText(dateStamp || '01 · 01 · 27', width - pad, 106);
    }

    drawSlotContent(ctx, slot1, pad, topY, slotW, slotH, 28, kenBurns, filterCss, scale, 'TOP SLOT · PHOTO / VIDEO', palette.muted);
    drawSlotContent(ctx, slot2, pad, botY, slotW, slotH, 28, kenBurns, filterCss, scale, 'BOTTOM SLOT · PHOTO / VIDEO', palette.muted);

    const pillText = caption || 'Behind the scenes';
    const pillFontSize = Math.round(40 * tScale);
    ctx.font = `italic 400 ${pillFontSize}px "Instrument Serif", Georgia, serif`;
    const pillW = Math.min(width - 140, ctx.measureText(pillText).width + 96);
    const pillH = Math.max(68, Math.round(pillFontSize * 1.9));
    const pillX = (width - pillW) / 2;
    const pillY = topY + slotH + gap / 2 - pillH / 2;

    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 24;
    ctx.fillStyle = palette.card;
    drawRoundedRectPath(ctx, pillX, pillY, pillW, pillH, pillH / 2);
    ctx.fill();
    ctx.restore();

    ctx.fillStyle = palette.ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(pillText, width / 2, pillY + pillH / 2 + 2);

    ctx.restore();
  }

  if (enableGrain && grainCanvas) {
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.drawImage(grainCanvas, 0, 0, width, height);
    ctx.restore();
  }

  ctx.restore();
}