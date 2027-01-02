export type ToolId =
  | 'carousel'
  | 'recorder'
  | 'audiogram'
  | 'magic-resize'
  | 'story-frames'
  | 'silence-cutter'
  | 'mockup'
  | 'lyric-captions';

export type ThemeMode = 'dark' | 'light';

export interface ToolDefinition {
  id: ToolId;
  shortName: string;
  name: string;
  tagline: string;
  outputLabel: string;
  shortcut: string;
}

export interface ExportedMediaAsset {
  filename: string;
  blob: Blob;
  mimeType: string;
  size: number;
}

export interface ExportJobState {
  isOpen: boolean;
  title: string;
  stage: string;
  progress: number; // 0 to 100
  isComplete: boolean;
  error: string | null;
  onCancel?: () => void;
  assets: ExportedMediaAsset[];
  primaryDownload: { filename: string; blob: Blob } | null;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

export interface BrowserCapabilities {
  webCodecsVideo: boolean;
  webCodecsAudio: boolean;
  screenCapture: boolean;
  webAudio: boolean;
  crossOriginIsolated: boolean;
}

export const STUDIO_TOOLS: ToolDefinition[] = [
  {
    id: 'carousel',
    shortName: 'Carousel',
    name: 'Seamless Carousel Maker',
    tagline: 'Continuous multi-slide photo & video canvas with smart JPG/MP4 ZIP slicing',
    outputLabel: 'ZIP (JPG + MP4)',
    shortcut: '1',
  },
  {
    id: 'recorder',
    shortName: 'Recorder',
    name: 'Smooth-Zoom Screen Recorder',
    tagline: 'Canvas-composited screen capture with wallpapers, shadows & click-to-zoom',
    outputLabel: 'MP4',
    shortcut: '2',
  },
  {
    id: 'audiogram',
    shortName: 'Audiogram',
    name: 'Podcast Audiogram Maker',
    tagline: 'Reactive Web Audio waveform animations over cover art in 9:16 vertical',
    outputLabel: '1080×1920 MP4',
    shortcut: '3',
  },
  {
    id: 'magic-resize',
    shortName: 'Magic BG',
    name: 'Magic Resize & BG Remover',
    tagline: 'Local AI background removal + one-click multi-aspect social pack export',
    outputLabel: 'ZIP (PNG / JPG)',
    shortcut: '4',
  },
  {
    id: 'story-frames',
    shortName: 'Stories',
    name: 'Aesthetic Story Frames',
    tagline: 'Polaroid, 35mm film strip, editorial & split-screen 1080p video templates',
    outputLabel: '1080×1920 MP4',
    shortcut: '5',
  },
  {
    id: 'silence-cutter',
    shortName: 'Dead Air',
    name: 'Auto-Silence Cutter',
    tagline: 'Waveform dead-air detection with trimmed MP4 & Premiere/DaVinci XML export',
    outputLabel: 'MP4 / XML',
    shortcut: '6',
  },
  {
    id: 'mockup',
    shortName: 'Mockups',
    name: 'Animated Device Mockups',
    tagline: 'iPhone, MacBook & macOS browser frames with 3D perspective tilt & motion',
    outputLabel: 'PNG / MP4',
    shortcut: '7',
  },
  {
    id: 'lyric-captions',
    shortName: 'Lyrics',
    name: 'Trendy Lyric Subtitles',
    tagline: 'Instagram calligraphy song lyrics & animated captions with Tap-to-Sync & AI',
    outputLabel: 'MP4',
    shortcut: '8',
  },
];