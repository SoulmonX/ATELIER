import { CircleDot, Crosshair, Monitor, Square, Trash2, Upload } from 'lucide-react';
import { STUDIO_WALLPAPERS, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { Slider } from '../../components/ui/Slider';
import { Button } from '../../components/ui/Button';
import { formatDuration } from '../../lib/utils';
import type { ZoomKeyframe } from './zoomEngine';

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
  { id: '1080p30', label: '1080p · 30fps', spec: '12 Mbps · Crisp & fast', fps: 30, bitrate: 12_000_000, scale: 1 },
  { id: '1080p60', label: '1080p · 60fps', spec: '18 Mbps · Silky UI motion', fps: 60, bitrate: 18_000_000, scale: 1 },
  { id: '4k30', label: '4K UHD · 30fps', spec: '35 Mbps · Razor-sharp text', fps: 30, bitrate: 35_000_000, scale: 2 },
];

interface RecorderInspectorProps {
  canCaptureScreen: boolean;
  isRecording: boolean;
  hasClip: boolean;
  aspect: RecorderAspect;
  quality: RecorderQuality;
  wallpaper: WallpaperPreset;
  paddingPct: number;
  cornerRadius: number;
  shadowBlur: number;
  showWindowChrome: boolean;
  zoomDepth: number;
  zoomDuration: number;
  transitionSec: number;
  showClickRipple: boolean;
  keyframes: ZoomKeyframe[];
  selectedKeyframeId: string | null;
  onStartRecording: () => void;
  onStopRecording: () => void;
  onImportClip: () => void;
  onDiscardClip: () => void;
  onSelectKeyframe: (kf: ZoomKeyframe) => void;
  onDeleteKeyframe: (id: string) => void;
  onClearKeyframes: () => void;
  onAspectChange: (aspect: RecorderAspect) => void;
  onQualityChange: (quality: RecorderQuality) => void;
  onWallpaperChange: (wp: WallpaperPreset) => void;
  onPaddingChange: (v: number) => void;
  onCornerRadiusChange: (v: number) => void;
  onShadowBlurChange: (v: number) => void;
  onShowWindowChromeChange: (v: boolean) => void;
  onZoomDepthChange: (v: number) => void;
  onZoomDurationChange: (v: number) => void;
  onTransitionSecChange: (v: number) => void;
  onShowClickRippleChange: (v: boolean) => void;
}

export function RecorderInspector({
  canCaptureScreen,
  isRecording,
  hasClip,
  aspect,
  quality,
  wallpaper,
  paddingPct,
  cornerRadius,
  shadowBlur,
  showWindowChrome,
  zoomDepth,
  zoomDuration,
  transitionSec,
  showClickRipple,
  keyframes,
  selectedKeyframeId,
  onStartRecording,
  onStopRecording,
  onImportClip,
  onDiscardClip,
  onSelectKeyframe,
  onDeleteKeyframe,
  onClearKeyframes,
  onAspectChange,
  onQualityChange,
  onWallpaperChange,
  onPaddingChange,
  onCornerRadiusChange,
  onShadowBlurChange,
  onShowWindowChromeChange,
  onZoomDepthChange,
  onZoomDurationChange,
  onTransitionSecChange,
  onShowClickRippleChange,
}: RecorderInspectorProps) {
  return (
    <>
      {/* Capture / Import Controls */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Screen Source
        </p>

        {isRecording ? (
          <Button
            variant="danger"
            className="w-full"
            onClick={onStopRecording}
            icon={<Square className="h-3.5 w-3.5 fill-current" />}
          >
            Stop Recording
          </Button>
        ) : (
          <div className="space-y-2">
            {canCaptureScreen && (
              <Button
                variant="primary"
                className="w-full"
                onClick={onStartRecording}
                icon={hasClip ? <CircleDot className="h-3.5 w-3.5" /> : <Monitor className="h-3.5 w-3.5" />}
              >
                {hasClip ? 'Record New Screen' : 'Record Screen / Window'}
              </Button>
            )}

            <Button
              variant={canCaptureScreen ? 'secondary' : 'primary'}
              className="w-full"
              onClick={onImportClip}
              icon={<Upload className="h-3.5 w-3.5" />}
            >
              Import Screen Recording
            </Button>

            {hasClip && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-danger hover:text-danger"
                onClick={onDiscardClip}
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Discard Clip
              </Button>
            )}
          </div>
        )}
      </section>

      {/* Placed Zoom Keyframes */}
      {hasClip && (
        <section className="space-y-2.5 border-t border-hairline pt-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              Zoom Points ({keyframes.length})
            </p>
            {keyframes.length > 0 && (
              <button
                type="button"
                onClick={onClearKeyframes}
                className="cursor-pointer font-mono text-[10px] text-ink-muted hover:text-danger"
              >
                Clear All
              </button>
            )}
          </div>

          {keyframes.length === 0 ? (
            <p className="rounded-lg border border-dashed border-hairline bg-canvas/60 p-2.5 text-[11px] leading-relaxed text-ink-muted">
              Click or tap anywhere on the video preview to drop a smooth zoom point at the current
              time.
            </p>
          ) : (
            <div className="max-h-40 space-y-1.5 overflow-y-auto pr-0.5">
              {keyframes.map((kf, index) => {
                const isSelected = selectedKeyframeId === kf.id;
                return (
                  <div
                    key={kf.id}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                      isSelected
                        ? 'border-accent bg-accent/15'
                        : 'border-hairline bg-canvas hover:border-hairline-strong'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onSelectKeyframe(kf)}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left"
                    >
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[9px] font-bold text-white">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-mono text-[10px] font-medium text-ink">
                          {formatDuration(kf.startSec)} → {formatDuration(kf.startSec + kf.durationSec)}
                        </p>
                        <p className="font-mono text-[9px] text-ink-muted">
                          {kf.scale.toFixed(1)}× · ({Math.round(kf.normX * 100)}%, {Math.round(kf.normY * 100)}%)
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteKeyframe(kf.id)}
                      className="cursor-pointer rounded p-1 text-ink-muted hover:bg-elevated hover:text-danger"
                      title="Remove zoom point"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Smooth Zoom Physics */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <div className="flex items-center gap-1.5">
          <Crosshair className="h-3 w-3 text-accent" />
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Click-to-Zoom Settings
          </p>
        </div>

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
          label="Zoom Hold Length"
          value={zoomDuration}
          min={1.2}
          max={6.0}
          step={0.2}
          formatValue={(v) => `${v.toFixed(1)}s`}
          onChange={onZoomDurationChange}
        />

        <Slider
          label="Ease Speed"
          value={transitionSec}
          min={0.2}
          max={0.8}
          step={0.05}
          formatValue={(v) => (v >= 0.55 ? 'Cinematic' : v >= 0.35 ? 'Balanced' : 'Snappy')}
          onChange={onTransitionSecChange}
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
          <span className="text-[11px] font-medium text-ink-secondary">Export Quality</span>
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
    </>
  );
}