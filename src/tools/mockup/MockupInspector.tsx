import { Film, Globe, Image as ImageIcon, Laptop, Smartphone, Trash2 } from 'lucide-react';
import { STUDIO_WALLPAPERS, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { Dropzone } from '../../components/ui/Dropzone';
import { Slider } from '../../components/ui/Slider';
import type {
  DeviceFrameId,
  MockupAspectId,
  MockupMedia,
  MockupMotionId,
} from './deviceFrames';

export type MockupQualityId = 'standard-1080p' | 'master-1080p60' | 'max-4k';

export const MOCKUP_QUALITIES: Array<{
  id: MockupQualityId;
  label: string;
  spec: string;
  scale: 1 | 2;
  fps: number;
  bitrate: number;
}> = [
  {
    id: 'standard-1080p',
    label: '1080p Standard',
    spec: '1× PNG · 30fps · 10 Mbps MP4',
    scale: 1,
    fps: 30,
    bitrate: 10_000_000,
  },
  {
    id: 'master-1080p60',
    label: '1080p · 60fps Smooth',
    spec: '1× PNG · 60fps · 18 Mbps MP4',
    scale: 1,
    fps: 60,
    bitrate: 18_000_000,
  },
  {
    id: 'max-4k',
    label: '4K UHD Max (2×)',
    spec: '4K Retina PNG · 30fps · 35 Mbps MP4',
    scale: 2,
    fps: 30,
    bitrate: 35_000_000,
  },
];

interface MockupInspectorProps {
  media: MockupMedia | null;
  device: DeviceFrameId;
  aspect: MockupAspectId;
  quality: MockupQualityId;
  wallpaper: WallpaperPreset;
  browserUrl: string;
  deviceScalePct: number;
  tiltXDeg: number;
  tiltYDeg: number;
  shadowBlur: number;
  showGlare: boolean;
  motion: MockupMotionId;
  durationSec: number;
  onMediaFile: (file: File) => void;
  onClearMedia: () => void;
  onDeviceChange: (d: DeviceFrameId) => void;
  onAspectChange: (a: MockupAspectId) => void;
  onQualityChange: (q: MockupQualityId) => void;
  onWallpaperChange: (wp: WallpaperPreset) => void;
  onBrowserUrlChange: (url: string) => void;
  onDeviceScaleChange: (v: number) => void;
  onTiltXChange: (v: number) => void;
  onTiltYChange: (v: number) => void;
  onShadowBlurChange: (v: number) => void;
  onShowGlareChange: (v: boolean) => void;
  onMotionChange: (m: MockupMotionId) => void;
  onDurationChange: (sec: number) => void;
}

const MOTION_PRESETS: Array<{ id: MockupMotionId; label: string }> = [
  { id: 'none', label: 'Static' },
  { id: 'float', label: 'Float' },
  { id: 'tilt-sway', label: '3D Sway' },
  { id: 'zoom-glide', label: 'Glide' },
];

export function MockupInspector({
  media,
  device,
  aspect,
  quality,
  wallpaper,
  browserUrl,
  deviceScalePct,
  tiltXDeg,
  tiltYDeg,
  shadowBlur,
  showGlare,
  motion,
  durationSec,
  onMediaFile,
  onClearMedia,
  onDeviceChange,
  onAspectChange,
  onQualityChange,
  onWallpaperChange,
  onBrowserUrlChange,
  onDeviceScaleChange,
  onTiltXChange,
  onTiltYChange,
  onShadowBlurChange,
  onShowGlareChange,
  onMotionChange,
  onDurationChange,
}: MockupInspectorProps) {
  return (
    <>
      {/* Media Intake */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Screen Media
        </p>

        {media ? (
          <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              {media.kind === 'video' ? (
                <Film className="h-3.5 w-3.5 shrink-0 text-accent" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
              )}
              <span className="truncate text-xs text-ink">{media.name}</span>
            </div>
            <button
              type="button"
              onClick={onClearMedia}
              className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
              title="Remove media"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <Dropzone
            compact
            accept="image/*,video/*"
            title="Drop screenshot or recording"
            subtitle="PNG, JPG, MP4, MOV"
            onFiles={(files) => files[0] && onMediaFile(files[0])}
          />
        )}
      </section>

      {/* Device Frame */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Device Frame
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { id: 'iphone' as const, label: 'iPhone', icon: Smartphone },
            { id: 'macbook' as const, label: 'MacBook', icon: Laptop },
            { id: 'browser' as const, label: 'Browser', icon: Globe },
          ].map((item) => {
            const Icon = item.icon;
            const active = device === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onDeviceChange(item.id)}
                className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border py-2.5 text-[11px] font-medium transition-colors ${
                  active
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {device === 'browser' && (
          <input
            type="text"
            value={browserUrl}
            onChange={(e) => onBrowserUrlChange(e.target.value)}
            placeholder="https://atelier.studio"
            className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-accent"
          />
        )}

        <div className="space-y-1.5 pt-1">
          <span className="text-[11px] font-medium text-ink-secondary">Canvas Ratio</span>
          <div className="grid grid-cols-4 gap-1">
            {(['16:9', '4:5', '1:1', '9:16'] as MockupAspectId[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => onAspectChange(ratio)}
                className={`cursor-pointer rounded-lg border py-1.5 font-mono text-[11px] transition-colors ${
                  aspect === ratio
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
                }`}
              >
                {ratio}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Export Quality */}
      <section className="space-y-2 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Export Quality
        </p>

        <div className="space-y-1.5">
          {MOCKUP_QUALITIES.map((q) => {
            const active = quality === q.id;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => onQualityChange(q.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/15'
                    : 'border-hairline bg-canvas hover:border-hairline-strong'
                }`}
              >
                <div>
                  <p className={`text-xs font-medium ${active ? 'text-accent' : 'text-ink'}`}>
                    {q.label}
                  </p>
                  <p className="font-mono text-[10px] text-ink-muted">{q.spec}</p>
                </div>
                {active && <span className="h-2 w-2 rounded-full bg-accent" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3D Tilt & Lighting */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          3D Perspective &amp; Lighting
        </p>

        <Slider
          label="Device Scale"
          value={deviceScalePct}
          min={55}
          max={115}
          unit="%"
          onChange={onDeviceScaleChange}
        />

        <Slider
          label="3D Tilt Horizontal"
          value={tiltXDeg}
          min={-18}
          max={18}
          unit="°"
          onChange={onTiltXChange}
        />

        <Slider
          label="3D Tilt Vertical"
          value={tiltYDeg}
          min={-18}
          max={18}
          unit="°"
          onChange={onTiltYChange}
        />

        <Slider
          label="Shadow Depth"
          value={shadowBlur}
          min={0}
          max={80}
          unit="px"
          onChange={onShadowBlurChange}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">Screen Glass Glare</span>
          <input
            type="checkbox"
            checked={showGlare}
            onChange={(e) => onShowGlareChange(e.target.checked)}
            className="accent-accent"
          />
        </label>
      </section>

      {/* Motion & Backdrop */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Motion &amp; Backdrop
        </p>

        <div className="grid grid-cols-2 gap-1.5">
          {MOTION_PRESETS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onMotionChange(m.id)}
              className={`cursor-pointer rounded-lg border py-1.5 text-xs font-medium transition-colors ${
                motion === m.id
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <Slider
          label="MP4 Export Length"
          value={durationSec}
          min={3}
          max={15}
          unit="s"
          onChange={onDurationChange}
        />

        <div className="grid grid-cols-4 gap-1.5">
          {STUDIO_WALLPAPERS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              onClick={() => onWallpaperChange(wp)}
              title={wp.name}
              className={`h-7 cursor-pointer rounded-md border transition-transform hover:scale-105 ${
                wallpaper.id === wp.id
                  ? 'border-accent ring-2 ring-accent/40'
                  : 'border-hairline'
              }`}
              style={{ background: wp.previewCss }}
            />
          ))}
        </div>
      </section>
    </>
  );
}