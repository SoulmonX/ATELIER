export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number,
): void {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

export function drawMediaCover(
  ctx: CanvasRenderingContext2D,
  media: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  dx: number,
  dy: number,
  dw: number,
  dh: number,
): void {
  const srcRatio = srcWidth / Math.max(1, srcHeight);
  const dstRatio = dw / Math.max(1, dh);

  let sx = 0;
  let sy = 0;
  let sw = srcWidth;
  let sh = srcHeight;

  if (srcRatio > dstRatio) {
    sw = srcHeight * dstRatio;
    sx = (srcWidth - sw) / 2;
  } else {
    sh = srcWidth / dstRatio;
    sy = (srcHeight - sh) / 2;
  }

  ctx.drawImage(media, sx, sy, sw, sh, dx, dy, dw, dh);
}

export function drawFramedMedia(
  ctx: CanvasRenderingContext2D,
  media: CanvasImageSource,
  srcWidth: number,
  srcHeight: number,
  options: {
    x: number;
    y: number;
    width: number;
    height: number;
    radius: number;
    shadowBlur?: number;
    shadowAlpha?: number;
    fit?: 'cover' | 'contain';
  },
): void {
  const {
    x,
    y,
    width,
    height,
    radius,
    shadowBlur = 42,
    shadowAlpha = 0.45,
    fit = 'cover',
  } = options;

  // Drop shadow pass
  if (shadowBlur > 0 && shadowAlpha > 0) {
    ctx.save();
    ctx.shadowColor = `rgba(0, 0, 0, ${shadowAlpha})`;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetY = Math.round(shadowBlur * 0.35);
    ctx.fillStyle = '#000000';
    drawRoundedRectPath(ctx, x, y, width, height, radius);
    ctx.fill();
    ctx.restore();
  }

  // Clipped media pass
  ctx.save();
  drawRoundedRectPath(ctx, x, y, width, height, radius);
  ctx.clip();

  if (fit === 'cover') {
    drawMediaCover(ctx, media, srcWidth, srcHeight, x, y, width, height);
  } else {
    const scale = Math.min(width / Math.max(1, srcWidth), height / Math.max(1, srcHeight));
    const rw = srcWidth * scale;
    const rh = srcHeight * scale;
    ctx.drawImage(media, x + (width - rw) / 2, y + (height - rh) / 2, rw, rh);
  }

  ctx.restore();
}