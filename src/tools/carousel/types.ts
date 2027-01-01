export type CarouselAspect = '4:5' | '1:1';

export type CarouselQualityId = '1080p-social' | '1080p-master' | '4k-uhd';

export interface CarouselQualityPreset {
  id: CarouselQualityId;
  label: string;
  spec: string;
  scale: 1 | 2;
  bitrate: number;
  jpegQuality: number;
}

export const CAROUSEL_QUALITY_PRESETS: CarouselQualityPreset[] = [
  {
    id: '1080p-social',
    label: '1080p Social',
    spec: '1× · 8 Mbps · Fast IG/TikTok',
    scale: 1,
    bitrate: 8_000_000,
    jpegQuality: 0.93,
  },
  {
    id: '1080p-master',
    label: '1080p Master',
    spec: '1× · 14 Mbps · Crisp 98% JPG',
    scale: 1,
    bitrate: 14_000_000,
    jpegQuality: 0.98,
  },
  {
    id: '4k-uhd',
    label: '4K UHD (2×)',
    spec: '2160px · 22 Mbps · Display-P3',
    scale: 2,
    bitrate: 22_000_000,
    jpegQuality: 0.98,
  },
];

export type CarouselLayerKind = 'image' | 'video' | 'text';

export type CarouselFontFamily = 'Inter' | 'Instrument Serif' | 'JetBrains Mono';

export interface CarouselLayer {
  id: string;
  kind: CarouselLayerKind;
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  cornerRadius: number;
  // Media fields
  objectUrl?: string;
  imageEl?: HTMLImageElement;
  videoEl?: HTMLVideoElement;
  durationSec?: number;
  // Text fields
  text?: string;
  fontSize?: number;
  fontFamily?: CarouselFontFamily;
  fontStyle?: 'normal' | 'bold' | 'italic';
  fill?: string;
  align?: 'left' | 'center' | 'right';
}

export const SLIDE_WIDTH = 1080;

export function getSlideHeight(aspect: CarouselAspect): number {
  return aspect === '4:5' ? 1350 : 1080;
}

export function getLayerSlideIndices(
  layer: CarouselLayer,
  slideCount: number,
): number[] {
  const rad = (layer.rotation * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  const corners = [
    { dx: 0, dy: 0 },
    { dx: layer.width, dy: 0 },
    { dx: layer.width, dy: layer.height },
    { dx: 0, dy: layer.height },
  ];

  let minX = Infinity;
  let maxX = -Infinity;

  for (const c of corners) {
    const wx = layer.x + c.dx * cos - c.dy * sin;
    if (wx < minX) minX = wx;
    if (wx > maxX) maxX = wx;
  }

  const indices: number[] = [];
  for (let i = 0; i < slideCount; i++) {
    const slideLeft = i * SLIDE_WIDTH;
    const slideRight = slideLeft + SLIDE_WIDTH;
    if (maxX > slideLeft + 1 && minX < slideRight - 1) {
      indices.push(i);
    }
  }
  return indices;
}

export function getVideoSlideFlags(
  layers: CarouselLayer[],
  slideCount: number,
): boolean[] {
  const flags = new Array<boolean>(slideCount).fill(false);
  for (const layer of layers) {
    if (layer.kind !== 'video') continue;
    const touched = getLayerSlideIndices(layer, slideCount);
    for (const idx of touched) {
      flags[idx] = true;
    }
  }
  return flags;
}