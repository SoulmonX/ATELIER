import { objectUrlRegistry } from '../../lib/media/objectUrlRegistry';

export type LibraryCategory = 'frames' | 'stickers' | 'shapes';

export interface CarouselLibraryItem {
  id: string;
  category: LibraryCategory;
  name: string;
  defaultWidth: number;
  defaultHeight: number;
  svg: string;
}

export const CAROUSEL_LIBRARY: CarouselLibraryItem[] = [
  // ── FRAMES ──────────────────────────────────────────────
  {
    id: 'frame-polaroid',
    category: 'frames',
    name: 'Polaroid Frame',
    defaultWidth: 740,
    defaultHeight: 880,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="740" height="880" viewBox="0 0 740 880">
      <defs>
        <mask id="cut-pol">
          <rect width="740" height="880" fill="white"/>
          <rect x="46" y="46" width="648" height="648" rx="4" fill="black"/>
        </mask>
      </defs>
      <rect x="0" y="0" width="740" height="880" rx="8" fill="#F7F5F0" mask="url(#cut-pol)"/>
      <rect x="46" y="46" width="648" height="648" rx="4" fill="none" stroke="#E2DFD7" stroke-width="3"/>
      <text x="370" y="805" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="36" fill="#2A2926">atelier · 2027</text>
    </svg>`,
  },
  {
    id: 'frame-film-35mm',
    category: 'frames',
    name: '35mm Film Strip',
    defaultWidth: 820,
    defaultHeight: 980,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="980" viewBox="0 0 820 980">
      <defs>
        <mask id="cut-35">
          <rect width="820" height="980" fill="white"/>
          <rect x="92" y="54" width="636" height="872" rx="10" fill="black"/>
        </mask>
      </defs>
      <rect x="0" y="0" width="820" height="980" rx="12" fill="#121214" mask="url(#cut-35)"/>
      <g fill="#2A2A30">
        <rect x="26" y="70" width="40" height="54" rx="8"/>
        <rect x="26" y="164" width="40" height="54" rx="8"/>
        <rect x="26" y="258" width="40" height="54" rx="8"/>
        <rect x="26" y="352" width="40" height="54" rx="8"/>
        <rect x="26" y="446" width="40" height="54" rx="8"/>
        <rect x="26" y="540" width="40" height="54" rx="8"/>
        <rect x="26" y="634" width="40" height="54" rx="8"/>
        <rect x="26" y="728" width="40" height="54" rx="8"/>
        <rect x="26" y="822" width="40" height="54" rx="8"/>
        <rect x="754" y="70" width="40" height="54" rx="8"/>
        <rect x="754" y="164" width="40" height="54" rx="8"/>
        <rect x="754" y="258" width="40" height="54" rx="8"/>
        <rect x="754" y="352" width="40" height="54" rx="8"/>
        <rect x="754" y="446" width="40" height="54" rx="8"/>
        <rect x="754" y="540" width="40" height="54" rx="8"/>
        <rect x="754" y="634" width="40" height="54" rx="8"/>
        <rect x="754" y="728" width="40" height="54" rx="8"/>
        <rect x="754" y="822" width="40" height="54" rx="8"/>
      </g>
      <text x="108" y="36" font-family="monospace" font-size="22" font-weight="700" fill="#FF6B2B" letter-spacing="4">PORTRA 400 · 36A</text>
      <text x="640" y="962" font-family="monospace" font-size="20" fill="#8B8B94" letter-spacing="3">24 FPS</text>
    </svg>`,
  },
  {
    id: 'frame-gallery',
    category: 'frames',
    name: 'Gallery Border',
    defaultWidth: 760,
    defaultHeight: 940,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="940" viewBox="0 0 760 940">
      <rect x="14" y="14" width="732" height="912" fill="none" stroke="#F5F4F0" stroke-width="24"/>
      <rect x="40" y="40" width="680" height="860" fill="none" stroke="#F5F4F0" stroke-width="3" opacity="0.65"/>
    </svg>`,
  },
  {
    id: 'frame-browser',
    category: 'frames',
    name: 'macOS Window',
    defaultWidth: 860,
    defaultHeight: 600,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="860" height="600" viewBox="0 0 860 600">
      <rect x="3" y="3" width="854" height="594" rx="22" fill="none" stroke="#E4E4E7" stroke-width="6"/>
      <path d="M6 25 Q6 6 25 6 L835 6 Q854 6 854 25 L854 64 L6 64 Z" fill="#1B1B1F"/>
      <circle cx="38" cy="35" r="9" fill="#FF5F56"/>
      <circle cx="68" cy="35" r="9" fill="#FFBD2E"/>
      <circle cx="98" cy="35" r="9" fill="#27C93F"/>
      <rect x="260" y="20" width="340" height="30" rx="8" fill="#2A2A30"/>
      <text x="430" y="41" text-anchor="middle" font-family="monospace" font-size="16" fill="#A1A1AA">atelier.studio</text>
    </svg>`,
  },
  {
    id: 'frame-viewfinder',
    category: 'frames',
    name: 'Camera Viewfinder',
    defaultWidth: 820,
    defaultHeight: 820,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="820" height="820" viewBox="0 0 820 820">
      <g stroke="#FFFFFF" stroke-width="6" fill="none" stroke-linecap="square">
        <path d="M24 120 L24 24 L120 24"/>
        <path d="M700 24 L796 24 L796 120"/>
        <path d="M24 700 L24 796 L120 796"/>
        <path d="M700 796 L796 796 L796 700"/>
        <line x1="386" y1="410" x2="434" y2="410" stroke-width="3" opacity="0.7"/>
        <line x1="410" y1="386" x2="410" y2="434" stroke-width="3" opacity="0.7"/>
      </g>
      <circle cx="72" cy="72" r="10" fill="#FF4D00"/>
      <text x="96" y="80" font-family="monospace" font-size="24" font-weight="700" fill="#FFFFFF" letter-spacing="3">REC</text>
      <text x="580" y="766" font-family="monospace" font-size="22" fill="#FFFFFF" opacity="0.85">ISO 400 · 1/125</text>
    </svg>`,
  },
  {
    id: 'frame-arch',
    category: 'frames',
    name: 'Editorial Arch',
    defaultWidth: 720,
    defaultHeight: 920,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="920" viewBox="0 0 720 920">
      <path d="M24 900 L24 360 A336 336 0 0 1 696 360 L696 900 Z" fill="none" stroke="#F5F4F0" stroke-width="14"/>
      <path d="M46 878 L46 360 A314 314 0 0 1 674 360 L674 878 Z" fill="none" stroke="#FF4D00" stroke-width="3" stroke-dasharray="10 8"/>
    </svg>`,
  },

  // ── STICKERS ────────────────────────────────────────────
  {
    id: 'sticker-swipe',
    category: 'stickers',
    name: 'SWIPE → Pill',
    defaultWidth: 420,
    defaultHeight: 112,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="112" viewBox="0 0 420 112">
      <rect x="4" y="4" width="412" height="104" rx="52" fill="#131316" stroke="#FFFFFF" stroke-width="4"/>
      <text x="172" y="69" text-anchor="middle" font-family="Inter, sans-serif" font-weight="700" font-size="36" fill="#FFFFFF" letter-spacing="6">SWIPE</text>
      <path d="M294 56 L354 56 M334 36 L354 56 L334 76" fill="none" stroke="#FF4D00" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    id: 'sticker-starburst',
    category: 'stickers',
    name: 'NEW DROP Seal',
    defaultWidth: 320,
    defaultHeight: 320,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="320" height="320" viewBox="0 0 320 320">
      <polygon fill="#FF4D00" points="160,12 186,58 238,34 236,88 292,94 264,140 308,172 260,196 280,248 226,246 218,300 172,272 140,312 118,264 66,282 70,228 16,220 44,174 4,142 52,118 34,66 88,70 96,16 142,44"/>
      <text x="160" y="152" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="34" fill="#FFFFFF" letter-spacing="2">NEW</text>
      <text x="160" y="192" text-anchor="middle" font-family="Inter, sans-serif" font-weight="800" font-size="34" fill="#FFFFFF" letter-spacing="2">DROP</text>
    </svg>`,
  },
  {
    id: 'sticker-tape',
    category: 'stickers',
    name: 'Washi Tape',
    defaultWidth: 380,
    defaultHeight: 110,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="380" height="110" viewBox="0 0 380 110">
      <polygon points="12,10 368,14 358,36 372,56 360,78 370,100 10,96 20,74 8,54 22,32" fill="#EFECE4" fill-opacity="0.72" stroke="#D8D2C5" stroke-width="2"/>
    </svg>`,
  },
  {
    id: 'sticker-arrow-curve',
    category: 'stickers',
    name: 'Curved Arrow',
    defaultWidth: 360,
    defaultHeight: 200,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="200" viewBox="0 0 360 200">
      <path d="M24 148 Q160 16 324 94" fill="none" stroke="#FF4D00" stroke-width="12" stroke-linecap="round"/>
      <path d="M282 54 L332 96 L272 122" fill="none" stroke="#FF4D00" stroke-width="12" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    id: 'sticker-sparkle',
    category: 'stickers',
    name: 'Editorial Sparkle',
    defaultWidth: 260,
    defaultHeight: 260,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="260" viewBox="0 0 260 260">
      <path d="M130 16 Q138 122 244 130 Q138 138 130 244 Q122 138 16 130 Q122 122 130 16 Z" fill="#FFFFFF"/>
      <path d="M214 34 Q217 62 244 64 Q217 66 214 94 Q211 66 184 64 Q211 62 214 34 Z" fill="#FF4D00"/>
    </svg>`,
  },
  {
    id: 'sticker-rec-pill',
    category: 'stickers',
    name: 'LIVE / REC Badge',
    defaultWidth: 300,
    defaultHeight: 100,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="100" viewBox="0 0 300 100">
      <rect x="4" y="4" width="292" height="92" rx="18" fill="#111113" fill-opacity="0.9" stroke="#36363D" stroke-width="4"/>
      <circle cx="58" cy="50" r="16" fill="#FF3B30"/>
      <text x="98" y="63" font-family="monospace" font-weight="700" font-size="38" fill="#FFFFFF" letter-spacing="4">REC 4K</text>
    </svg>`,
  },
  {
    id: 'sticker-quote',
    category: 'stickers',
    name: 'Editorial Quote',
    defaultWidth: 240,
    defaultHeight: 200,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="240" height="200" viewBox="0 0 240 200">
      <text x="12" y="184" font-family="Georgia, serif" font-size="240" fill="#FF4D00">“</text>
    </svg>`,
  },
  {
    id: 'sticker-index',
    category: 'stickers',
    name: 'Index Stamp 01',
    defaultWidth: 260,
    defaultHeight: 100,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="260" height="100" viewBox="0 0 260 100">
      <rect x="4" y="4" width="252" height="92" rx="12" fill="none" stroke="#F5F4F0" stroke-width="4"/>
      <line x1="112" y1="4" x2="112" y2="96" stroke="#F5F4F0" stroke-width="4"/>
      <text x="58" y="64" text-anchor="middle" font-family="monospace" font-weight="700" font-size="40" fill="#FF4D00">01</text>
      <text x="184" y="62" text-anchor="middle" font-family="monospace" font-size="28" fill="#F5F4F0">ISSUE</text>
    </svg>`,
  },

  // ── SHAPES ──────────────────────────────────────────────
  {
    id: 'shape-glass-card',
    category: 'shapes',
    name: 'Glass Plate',
    defaultWidth: 680,
    defaultHeight: 360,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="680" height="360" viewBox="0 0 680 360">
      <rect x="4" y="4" width="672" height="352" rx="36" fill="#FFFFFF" fill-opacity="0.12" stroke="#FFFFFF" stroke-opacity="0.35" stroke-width="3"/>
    </svg>`,
  },
  {
    id: 'shape-swiss-grid',
    category: 'shapes',
    name: 'Swiss Grid',
    defaultWidth: 720,
    defaultHeight: 720,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="720" viewBox="0 0 720 720">
      <g stroke="#FFFFFF" stroke-opacity="0.28" stroke-width="2" fill="none">
        <rect x="2" y="2" width="716" height="716"/>
        <line x1="180" y1="0" x2="180" y2="720"/>
        <line x1="360" y1="0" x2="360" y2="720"/>
        <line x1="540" y1="0" x2="540" y2="720"/>
        <line x1="0" y1="180" x2="720" y2="180"/>
        <line x1="0" y1="360" x2="720" y2="360"/>
        <line x1="0" y1="540" x2="720" y2="540"/>
      </g>
    </svg>`,
  },
  {
    id: 'shape-signal-dot',
    category: 'shapes',
    name: 'Signal Circle',
    defaultWidth: 280,
    defaultHeight: 280,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="280" height="280" viewBox="0 0 280 280">
      <circle cx="140" cy="140" r="132" fill="#FF4D00"/>
    </svg>`,
  },
  {
    id: 'shape-hairline-rule',
    category: 'shapes',
    name: 'Editorial Rule',
    defaultWidth: 800,
    defaultHeight: 60,
    svg: `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="60" viewBox="0 0 800 60">
      <line x1="20" y1="30" x2="780" y2="30" stroke="#FFFFFF" stroke-width="4"/>
      <circle cx="20" cy="30" r="10" fill="#FF4D00"/>
      <circle cx="780" cy="30" r="10" fill="#FFFFFF"/>
    </svg>`,
  },
];

export function loadLibraryItemAsImage(
  item: CarouselLibraryItem,
  scope: string,
): Promise<{ objectUrl: string; imageEl: HTMLImageElement }> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([item.svg], { type: 'image/svg+xml;charset=utf-8' });
    const objectUrl = objectUrlRegistry.create(blob, scope);
    const img = new Image();
    img.onload = () => resolve({ objectUrl, imageEl: img });
    img.onerror = () => {
      objectUrlRegistry.revoke(objectUrl);
      reject(new Error(`Failed to render library element: ${item.name}`));
    };
    img.src = objectUrl;
  });
}