import { drawMediaCover, drawRoundedRectPath } from '../../lib/canvas/drawRoundedMedia';
import { drawWallpaper, type WallpaperPreset } from '../../lib/canvas/wallpapers';

export type DeviceFrameId = 'iphone' | 'macbook' | 'browser';
export type MockupAspectId = '16:9' | '4:5' | '1:1' | '9:16';
export type MockupMotionId = 'none' | 'float' | 'tilt-sway' | 'zoom-glide';

export interface MockupMedia {
  kind: 'image' | 'video';
  name: string;
  objectUrl: string;
  imageEl?: HTMLImageElement;
  videoEl?: HTMLVideoElement;
  durationSec?: number;
}

export interface MockupRenderConfig {
  width: number;
  height: number;
  scale?: number;
  device: DeviceFrameId;
  wallpaper: WallpaperPreset;
  media: MockupMedia | null;
  browserUrl: string;
  deviceScalePct: number; // 55..115
  tiltXDeg: number; // -18..18
  tiltYDeg: number; // -18..18
  shadowBlur: number; // 0..80
  showGlare: boolean;
  motion: MockupMotionId;
  timeSec: number;
  durationSec: number;
}

export function getMockupDimensions(aspect: MockupAspectId): { width: number; height: number } {
  if (aspect === '16:9') return { width: 1920, height: 1080 };
  if (aspect === '4:5') return { width: 1080, height: 1350 };
  if (aspect === '9:16') return { width: 1080, height: 1920 };
  return { width: 1080, height: 1080 };
}

function drawScreenMedia(
  ctx: CanvasRenderingContext2D,
  media: MockupMedia | null,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  if (media?.kind === 'image' && media.imageEl) {
    drawMediaCover(
      ctx,
      media.imageEl,
      media.imageEl.naturalWidth,
      media.imageEl.naturalHeight,
      x,
      y,
      w,
      h,
    );
  } else if (media?.kind === 'video' && media.videoEl && media.videoEl.readyState >= 2) {
    drawMediaCover(
      ctx,
      media.videoEl,
      media.videoEl.videoWidth || 1280,
      media.videoEl.videoHeight || 720,
      x,
      y,
      w,
      h,
    );
  } else {
    // Editorial placeholder inside screen
    const grad = ctx.createLinearGradient(x, y, x + w, y + h);
    grad.addColorStop(0, '#16161A');
    grad.addColorStop(1, '#23232A');
    ctx.fillStyle = grad;
    ctx.fillRect(x, y, w, h);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.font = '500 22px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('DROP SCREENSHOT OR VIDEO', x + w / 2, y + h / 2);
  }

  ctx.restore();
}

function drawGlassGlare(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  phaseOffset: number,
): void {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  const shift = phaseOffset * w * 0.25;
  const grad = ctx.createLinearGradient(x - w * 0.2 + shift, y, x + w * 0.7 + shift, y + h * 0.7);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.18)');
  grad.addColorStop(0.32, 'rgba(255, 255, 255, 0.04)');
  grad.addColorStop(0.34, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');

  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

export function renderMockupFrame(
  ctx: CanvasRenderingContext2D,
  cfg: MockupRenderConfig,
): void {
  const {
    width,
    height,
    scale = 1,
    device,
    wallpaper,
    media,
    browserUrl,
    deviceScalePct,
    tiltXDeg,
    tiltYDeg,
    shadowBlur,
    showGlare,
    motion,
    timeSec,
    durationSec,
  } = cfg;

  ctx.save();
  ctx.setTransform(scale, 0, 0, scale, 0, 0);

  // 1. Studio Wallpaper Backdrop
  drawWallpaper(ctx, width, height, wallpaper);

  // Subtle vignette for studio lighting depth
  const vig = ctx.createRadialGradient(
    width / 2,
    height / 2,
    Math.min(width, height) * 0.25,
    width / 2,
    height / 2,
    Math.hypot(width, height) * 0.62,
  );
  vig.addColorStop(0, 'rgba(255,255,255,0.04)');
  vig.addColorStop(1, 'rgba(0,0,0,0.34)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, width, height);

  // 2. Compute Motion Animation Offsets
  const progress = durationSec > 0 ? (timeSec % durationSec) / durationSec : 0;
  const wave = Math.sin(progress * Math.PI * 2);
  const cosWave = Math.cos(progress * Math.PI * 2);

  let animY = 0;
  let animScale = 1;
  let animTiltX = tiltXDeg;
  let animTiltY = tiltYDeg;

  if (motion === 'float') {
    animY = wave * 20;
    animTiltY = tiltYDeg + cosWave * 2.2;
  } else if (motion === 'tilt-sway') {
    animTiltX = tiltXDeg + wave * 6.5;
    animTiltY = tiltYDeg + cosWave * 4.5;
    animY = Math.sin(progress * Math.PI * 4) * 8;
  } else if (motion === 'zoom-glide') {
    animScale = 0.96 + progress * 0.08;
    animY = (0.5 - progress) * 28;
  }

  // 3. Apply 3D-style Affine Perspective Skew + Scale around Stage Center
  const cx = width / 2;
  const cy = height / 2 + animY;
  const userScale = (deviceScalePct / 100) * animScale;

  const skewX = Math.tan((animTiltX * Math.PI) / 180) * 0.32;
  const skewY = Math.tan((animTiltY * Math.PI) / 180) * 0.22;
  const foreshortenX = Math.max(0.82, Math.cos((animTiltX * Math.PI) / 180));
  const foreshortenY = Math.max(0.84, Math.cos((animTiltY * Math.PI) / 180));

  ctx.save();
  ctx.translate(cx, cy);
  ctx.transform(
    userScale * foreshortenX,
    skewY * userScale,
    skewX * userScale,
    userScale * foreshortenY,
    0,
    0,
  );

  const fitBase = Math.min(width, height);

  // ── DEVICE A: IPHONE 16 PRO ──────────────────────────────────────────
  if (device === 'iphone') {
    const bodyH = Math.round(fitBase * 0.78);
    const bodyW = Math.round(bodyH * 0.485);
    const x = -bodyW / 2;
    const y = -bodyH / 2;
    const outerR = Math.round(bodyW * 0.165);
    const bezel = Math.round(bodyW * 0.042);

    // Side hardware buttons
    ctx.fillStyle = '#3F3F46';
    drawRoundedRectPath(ctx, x - 5, y + bodyH * 0.22, 5, bodyH * 0.08, 2);
    ctx.fill();
    drawRoundedRectPath(ctx, x - 5, y + bodyH * 0.33, 5, bodyH * 0.08, 2);
    ctx.fill();
    drawRoundedRectPath(ctx, x + bodyW, y + bodyH * 0.26, 5, bodyH * 0.12, 2);
    ctx.fill();

    // Titanium body + drop shadow
    ctx.save();
    if (shadowBlur > 0) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.58)';
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetX = -animTiltX * 1.4;
      ctx.shadowOffsetY = Math.round(shadowBlur * 0.45);
    }
    const frameGrad = ctx.createLinearGradient(x, y, x + bodyW, y + bodyH);
    frameGrad.addColorStop(0, '#3A3A40');
    frameGrad.addColorStop(0.5, '#1D1D21');
    frameGrad.addColorStop(1, '#2D2D33');
    ctx.fillStyle = frameGrad;
    drawRoundedRectPath(ctx, x, y, bodyW, bodyH, outerR);
    ctx.fill();
    ctx.restore();

    // Metallic rim highlight
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 2.5;
    drawRoundedRectPath(ctx, x + 1, y + 1, bodyW - 2, bodyH - 2, outerR);
    ctx.stroke();

    // Inner black glass bezel
    ctx.fillStyle = '#09090B';
    drawRoundedRectPath(ctx, x + 6, y + 6, bodyW - 12, bodyH - 12, outerR - 4);
    ctx.fill();

    // Active screen
    const sx = x + bezel;
    const sy = y + bezel;
    const sw = bodyW - bezel * 2;
    const sh = bodyH - bezel * 2;
    const sr = Math.max(8, outerR - bezel);
    drawScreenMedia(ctx, media, sx, sy, sw, sh, sr);

    // Dynamic Island pill
    const islandW = Math.round(sw * 0.29);
    const islandH = Math.round(sw * 0.082);
    ctx.fillStyle = '#050506';
    drawRoundedRectPath(ctx, -islandW / 2, sy + 14, islandW, islandH, islandH / 2);
    ctx.fill();

    // Bottom home indicator
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    drawRoundedRectPath(ctx, -sw * 0.18, sy + sh - 16, sw * 0.36, 5, 3);
    ctx.fill();

    if (showGlare) {
      drawGlassGlare(ctx, sx, sy, sw, sh, sr, wave);
    }
  }

  // ── DEVICE B: MACBOOK PRO ────────────────────────────────────────────
  else if (device === 'macbook') {
    const lidW = Math.round(Math.min(width * 0.72, height * 1.12));
    const lidH = Math.round(lidW * 0.64);
    const lidX = -lidW / 2;
    const lidY = -lidH / 2 - 18;
    const bezel = Math.round(lidW * 0.022);
    const lidR = Math.round(lidW * 0.028);

    // Lid + Shadow
    ctx.save();
    if (shadowBlur > 0) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.56)';
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetX = -animTiltX * 1.5;
      ctx.shadowOffsetY = Math.round(shadowBlur * 0.45);
    }
    ctx.fillStyle = '#111114';
    drawRoundedRectPath(ctx, lidX, lidY, lidW, lidH, lidR);
    ctx.fill();
    ctx.restore();

    // Aluminum outer lid edge
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 3;
    drawRoundedRectPath(ctx, lidX, lidY, lidW, lidH, lidR);
    ctx.stroke();

    // Screen content
    const sx = lidX + bezel;
    const sy = lidY + bezel;
    const sw = lidW - bezel * 2;
    const sh = lidH - bezel * 2;
    drawScreenMedia(ctx, media, sx, sy, sw, sh, Math.max(6, lidR - 8));

    // Camera notch
    const notchW = Math.round(lidW * 0.14);
    const notchH = Math.round(lidH * 0.042);
    ctx.fillStyle = '#09090B';
    drawRoundedRectPath(ctx, -notchW / 2, sy - 2, notchW, notchH, 6);
    ctx.fill();

    if (showGlare) {
      drawGlassGlare(ctx, sx, sy, sw, sh, Math.max(6, lidR - 8), wave);
    }

    // Aluminum unibody base deck
    const baseW = Math.round(lidW * 1.15);
    const baseH = Math.round(lidW * 0.036);
    const baseX = -baseW / 2;
    const baseY = lidY + lidH - 2;

    const baseGrad = ctx.createLinearGradient(baseX, baseY, baseX + baseW, baseY);
    baseGrad.addColorStop(0, '#52525B');
    baseGrad.addColorStop(0.12, '#A1A1AA');
    baseGrad.addColorStop(0.5, '#D4D4D8');
    baseGrad.addColorStop(0.88, '#A1A1AA');
    baseGrad.addColorStop(1, '#52525B');

    ctx.fillStyle = baseGrad;
    drawRoundedRectPath(ctx, baseX, baseY, baseW, baseH, baseH / 2);
    ctx.fill();

    // Thumb-scoop recess
    const scoopW = Math.round(baseW * 0.13);
    ctx.fillStyle = '#52525B';
    drawRoundedRectPath(ctx, -scoopW / 2, baseY, scoopW, Math.round(baseH * 0.45), 6);
    ctx.fill();
  }

  // ── DEVICE C: MACOS STUDIO BROWSER ───────────────────────────────────
  else if (device === 'browser') {
    const winW = Math.round(Math.min(width * 0.78, height * 1.18));
    const winH = Math.round(winW * 0.64);
    const x = -winW / 2;
    const y = -winH / 2;
    const rad = 22;
    const barH = 52;

    // Window Drop Shadow
    ctx.save();
    if (shadowBlur > 0) {
      ctx.shadowColor = 'rgba(0, 0, 0, 0.54)';
      ctx.shadowBlur = shadowBlur;
      ctx.shadowOffsetX = -animTiltX * 1.4;
      ctx.shadowOffsetY = Math.round(shadowBlur * 0.45);
    }
    ctx.fillStyle = '#18181C';
    drawRoundedRectPath(ctx, x, y, winW, winH, rad);
    ctx.fill();
    ctx.restore();

    // Clip entire window
    ctx.save();
    drawRoundedRectPath(ctx, x, y, winW, winH, rad);
    ctx.clip();

    // Top macOS toolbar
    ctx.fillStyle = '#1E1E24';
    ctx.fillRect(x, y, winW, barH);
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    ctx.fillRect(x, y + barH - 1, winW, 1);

    // Traffic lights
    const dots = ['#FF5F56', '#FFBD2E', '#27C93F'];
    dots.forEach((col, i) => {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.arc(x + 26 + i * 24, y + barH / 2, 7, 0, Math.PI * 2);
      ctx.fill();
    });

    // Centered URL pill
    const pillW = Math.min(winW * 0.46, 380);
    const pillH = 28;
    ctx.fillStyle = '#121216';
    drawRoundedRectPath(ctx, -pillW / 2, y + (barH - pillH) / 2, pillW, pillH, 8);
    ctx.fill();

    ctx.fillStyle = '#A1A1AA';
    ctx.font = '500 14px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(browserUrl || 'atelier.studio', 0, y + barH / 2 + 1);

    // Viewport screenshot/video
    drawScreenMedia(ctx, media, x, y + barH, winW, winH - barH, 0);

    if (showGlare) {
      drawGlassGlare(ctx, x, y, winW, winH, rad, wave);
    }

    ctx.restore();

    // Crisp outer glass hairline
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 2;
    drawRoundedRectPath(ctx, x, y, winW, winH, rad);
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}