import { drawMediaCover, drawRoundedRectPath } from '../../lib/canvas/drawRoundedMedia';

export interface LyricLine {
  id: string;
  text: string;
  startSec: number;
  endSec: number;
}

export type LyricSourceMode = 'video' | 'photo-music';

export type LyricAspectId = '9:16' | '4:5' | '1:1' | '16:9';

export const LYRIC_ASPECTS: Array<{
  id: LyricAspectId;
  label: string;
  width: number;
  height: number;
}> = [
  { id: '9:16', label: '9:16 Reels', width: 1080, height: 1920 },
  { id: '4:5', label: '4:5 Feed', width: 1080, height: 1350 },
  { id: '1:1', label: '1:1 Square', width: 1080, height: 1080 },
  { id: '16:9', label: '16:9 Wide', width: 1920, height: 1080 },
];

export type LyricPhotoMotionId = 'ken-burns-in' | 'ken-burns-out' | 'static';

export const LYRIC_PHOTO_MOTIONS: Array<{
  id: LyricPhotoMotionId;
  label: string;
}> = [
  { id: 'ken-burns-in', label: 'Slow Zoom In' },
  { id: 'ken-burns-out', label: 'Zoom Out' },
  { id: 'static', label: 'Static' },
];

export type LyricFontId =
  | 'great-vibes'
  | 'alex-brush'
  | 'parisienne'
  | 'allura'
  | 'sacramento'
  | 'pinyon-script'
  | 'dancing-script'
  | 'cormorant'
  | 'playfair-italic'
  | 'instrument'
  | 'cinzel'
  | 'inter-clean';

export interface LyricFontPreset {
  id: LyricFontId;
  name: string;
  sample: string;
  fontFamily: string;
  fontStyle: string;
  fontWeight: number;
  sizeMultiplier: number; // script fonts run naturally smaller than sans
}

export const LYRIC_FONTS: LyricFontPreset[] = [
  {
    id: 'great-vibes',
    name: 'Great Vibes',
    sample: 'Golden hour',
    fontFamily: '"Great Vibes", cursive',
    fontStyle: 'normal',
    fontWeight: 400,
    sizeMultiplier: 1.32,
  },
  {
    id: 'alex-brush',
    name: 'Alex Brush',
    sample: 'Midnight sky',
    fontFamily: '"Alex Brush", cursive',
    fontStyle: 'normal',
    fontWeight: 400,
    sizeMultiplier: 1.28,
  },
  {
    id: 'parisienne',
    name: 'Parisienne',
    sample: 'Dreamy light',
    fontFamily: '"Parisienne", cursive',
    fontStyle: 'normal',
    fontWeight: 400,
    sizeMultiplier: 1.24,
  },
  {
    id: 'allura',
    name: 'Allura',
    sample: 'Velvet night',
    fontFamily: '"Allura", cursive',
    fontStyle: 'normal',
    fontWeight: 400,
    sizeMultiplier: 1.36,
  },
  {
    id: 'sacramento',
    name: 'Sacramento',
    sample: 'Quiet pulse',
    fontFamily: '"Sacramento", cursive',
    fontStyle: 'normal',
    fontWeight: 400,
    sizeMultiplier: 1.34,
  },
  {
    id: 'pinyon-script',
    name: 'Pinyon Script',
    sample: 'Timeless love',
    fontFamily: '"Pinyon Script", cursive',
    fontStyle: 'normal',
    fontWeight: 400,
    sizeMultiplier: 1.34,
  },
  {
    id: 'dancing-script',
    name: 'Dancing Script',
    sample: 'Stay with me',
    fontFamily: '"Dancing Script", cursive',
    fontStyle: 'normal',
    fontWeight: 600,
    sizeMultiplier: 1.15,
  },
  {
    id: 'cormorant',
    name: 'Cormorant Italic',
    sample: 'Softly fading',
    fontFamily: '"Cormorant Garamond", Georgia, serif',
    fontStyle: 'italic',
    fontWeight: 600,
    sizeMultiplier: 1.12,
  },
  {
    id: 'playfair-italic',
    name: 'Playfair Editorial',
    sample: 'Pure cinema',
    fontFamily: '"Playfair Display", Georgia, serif',
    fontStyle: 'italic',
    fontWeight: 600,
    sizeMultiplier: 0.98,
  },
  {
    id: 'instrument',
    name: 'Instrument Serif',
    sample: 'Quiet cinema',
    fontFamily: '"Instrument Serif", Georgia, serif',
    fontStyle: 'italic',
    fontWeight: 400,
    sizeMultiplier: 1.14,
  },
  {
    id: 'cinzel',
    name: 'Cinzel Film',
    sample: 'AFTER HOURS',
    fontFamily: '"Cinzel", Georgia, serif',
    fontStyle: 'normal',
    fontWeight: 600,
    sizeMultiplier: 0.84,
  },
  {
    id: 'inter-clean',
    name: 'Minimal Sans',
    sample: 'Clean aesthetic',
    fontFamily: '"Inter", sans-serif',
    fontStyle: 'normal',
    fontWeight: 600,
    sizeMultiplier: 0.86,
  },
];

export type LyricAnimationId =
  | 'ink-fade'
  | 'karaoke-glow'
  | 'script-sweep'
  | 'music-stack'
  | 'blur-bloom'
  | 'typewriter'
  | 'word-pop'
  | 'cinematic-drift';

export const LYRIC_ANIMATIONS: Array<{
  id: LyricAnimationId;
  label: string;
  hint: string;
}> = [
  { id: 'ink-fade', label: 'Ink Fade', hint: 'Soft poetic float & fade' },
  { id: 'karaoke-glow', label: 'Karaoke Glow', hint: 'Word-by-word highlight' },
  { id: 'script-sweep', label: 'Script Sweep', hint: 'Calligraphy write reveal' },
  { id: 'music-stack', label: 'Music Stack', hint: 'Prev · Active · Next lines' },
  { id: 'blur-bloom', label: 'Blur Bloom', hint: 'Soft bokeh focus-in' },
  { id: 'typewriter', label: 'Typewriter', hint: 'Letter-by-letter + cursor' },
  { id: 'word-pop', label: 'Word Pop', hint: 'Springy beat-synced pop' },
  { id: 'cinematic-drift', label: 'Cinematic Drift', hint: 'Slow film-title spread' },
];

export type LyricThemeId = 'pure-glow' | 'champagne' | 'rose-pearl' | 'ember' | 'obsidian-pill';

export interface LyricThemePreset {
  id: LyricThemeId;
  name: string;
  textColor: string;
  dimColor: string;
  glowColor: string;
  glowBlur: number;
  pillBg: string | null;
  swatch: string;
}

export const LYRIC_THEMES: LyricThemePreset[] = [
  {
    id: 'pure-glow',
    name: 'Pure Glow',
    textColor: '#FFFFFF',
    dimColor: 'rgba(255, 255, 255, 0.36)',
    glowColor: 'rgba(255, 255, 255, 0.65)',
    glowBlur: 24,
    pillBg: null,
    swatch: '#FFFFFF',
  },
  {
    id: 'champagne',
    name: 'Champagne',
    textColor: '#FBEBD1',
    dimColor: 'rgba(251, 235, 209, 0.35)',
    glowColor: 'rgba(245, 198, 122, 0.72)',
    glowBlur: 26,
    pillBg: null,
    swatch: '#F5C67A',
  },
  {
    id: 'rose-pearl',
    name: 'Blush Pearl',
    textColor: '#FFE8F0',
    dimColor: 'rgba(255, 232, 240, 0.35)',
    glowColor: 'rgba(255, 148, 188, 0.72)',
    glowBlur: 26,
    pillBg: null,
    swatch: '#FF94BC',
  },
  {
    id: 'ember',
    name: 'Sunset Ember',
    textColor: '#FF7A3D',
    dimColor: 'rgba(255, 255, 255, 0.42)',
    glowColor: 'rgba(255, 77, 0, 0.65)',
    glowBlur: 24,
    pillBg: null,
    swatch: '#FF5B1A',
  },
  {
    id: 'obsidian-pill',
    name: 'Glass Pill',
    textColor: '#FFFFFF',
    dimColor: 'rgba(255, 255, 255, 0.42)',
    glowColor: 'rgba(0, 0, 0, 0.4)',
    glowBlur: 8,
    pillBg: 'rgba(12, 12, 15, 0.62)',
    swatch: '#1F1F26',
  },
];

export type LyricQualityId = '1080p30' | '1080p60' | '4k30';

export const LYRIC_QUALITIES: Array<{
  id: LyricQualityId;
  label: string;
  spec: string;
  fps: number;
  bitrate: number;
  scale: 1 | 2;
}> = [
  { id: '1080p30', label: '1080p Standard', spec: '30fps · 10 Mbps · Fast', fps: 30, bitrate: 10_000_000, scale: 1 },
  { id: '1080p60', label: '1080p · 60fps', spec: '60fps · 16 Mbps · Silky', fps: 60, bitrate: 16_000_000, scale: 1 },
  { id: '4k30', label: '4K UHD Max (2×)', spec: '30fps · 30 Mbps · Razor sharp', fps: 30, bitrate: 30_000_000, scale: 2 },
];

// ── Lyric / SRT / LRC Parsing ────────────────────────────────────────────

function parseSrtTime(raw: string): number {
  const m = raw.trim().match(/(\d+):(\d+):(\d+)[,.](\d+)/);
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, '0')) / 1000;
}

export function parseLyricsInput(rawText: string, totalDurationSec: number): LyricLine[] {
  const trimmed = rawText.trim();
  if (!trimmed) return [];

  const safeDur = Math.max(2, totalDurationSec || 15);

  // 1. Detect SRT format
  if (trimmed.includes('-->')) {
    const blocks = trimmed.split(/\r?\n\r?\n+/);
    const parsed: LyricLine[] = [];
    for (const block of blocks) {
      const lines = block.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const timeLineIdx = lines.findIndex((l) => l.includes('-->'));
      if (timeLineIdx === -1) continue;
      const [startRaw, endRaw] = lines[timeLineIdx].split('-->');
      const text = lines.slice(timeLineIdx + 1).join(' ').trim();
      if (!text) continue;
      const startSec = parseSrtTime(startRaw);
      const endSec = Math.max(startSec + 0.4, parseSrtTime(endRaw));
      parsed.push({
        id: `ly-${Date.now()}-${parsed.length}`,
        text,
        startSec,
        endSec,
      });
    }
    if (parsed.length > 0) return parsed;
  }

  // 2. Detect LRC format: [mm:ss.xx] lyrics
  const lrcRegex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;
  const rawLines = trimmed.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const lrcMatches: Array<{ startSec: number; text: string }> = [];

  for (const line of rawLines) {
    const match = line.match(lrcRegex);
    if (match) {
      const mins = Number(match[1]);
      const secs = Number(match[2]);
      const frac = match[3] ? Number(match[3].padEnd(3, '0')) / 1000 : 0;
      const text = match[4].trim();
      if (text) {
        lrcMatches.push({ startSec: mins * 60 + secs + frac, text });
      }
    }
  }

  if (lrcMatches.length > 0) {
    lrcMatches.sort((a, b) => a.startSec - b.startSec);
    return lrcMatches.map((item, idx) => {
      const nextStart = lrcMatches[idx + 1]?.startSec;
      const endSec =
        nextStart !== undefined
          ? Math.max(item.startSec + 0.4, nextStart - 0.05)
          : Math.min(safeDur, item.startSec + 3.2);
      return {
        id: `ly-${Date.now()}-${idx}`,
        text: item.text,
        startSec: item.startSec,
        endSec,
      };
    });
  }

  // 3. Plain pasted lyrics: evenly distribute across the duration
  const perLine = safeDur / rawLines.length;
  return rawLines.map((text, idx) => ({
    id: `ly-${Date.now()}-${idx}`,
    text,
    startSec: Number((idx * perLine).toFixed(2)),
    endSec: Number(Math.min(safeDur, (idx + 1) * perLine - 0.05).toFixed(2)),
  }));
}

// ── Canvas Renderer (1:1 identical in Preview & MP4 Export) ──────────────

export interface LyricRenderConfig {
  width: number;
  height: number;
  scale: number;
  videoEl: HTMLVideoElement | null;
  imageEl?: HTMLImageElement | null;
  photoMotion?: LyricPhotoMotionId;
  totalDurationSec?: number;
  lines: LyricLine[];
  timeSec: number;
  font: LyricFontPreset;
  animation: LyricAnimationId;
  theme: LyricThemePreset;
  fontSizePx: number; // base size at 1080px width (e.g., 64)
  verticalPosPct: number; // 15..88
  scrimOpacity: number; // 0..0.65
}

function easeOutCubic(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - x, 3);
}

function easeOutBack(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const wrapped: string[] = [];
  let current = words[0];

  for (let i = 1; i < words.length; i++) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      wrapped.push(current);
      current = words[i];
    }
  }
  wrapped.push(current);
  return wrapped;
}

function buildFontString(font: LyricFontPreset, px: number): string {
  return `${font.fontStyle} ${font.fontWeight} ${Math.round(px)}px ${font.fontFamily}`;
}

function drawTrackedCenteredText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  trackingPx: number,
): void {
  const chars = Array.from(text);
  if (chars.length === 0) return;

  const widths = chars.map((ch) => ctx.measureText(ch).width);
  const totalW =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, chars.length - 1) * trackingPx;

  let cursorX = centerX - totalW / 2;
  ctx.save();
  ctx.textAlign = 'left';
  chars.forEach((ch, idx) => {
    ctx.fillText(ch, cursorX, y);
    cursorX += widths[idx] + trackingPx;
  });
  ctx.restore();
}

export function renderLyricFrame(
  ctx: CanvasRenderingContext2D,
  cfg: LyricRenderConfig,
): void {
  const {
    width,
    height,
    scale,
    videoEl,
    imageEl,
    photoMotion = 'ken-burns-in',
    totalDurationSec = 12,
    lines,
    timeSec,
    font,
    animation,
    theme,
    fontSizePx,
    verticalPosPct,
    scrimOpacity,
  } = cfg;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Background: Video OR Photo (with optional Ken Burns slow zoom)
  ctx.fillStyle = '#0B0B0C';
  ctx.fillRect(0, 0, width, height);

  if (videoEl && videoEl.readyState >= 2) {
    drawMediaCover(
      ctx,
      videoEl,
      videoEl.videoWidth || width,
      videoEl.videoHeight || height,
      0,
      0,
      width,
      height,
    );
  } else if (imageEl && imageEl.complete && imageEl.naturalWidth > 0) {
    const safeDur = Math.max(1, totalDurationSec);
    const tNorm = Math.max(0, Math.min(1, timeSec / safeDur));
    let zoom = 1;
    if (photoMotion === 'ken-burns-in') {
      zoom = 1 + 0.1 * tNorm;
    } else if (photoMotion === 'ken-burns-out') {
      zoom = 1.1 - 0.1 * tNorm;
    }

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(zoom, zoom);
    ctx.translate(-width / 2, -height / 2);
    drawMediaCover(
      ctx,
      imageEl,
      imageEl.naturalWidth,
      imageEl.naturalHeight,
      0,
      0,
      width,
      height,
    );
    ctx.restore();
  } else {
    const bgGrad = ctx.createLinearGradient(0, 0, width, height);
    bgGrad.addColorStop(0, '#141318');
    bgGrad.addColorStop(1, '#09090B');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);
  }

  // 2. Optional subtle editorial scrim / contrast vignette
  if (scrimOpacity > 0.01) {
    const grad = ctx.createRadialGradient(
      width / 2,
      height * (verticalPosPct / 100),
      width * 0.12,
      width / 2,
      height * (verticalPosPct / 100),
      Math.max(width, height) * 0.72,
    );
    grad.addColorStop(0, `rgba(0, 0, 0, ${scrimOpacity * 0.55})`);
    grad.addColorStop(1, `rgba(0, 0, 0, ${scrimOpacity})`);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);
  }

  // 3. Find active lyric index
  const activeIdx = lines.findIndex((l) => timeSec >= l.startSec && timeSec <= l.endSec);
  if (activeIdx === -1) {
    ctx.restore();
    return;
  }

  const activeLine = lines[activeIdx];
  const lineDur = Math.max(0.25, activeLine.endSec - activeLine.startSec);
  const elapsed = Math.max(0, timeSec - activeLine.startSec);
  const remaining = Math.max(0, activeLine.endSec - timeSec);
  const progress = Math.max(0, Math.min(1, elapsed / lineDur));

  const fadeIn = easeOutCubic(Math.min(1, elapsed / Math.min(0.38, lineDur * 0.35)));
  const fadeOut = easeOutCubic(Math.min(1, remaining / Math.min(0.28, lineDur * 0.25)));
  const alpha = Math.min(fadeIn, fadeOut);

  const widthFactor = width / 1080;
  const computedPx = fontSizePx * font.sizeMultiplier * widthFactor;
  const lineHeight = computedPx * 1.24;
  const maxTextW = width * 0.84;
  const anchorY = height * (verticalPosPct / 100);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // ── STYLE: MUSIC STACK (Prev · Active · Next) ────────────────────────
  if (animation === 'music-stack') {
    const prevLine = activeIdx > 0 ? lines[activeIdx - 1] : null;
    const nextLine = activeIdx < lines.length - 1 ? lines[activeIdx + 1] : null;
    const floatY = (1 - fadeIn) * 26 * widthFactor;

    const drawSecondary = (text: string, y: number, opacity: number) => {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.font = buildFontString(font, computedPx * 0.7);
      ctx.fillStyle = theme.dimColor;
      ctx.shadowColor = 'rgba(0,0,0,0.55)';
      ctx.shadowBlur = 12 * widthFactor;
      const wrapped = wrapTextLines(ctx, text, maxTextW);
      ctx.fillText(wrapped[0] ?? text, width / 2, y);
      ctx.restore();
    };

    ctx.font = buildFontString(font, computedPx);
    const activeWrapped = wrapTextLines(ctx, activeLine.text, maxTextW);
    const blockH = activeWrapped.length * lineHeight;

    if (prevLine) {
      drawSecondary(prevLine.text, anchorY - blockH / 2 - computedPx * 0.85 + floatY * 0.5, 0.55 * alpha);
    }

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = buildFontString(font, computedPx);
    ctx.fillStyle = theme.textColor;
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = theme.glowBlur * widthFactor;
    activeWrapped.forEach((row, i) => {
      const y = anchorY - blockH / 2 + lineHeight * (i + 0.5) + floatY;
      ctx.fillText(row, width / 2, y);
    });
    ctx.restore();

    if (nextLine) {
      drawSecondary(nextLine.text, anchorY + blockH / 2 + computedPx * 0.85 + floatY * 0.5, 0.45 * alpha);
    }

    ctx.restore();
    return;
  }

  // Prepare wrapped rows for all single-block styles
  ctx.font = buildFontString(font, computedPx);
  const rows = wrapTextLines(ctx, activeLine.text, maxTextW);
  const blockH = rows.length * lineHeight;
  const maxRowWidth = Math.max(...rows.map((r) => ctx.measureText(r).width), 40);

  // Optional Glass Pill Backdrop
  if (theme.pillBg) {
    const padX = 44 * widthFactor;
    const padY = 24 * widthFactor;
    const pillW = Math.min(width * 0.92, maxRowWidth + padX * 2);
    const pillH = blockH + padY * 2;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = theme.pillBg;
    drawRoundedRectPath(
      ctx,
      (width - pillW) / 2,
      anchorY - pillH / 2,
      pillW,
      pillH,
      26 * widthFactor,
    );
    ctx.fill();
    ctx.restore();
  }

  // ── STYLE: BLUR BLOOM (Cinematic Bokeh Focus-In) ─────────────────────
  if (animation === 'blur-bloom') {
    const inT = easeOutCubic(Math.min(1, elapsed / Math.min(0.55, lineDur * 0.42)));
    const outT = easeOutCubic(Math.min(1, remaining / Math.min(0.42, lineDur * 0.3)));
    const focus = Math.min(inT, outT);
    const softness = 1 - focus;
    const bloomScale = 1 + softness * 0.1;

    ctx.save();
    ctx.translate(width / 2, anchorY);
    ctx.scale(bloomScale, bloomScale);
    ctx.translate(-width / 2, -anchorY);
    ctx.font = buildFontString(font, computedPx);

    // Cross-browser soft bokeh halo passes while defocusing (works on iOS Safari too)
    if (softness > 0.04) {
      const spread = softness * 10 * widthFactor;
      const haloOffsets: Array<[number, number]> = [
        [-spread, 0],
        [spread, 0],
        [0, -spread * 0.6],
        [0, spread * 0.6],
      ];
      ctx.fillStyle = theme.textColor;
      ctx.shadowColor = theme.glowColor;
      ctx.shadowBlur = (theme.glowBlur + softness * 36) * widthFactor;
      ctx.globalAlpha = focus * 0.22;
      haloOffsets.forEach(([ox, oy]) => {
        rows.forEach((row, i) => {
          const y = anchorY - blockH / 2 + lineHeight * (i + 0.5);
          ctx.fillText(row, width / 2 + ox, y + oy);
        });
      });
    }

    ctx.globalAlpha = focus;
    ctx.fillStyle = theme.textColor;
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = (theme.glowBlur + softness * 28) * widthFactor;
    rows.forEach((row, i) => {
      const y = anchorY - blockH / 2 + lineHeight * (i + 0.5);
      ctx.fillText(row, width / 2, y);
    });

    ctx.restore();
    ctx.restore();
    return;
  }

  // ── STYLE: TYPEWRITER (Letter-by-Letter + Blinking Cursor) ───────────
  if (animation === 'typewriter') {
    const typeWindow = Math.min(1.5, Math.max(0.35, lineDur * 0.72));
    const totalChars = rows.reduce((acc, r) => acc + Array.from(r).length, 0);
    const visibleChars = Math.min(totalChars, Math.ceil((elapsed / typeWindow) * totalChars));
    let remainingChars = visibleChars;

    ctx.save();
    ctx.globalAlpha = fadeOut;
    ctx.font = buildFontString(font, computedPx);
    ctx.fillStyle = theme.textColor;
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = theme.glowBlur * widthFactor;
    ctx.textAlign = 'left';

    let cursorDrawX = width / 2;
    let cursorDrawY = anchorY;

    rows.forEach((row, rIdx) => {
      const rowChars = Array.from(row);
      const take = Math.max(0, Math.min(rowChars.length, remainingChars));
      remainingChars -= take;

      const fullRowW = ctx.measureText(row).width;
      const startX = (width - fullRowW) / 2;
      const y = anchorY - blockH / 2 + lineHeight * (rIdx + 0.5);

      if (take > 0) {
        const slice = rowChars.slice(0, take).join('');
        ctx.fillText(slice, startX, y);
        cursorDrawX = startX + ctx.measureText(slice).width + 6 * widthFactor;
        cursorDrawY = y;
      } else if (rIdx === 0 && visibleChars === 0) {
        cursorDrawX = startX;
        cursorDrawY = y;
      }
    });

    // Blinking ink cursor
    const blinkOn = Math.floor(elapsed * 2.8) % 2 === 0 || visibleChars < totalChars;
    if (blinkOn) {
      const cursorH = computedPx * 0.78;
      ctx.fillStyle = theme.textColor;
      ctx.fillRect(cursorDrawX, cursorDrawY - cursorH / 2, Math.max(2, 3 * widthFactor), cursorH);
    }

    ctx.restore();
    ctx.restore();
    return;
  }

  // ── STYLE: WORD POP (Springy Beat-Synced Bounce) ─────────────────────
  if (animation === 'word-pop') {
    const allWords = activeLine.text.split(/\s+/).filter(Boolean);
    const staggerWindow = Math.min(1.15, lineDur * 0.65);
    const stepSec = allWords.length > 1 ? staggerWindow / allWords.length : 0;
    let globalWordIdx = 0;

    ctx.save();
    ctx.font = buildFontString(font, computedPx);

    rows.forEach((row, rIdx) => {
      const rowWords = row.split(/\s+/).filter(Boolean);
      const rowW = ctx.measureText(row).width;
      let cursorX = (width - rowW) / 2;
      const baseY = anchorY - blockH / 2 + lineHeight * (rIdx + 0.5);

      rowWords.forEach((word, wIdx) => {
        const piece = wIdx < rowWords.length - 1 ? `${word} ` : word;
        const pieceW = ctx.measureText(piece).width;
        const wordOnlyW = ctx.measureText(word).width;
        const wordStart = globalWordIdx * stepSec;
        const wordAge = elapsed - wordStart;

        if (wordAge >= 0) {
          const popT = Math.min(1, wordAge / 0.28);
          const popScale = 0.68 + 0.32 * easeOutBack(popT);
          const popAlpha = Math.min(easeOutCubic(Math.min(1, wordAge / 0.14)), fadeOut);
          const liftY = (1 - easeOutCubic(popT)) * 18 * widthFactor;
          const wordCenterX = cursorX + wordOnlyW / 2;

          ctx.save();
          ctx.globalAlpha = popAlpha;
          ctx.translate(wordCenterX, baseY + liftY);
          ctx.scale(popScale, popScale);
          ctx.textAlign = 'center';
          ctx.fillStyle = theme.textColor;
          ctx.shadowColor = theme.glowColor;
          ctx.shadowBlur = theme.glowBlur * widthFactor;
          ctx.fillText(word, 0, 0);
          ctx.restore();
        }

        cursorX += pieceW;
        globalWordIdx++;
      });
    });

    ctx.restore();
    ctx.restore();
    return;
  }

  // ── STYLE: CINEMATIC DRIFT (Slow Film-Title Spread) ──────────────────
  if (animation === 'cinematic-drift') {
    const softIn = easeOutCubic(Math.min(1, elapsed / Math.min(0.55, lineDur * 0.4)));
    const softOut = easeOutCubic(Math.min(1, remaining / Math.min(0.45, lineDur * 0.32)));
    const driftAlpha = Math.min(softIn, softOut);
    const driftY = (0.5 - progress) * 26 * widthFactor;
    const trackingPx = (1.5 + progress * 8.5) * widthFactor;

    ctx.save();
    ctx.globalAlpha = driftAlpha;
    ctx.font = buildFontString(font, computedPx);
    ctx.fillStyle = theme.textColor;
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = theme.glowBlur * widthFactor;

    rows.forEach((row, i) => {
      const y = anchorY - blockH / 2 + lineHeight * (i + 0.5) + driftY;
      drawTrackedCenteredText(ctx, row, width / 2, y, trackingPx);
    });

    ctx.restore();
    ctx.restore();
    return;
  }

  // ── STYLE: KARAOKE GLOW (Word-by-Word Illumination) ──────────────────
  if (animation === 'karaoke-glow') {
    const allWords = activeLine.text.split(/\s+/).filter(Boolean);
    const activeWordFloat = progress * allWords.length;
    let globalWordCursor = 0;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = buildFontString(font, computedPx);
    ctx.textAlign = 'left';

    rows.forEach((row, rIdx) => {
      const rowWords = row.split(/\s+/).filter(Boolean);
      const rowW = ctx.measureText(row).width;
      let cursorX = (width - rowW) / 2;
      const y = anchorY - blockH / 2 + lineHeight * (rIdx + 0.5);

      rowWords.forEach((word, wIdx) => {
        const piece = wIdx < rowWords.length - 1 ? `${word} ` : word;
        const wordW = ctx.measureText(piece).width;
        const lit = globalWordCursor <= activeWordFloat;
        const isCurrent = Math.floor(activeWordFloat) === globalWordCursor;

        ctx.save();
        if (lit) {
          ctx.fillStyle = theme.textColor;
          ctx.shadowColor = theme.glowColor;
          ctx.shadowBlur = (isCurrent ? theme.glowBlur * 1.35 : theme.glowBlur * 0.75) * widthFactor;
        } else {
          ctx.fillStyle = theme.dimColor;
          ctx.shadowColor = 'rgba(0,0,0,0.45)';
          ctx.shadowBlur = 8 * widthFactor;
        }
        ctx.fillText(piece, cursorX, y);
        ctx.restore();

        cursorX += wordW;
        globalWordCursor++;
      });
    });

    ctx.restore();
    ctx.restore();
    return;
  }

  // ── STYLE: SCRIPT SWEEP (Calligraphy Left-to-Right Ink Reveal) ───────
  if (animation === 'script-sweep') {
    const revealProgress = easeOutCubic(Math.min(1, elapsed / Math.min(1.1, lineDur * 0.78)));
    const clipLeft = (width - maxRowWidth) / 2 - 40 * widthFactor;
    const clipW = (maxRowWidth + 80 * widthFactor) * revealProgress;

    ctx.save();
    ctx.globalAlpha = fadeOut;
    ctx.beginPath();
    ctx.rect(clipLeft, anchorY - blockH / 2 - 60 * widthFactor, clipW, blockH + 120 * widthFactor);
    ctx.clip();

    ctx.font = buildFontString(font, computedPx);
    ctx.fillStyle = theme.textColor;
    ctx.shadowColor = theme.glowColor;
    ctx.shadowBlur = theme.glowBlur * widthFactor;

    rows.forEach((row, i) => {
      const y = anchorY - blockH / 2 + lineHeight * (i + 0.5);
      ctx.fillText(row, width / 2, y);
    });

    ctx.restore();
    ctx.restore();
    return;
  }

  // ── STYLE: INK FADE (Poetic Float & Glow) ────────────────────────────
  const floatOffset = (1 - fadeIn) * 24 * widthFactor;
  const subtleScale = 0.96 + fadeIn * 0.04;

  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(width / 2, anchorY + floatOffset);
  ctx.scale(subtleScale, subtleScale);
  ctx.translate(-width / 2, -(anchorY + floatOffset));

  ctx.font = buildFontString(font, computedPx);
  ctx.fillStyle = theme.textColor;
  ctx.shadowColor = theme.glowColor;
  ctx.shadowBlur = theme.glowBlur * widthFactor;

  rows.forEach((row, i) => {
    const y = anchorY - blockH / 2 + lineHeight * (i + 0.5) + floatOffset;
    ctx.fillText(row, width / 2, y);
  });

  ctx.restore();
  ctx.restore();
}