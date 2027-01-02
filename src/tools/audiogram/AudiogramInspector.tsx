import { Music, Image as ImageIcon, Trash2 } from 'lucide-react';
import { STUDIO_WALLPAPERS, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { Dropzone } from '../../components/ui/Dropzone';
import { Slider } from '../../components/ui/Slider';
import { formatDuration } from '../../lib/utils';
import type { WaveformStyle } from './waveformRenderer';

const AUDIO_ACCEPT =
  'audio/*,video/*,.opus,.ogg,.oga,.m4a,.mp3,.wav,.aac,.mov,.mp4,.webm';

export type AudiogramQualityId = '1080p30' | '1080p60' | '4k30';

export const AUDIOGRAM_QUALITIES: Array<{
  id: AudiogramQualityId;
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

interface AudiogramInspectorProps {
  audioName: string | null;
  audioDuration: number;
  coverName: string | null;
  trimStart: number;
  clipDuration: number;
  showLabel: string;
  episodeTitle: string;
  subtitle: string;
  waveformStyle: WaveformStyle;
  accentColor: string;
  barCount: number;
  sensitivity: number;
  wallpaper: WallpaperPreset;
  ambientCoverBlur: boolean;
  onAudioFile: (file: File) => void;
  onClearAudio: () => void;
  onCoverFile: (file: File) => void;
  onClearCover: () => void;
  onTrimStartChange: (sec: number) => void;
  onClipDurationChange: (sec: number) => void;
  onShowLabelChange: (v: string) => void;
  onEpisodeTitleChange: (v: string) => void;
  onSubtitleChange: (v: string) => void;
  onWaveformStyleChange: (style: WaveformStyle) => void;
  onAccentColorChange: (hex: string) => void;
  onBarCountChange: (count: number) => void;
  onSensitivityChange: (val: number) => void;
  onWallpaperChange: (wp: WallpaperPreset) => void;
  onAmbientCoverBlurChange: (v: boolean) => void;
}

const WAVEFORM_STYLES: Array<{ id: WaveformStyle; label: string }> = [
  { id: 'mirrored', label: 'Mirrored' },
  { id: 'equalizer', label: 'Equalizer' },
  { id: 'radial', label: 'Radial' },
  { id: 'signal', label: 'Signal' },
];

const ACCENT_SWATCHES = ['#FF4D00', '#FFFFFF', '#F59E0B', '#22C55E', '#38BDF8', '#F43F5E'];

export function AudiogramInspector({
  audioName,
  audioDuration,
  coverName,
  trimStart,
  clipDuration,
  showLabel,
  episodeTitle,
  subtitle,
  waveformStyle,
  accentColor,
  barCount,
  sensitivity,
  wallpaper,
  ambientCoverBlur,
  onAudioFile,
  onClearAudio,
  onCoverFile,
  onClearCover,
  onTrimStartChange,
  onClipDurationChange,
  onShowLabelChange,
  onEpisodeTitleChange,
  onSubtitleChange,
  onWaveformStyleChange,
  onAccentColorChange,
  onBarCountChange,
  onSensitivityChange,
  onWallpaperChange,
  onAmbientCoverBlurChange,
}: AudiogramInspectorProps) {
  const maxStart = Math.max(0, audioDuration - 1);
  const maxClipLen = Math.max(1, Math.min(60, Math.floor(audioDuration - trimStart)));

  return (
    <>
      {/* Audio Source */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Audio Track
        </p>

        {audioName ? (
          <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <Music className="h-3.5 w-3.5 shrink-0 text-accent" />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">{audioName}</p>
                <p className="font-mono text-[10px] text-ink-muted">
                  {formatDuration(audioDuration)}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearAudio}
              className="cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
              title="Remove audio"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <Dropzone
            compact
            accept={AUDIO_ACCEPT}
            title="Drop audio, video, or voice note"
            subtitle="MP3, WAV, M4A, MOV, WhatsApp .OPUS"
            onFiles={(files) => files[0] && onAudioFile(files[0])}
          />
        )}

        {audioDuration > 0 && (
          <div className="space-y-3 pt-1">
            <Slider
              label="Start Offset"
              value={Number(trimStart.toFixed(1))}
              min={0}
              max={Number(maxStart.toFixed(1))}
              step={0.5}
              formatValue={(v) => formatDuration(v)}
              onChange={onTrimStartChange}
            />
            <Slider
              label="Clip Duration"
              value={Math.min(clipDuration, maxClipLen)}
              min={1}
              max={maxClipLen}
              step={1}
              unit="s"
              onChange={onClipDurationChange}
            />
          </div>
        )}
      </section>

      {/* Cover Art */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Cover Artwork
        </p>

        {coverName ? (
          <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate text-xs font-medium text-ink">{coverName}</span>
            </div>
            <button
              type="button"
              onClick={onClearCover}
              className="cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
              title="Remove cover art"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <Dropzone
            compact
            accept="image/*"
            title="Drop cover artwork"
            subtitle="Square JPG, PNG, WEBP"
            onFiles={(files) => files[0] && onCoverFile(files[0])}
          />
        )}

        {coverName && (
          <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
            <span className="text-xs text-ink">Ambient Cover Blur</span>
            <input
              type="checkbox"
              checked={ambientCoverBlur}
              onChange={(e) => onAmbientCoverBlurChange(e.target.checked)}
              className="accent-accent"
            />
          </label>
        )}
      </section>

      {/* Typography */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Episode Copy
        </p>
        <input
          type="text"
          value={showLabel}
          onChange={(e) => onShowLabelChange(e.target.value)}
          placeholder="Show / Podcast Tag"
          className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-accent"
        />
        <input
          type="text"
          value={episodeTitle}
          onChange={(e) => onEpisodeTitleChange(e.target.value)}
          placeholder="Episode Title"
          className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
        />
        <input
          type="text"
          value={subtitle}
          onChange={(e) => onSubtitleChange(e.target.value)}
          placeholder="Host / Guest Subtitle"
          className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
        />
      </section>

      {/* Waveform Style */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Waveform Style
        </p>

        <div className="grid grid-cols-2 gap-1.5">
          {WAVEFORM_STYLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onWaveformStyleChange(s.id)}
              className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors ${
                waveformStyle === s.id
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          {ACCENT_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => onAccentColorChange(hex)}
              className={`h-6 w-6 cursor-pointer rounded-full border transition-transform hover:scale-105 ${
                accentColor === hex
                  ? 'border-accent ring-2 ring-accent/40'
                  : 'border-hairline-strong'
              }`}
              style={{ backgroundColor: hex }}
            />
          ))}
          <input
            type="color"
            value={accentColor}
            onChange={(e) => onAccentColorChange(e.target.value)}
            className="h-6 w-7 cursor-pointer rounded border border-hairline bg-transparent"
          />
        </div>

        <Slider
          label="Waveform Density"
          value={barCount}
          min={20}
          max={64}
          step={2}
          unit=" bars"
          onChange={onBarCountChange}
        />

        <Slider
          label="Reactive Sensitivity"
          value={sensitivity}
          min={0.6}
          max={2.0}
          step={0.1}
          formatValue={(v) => `${v.toFixed(1)}×`}
          onChange={onSensitivityChange}
        />
      </section>

      {/* Backdrop */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Studio Backdrop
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
      </section>
    </>
  );
}