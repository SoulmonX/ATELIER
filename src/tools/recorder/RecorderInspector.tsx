import { Monitor, RotateCcw, CircleDot, Square } from 'lucide-react';
import { STUDIO_WALLPAPERS, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { Slider } from '../../components/ui/Slider';
import { Button } from '../../components/ui/Button';

export type RecorderAspect = '16:9' | '9:16' | '1:1';
export type RecorderQuality = '1080p30' | '1080p60' | '4k30';

export const RECORDER_QUALITIES: Array<{
  id: RecorderQuality;
  label: string;
  spec: string;
  fps: number;
  bitrate: number;
  scale: 1 | 2;
}> = [
  { id: '1080p30', label: '1080p · 30fps', spec: '8 Mbps · Smooth & fast', fps: 30, bitrate: 8_000_000, scale: 1 },
  { id: '1080p60', label: '1080p · 60fps', spec: '12 Mbps · Silky UI motion', fps: 60, bitrate: 12_000_000, scale: 1 },
  { id: '4k30', label: '4K UHD · 30fps', spec: '20 Mbps · Retina sharp', fps: 30, bitrate: 20_000_000, scale: 2 },
];

interface RecorderInspectorProps {
  hasStream: boolean;
  isRecording: boolean;
  aspect: RecorderAspect;
  quality: RecorderQuality;
  wallpaper: WallpaperPreset;
  paddingPct: number;
  cornerRadius: number;
  shadowBlur: number;
  showWindowChrome: boolean;
  zoomDepth: number;
  zoomSpeed: number;
  showClickRipple: boolean;
  onStartShare: () => void;
  onStopShare: () => void;
  onToggleRecording: () => void;
  onResetZoom: () => void;
  onAspectChange: (aspect: RecorderAspect) => void;
  onQualityChange: (quality: RecorderQuality) => void;
  onWallpaperChange: (wp: WallpaperPreset) => void;
  onPaddingChange: (v: number) => void;
  onCornerRadiusChange: (v: number) => void;
  onShadowBlurChange: (v: number) => void;
  onShowWindowChromeChange: (v: boolean) => void;
  onZoomDepthChange: (v: number) => void;
  onZoomSpeedChange: (v: number) => void;
  onShowClickRippleChange: (v: boolean) => void;
}

export function RecorderInspector({
  hasStream,
  isRecording,
  aspect,
  quality,
  wallpaper,
  paddingPct,
  cornerRadius,
  shadowBlur,
  showWindowChrome,
  zoomDepth,
  zoomSpeed,
  showClickRipple,
  onStartShare,
  onStopShare,
  onToggleRecording,
  onResetZoom,
  onAspectChange,
  onQualityChange,
  onWallpaperChange,
  onPaddingChange,
  onCornerRadiusChange,
  onShadowBlurChange,
  onShowWindowChromeChange,
  onZoomDepthChange,
  onZoomSpeedChange,
  onShowClickRippleChange,
}: RecorderInspectorProps) {
  return (
    <>
      {/* Capture Controls */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Screen Capture
        </p>

        {!hasStream ? (
          <Button
            variant="primary"
            className="w-full"
            onClick={onStartShare}
            icon={<Monitor className="h-3.5 w-3.5" />}
          >
            Select Screen or Window
          </Button>
        ) : (
          <div className="space-y-2">
            <Button
              variant={isRecording ? 'danger' : 'primary'}
              className="w-full"
              onClick={onToggleRecording}
              icon={
                isRecording ? (
                  <Square className="h-3.5 w-3.5 fill-current" />
                ) : (
                  <CircleDot className="h-3.5 w-3.5" />
                )
              }
            >
              {isRecording ? 'Stop & Finalize MP4' : 'Start Recording'}
            </Button>

            <div className="grid grid-cols-2 gap-1.5">
              <Button
                variant="secondary"
                size="sm"
                onClick={onResetZoom}
                icon={<RotateCcw className="h-3 w-3" />}
              >
                Reset Zoom
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={isRecording}
                onClick={onStopShare}
              >
                Stop Share
              </Button>
            </div>
          </div>
        )}
      </section>

      {/* Output Format */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Output Format
        </p>

        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-ink-secondary">Aspect Ratio</span>
          <div className="grid grid-cols-3 gap-1">
            {(['16:9', '9:16', '1:1'] as RecorderAspect[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                disabled={isRecording}
                onClick={() => onAspectChange(ratio)}
                className={`cursor-pointer rounded-lg border py-1.5 font-mono text-xs transition-colors disabled:opacity-45 ${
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

        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-ink-secondary">Recording Quality</span>
          <div className="space-y-1.5">
            {RECORDER_QUALITIES.map((q) => {
              const active = quality === q.id;
              return (
                <button
                  key={q.id}
                  type="button"
                  disabled={isRecording}
                  onClick={() => onQualityChange(q.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors disabled:opacity-45 ${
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
        </div>
      </section>

      {/* Studio Framing */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Studio Framing
        </p>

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

        <Slider
          label="Canvas Padding"
          value={paddingPct}
          min={0}
          max={22}
          unit="%"
          onChange={onPaddingChange}
        />

        <Slider
          label="Corner Radius"
          value={cornerRadius}
          min={0}
          max={44}
          unit="px"
          onChange={onCornerRadiusChange}
        />

        <Slider
          label="Drop Shadow"
          value={shadowBlur}
          min={0}
          max={80}
          unit="px"
          onChange={onShadowBlurChange}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">macOS Window Bar</span>
          <input
            type="checkbox"
            checked={showWindowChrome}
            onChange={(e) => onShowWindowChromeChange(e.target.checked)}
            className="accent-accent"
          />
        </label>
      </section>

      {/* Smooth Zoom Physics */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Click-to-Zoom Camera
        </p>

        <Slider
          label="Zoom Depth"
          value={zoomDepth}
          min={1.3}
          max={2.8}
          step={0.1}
          formatValue={(v) => `${v.toFixed(1)}×`}
          onChange={onZoomDepthChange}
        />

        <Slider
          label="Spring Smoothness"
          value={zoomSpeed}
          min={3}
          max={14}
          step={1}
          formatValue={(v) => (v < 6 ? 'Cinematic' : v < 10 ? 'Balanced' : 'Snappy')}
          onChange={onZoomSpeedChange}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">Click Ripple Ring</span>
          <input
            type="checkbox"
            checked={showClickRipple}
            onChange={(e) => onShowClickRippleChange(e.target.checked)}
            className="accent-accent"
          />
        </label>
      </section>
    </>
  );
}