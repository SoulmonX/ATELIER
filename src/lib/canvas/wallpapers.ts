export interface WallpaperPreset {
  id: string;
  name: string;
  stops: [string, string, string];
  angleDeg: number;
  previewCss: string;
}

export const STUDIO_WALLPAPERS: WallpaperPreset[] = [
  {
    id: 'obsidian-ember',
    name: 'Obsidian Ember',
    stops: ['#0F0F12', '#1F1815', '#3D1E12'],
    angleDeg: 135,
    previewCss: 'linear-gradient(135deg, #0F0F12 0%, #1F1815 55%, #3D1E12 100%)',
  },
  {
    id: 'warm-clay',
    name: 'Warm Clay',
    stops: ['#E8E0D5', '#D6C4B0', '#B89B82'],
    angleDeg: 145,
    previewCss: 'linear-gradient(145deg, #E8E0D5 0%, #D6C4B0 55%, #B89B82 100%)',
  },
  {
    id: 'alpine-mist',
    name: 'Alpine Mist',
    stops: ['#ECEFF2', '#D4DCE3', '#A8B7C5'],
    angleDeg: 140,
    previewCss: 'linear-gradient(140deg, #ECEFF2 0%, #D4DCE3 55%, #A8B7C5 100%)',
  },
  {
    id: 'carbon-slate',
    name: 'Carbon Slate',
    stops: ['#111317', '#1E232B', '#2D3542'],
    angleDeg: 130,
    previewCss: 'linear-gradient(130deg, #111317 0%, #1E232B 55%, #2D3542 100%)',
  },
  {
    id: 'sage-studio',
    name: 'Sage Plaster',
    stops: ['#1B2420', '#2B3B34', '#4A6357'],
    angleDeg: 135,
    previewCss: 'linear-gradient(135deg, #1B2420 0%, #2B3B34 55%, #4A6357 100%)',
  },
  {
    id: 'signal-dawn',
    name: 'Signal Dawn',
    stops: ['#1C1210', '#692714', '#D94E1F'],
    angleDeg: 135,
    previewCss: 'linear-gradient(135deg, #1C1210 0%, #692714 55%, #D94E1F 100%)',
  },
  {
    id: 'editorial-paper',
    name: 'Editorial Paper',
    stops: ['#F7F5F0', '#EFECE4', '#E5E0D5'],
    angleDeg: 180,
    previewCss: 'linear-gradient(180deg, #F7F5F0 0%, #EFECE4 55%, #E5E0D5 100%)',
  },
  {
    id: 'matte-noir',
    name: 'Matte Noir',
    stops: ['#0A0A0B', '#111113', '#19191D'],
    angleDeg: 180,
    previewCss: 'linear-gradient(180deg, #0A0A0B 0%, #111113 55%, #19191D 100%)',
  },
];

export function drawWallpaper(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  preset: WallpaperPreset,
): void {
  const rad = (preset.angleDeg * Math.PI) / 180;
  const cx = width / 2;
  const cy = height / 2;
  const len = Math.hypot(width, height) / 2;
  const x0 = cx - Math.cos(rad) * len;
  const y0 = cy - Math.sin(rad) * len;
  const x1 = cx + Math.cos(rad) * len;
  const y1 = cy + Math.sin(rad) * len;

  const grad = ctx.createLinearGradient(x0, y0, x1, y1);
  grad.addColorStop(0, preset.stops[0]);
  grad.addColorStop(0.55, preset.stops[1]);
  grad.addColorStop(1, preset.stops[2]);

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);
}