import { useRef, useState, type ChangeEvent } from 'react';
import {
  ClipboardPaste,
  Film,
  FileText,
  Image as ImageIcon,
  Loader2,
  Music,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { Dropzone } from '../../components/ui/Dropzone';
import { Slider } from '../../components/ui/Slider';
import { Button } from '../../components/ui/Button';
import { formatDuration } from '../../lib/utils';
import {
  LYRIC_ANIMATIONS,
  LYRIC_ASPECTS,
  LYRIC_FONTS,
  LYRIC_PHOTO_MOTIONS,
  LYRIC_QUALITIES,
  LYRIC_THEMES,
  type LyricAnimationId,
  type LyricAspectId,
  type LyricFontId,
  type LyricLine,
  type LyricPhotoMotionId,
  type LyricQualityId,
  type LyricSourceMode,
  type LyricThemeId,
} from './lyricTypes';

interface LyricCaptionsInspectorProps {
  sourceMode: LyricSourceMode;
  videoName: string | null;
  videoDuration: number;
  imageName: string | null;
  audioName: string | null;
  audioDuration: number;
  isDecodingAudio: boolean;
  aspectId: LyricAspectId;
  photoMotion: LyricPhotoMotionId;
  lines: LyricLine[];
  activeLineId: string | null;
  isTranscribing: boolean;
  transcribeStatus: string;
  fontId: LyricFontId;
  animationId: LyricAnimationId;
  themeId: LyricThemeId;
  fontSizePx: number;
  verticalPosPct: number;
  scrimOpacity: number;
  qualityId: LyricQualityId;
  onSourceModeChange: (mode: LyricSourceMode) => void;
  onVideoFile: (file: File) => void;
  onClearVideo: () => void;
  onImageFile: (file: File) => void;
  onPasteImageButton: () => void;
  onClearImage: () => void;
  onAudioFile: (file: File) => void;
  onClearAudio: () => void;
  onAspectChange: (id: LyricAspectId) => void;
  onPhotoMotionChange: (id: LyricPhotoMotionId) => void;
  onApplyPastedLyrics: (raw: string) => void;
  onAiTranscribe: () => void;
  onSelectLine: (line: LyricLine) => void;
  onUpdateLine: (id: string, patch: Partial<LyricLine>) => void;
  onDeleteLine: (id: string) => void;
  onAddLineAtPlayhead: () => void;
  onClearLines: () => void;
  onFontChange: (id: LyricFontId) => void;
  onAnimationChange: (id: LyricAnimationId) => void;
  onThemeChange: (id: LyricThemeId) => void;
  onFontSizeChange: (px: number) => void;
  onVerticalPosChange: (pct: number) => void;
  onScrimOpacityChange: (v: number) => void;
  onQualityChange: (id: LyricQualityId) => void;
}

export function LyricCaptionsInspector({
  sourceMode,
  videoName,
  videoDuration,
  imageName,
  audioName,
  audioDuration,
  isDecodingAudio,
  aspectId,
  photoMotion,
  lines,
  activeLineId,
  isTranscribing,
  transcribeStatus,
  fontId,
  animationId,
  themeId,
  fontSizePx,
  verticalPosPct,
  scrimOpacity,
  qualityId,
  onSourceModeChange,
  onVideoFile,
  onClearVideo,
  onImageFile,
  onPasteImageButton,
  onClearImage,
  onAudioFile,
  onClearAudio,
  onAspectChange,
  onPhotoMotionChange,
  onApplyPastedLyrics,
  onAiTranscribe,
  onSelectLine,
  onUpdateLine,
  onDeleteLine,
  onAddLineAtPlayhead,
  onClearLines,
  onFontChange,
  onAnimationChange,
  onThemeChange,
  onFontSizeChange,
  onVerticalPosChange,
  onScrimOpacityChange,
  onQualityChange,
}: LyricCaptionsInspectorProps) {
  const [draftLyrics, setDraftLyrics] = useState('');
  const lrcInputRef = useRef<HTMLInputElement | null>(null);

  const hasAudioSource = sourceMode === 'video' ? Boolean(videoName) : Boolean(audioName);

  const handleImportSubtitleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    setDraftLyrics(text);
    onApplyPastedLyrics(text);
  };

  return (
    <>
      <input
        ref={lrcInputRef}
        type="file"
        accept=".lrc,.srt,.txt,text/plain"
        onChange={(e) => void handleImportSubtitleFile(e)}
        className="hidden"
      />

      {/* Mode Switcher */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Background Mode
        </p>

        <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-hairline bg-canvas p-1">
          <button
            type="button"
            onClick={() => onSourceModeChange('video')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              sourceMode === 'video'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <Film className="h-3.5 w-3.5" />
            Video
          </button>
          <button
            type="button"
            onClick={() => onSourceModeChange('photo-music')}
            className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors ${
              sourceMode === 'photo-music'
                ? 'bg-accent text-white shadow-sm'
                : 'text-ink-secondary hover:text-ink'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            Photo + Music
          </button>
        </div>
      </section>

      {/* Source Media Intake */}
      {sourceMode === 'video' ? (
        <section className="space-y-2.5 border-t border-hairline pt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Source Video
          </p>

          {videoName ? (
            <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <Film className="h-3.5 w-3.5 shrink-0 text-accent" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink">{videoName}</p>
                  <p className="font-mono text-[10px] text-ink-muted">
                    {formatDuration(videoDuration)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onClearVideo}
                className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
                title="Remove video"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ) : (
            <Dropzone
              compact
              accept="video/*,.mov,.mp4,.webm"
              title="Drop Reel or video"
              subtitle="MP4, MOV, WEBM · 100% local"
              onFiles={(files) => files[0] && onVideoFile(files[0])}
            />
          )}
        </section>
      ) : (
        <section className="space-y-3 border-t border-hairline pt-4">
          {/* Background Photo */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
                Background Photo
              </p>
              <button
                type="button"
                onClick={onPasteImageButton}
                className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-accent hover:underline"
              >
                <ClipboardPaste className="h-3 w-3" />
                Paste Image
              </button>
            </div>

            {imageName ? (
              <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                  <p className="truncate text-xs font-medium text-ink">{imageName}</p>
                </div>
                <button
                  type="button"
                  onClick={onClearImage}
                  className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
                  title="Remove photo"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Dropzone
                compact
                accept="image/*"
                title="Drop photo or Ctrl+V"
                subtitle="JPG, PNG, WEBP · Paste from clipboard"
                onFiles={(files) => files[0] && onImageFile(files[0])}
              />
            )}
          </div>

          {/* Music Clip */}
          <div className="space-y-2">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              Music Clip
            </p>

            {isDecodingAudio ? (
              <div className="flex items-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-3 py-2.5 text-xs text-accent">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Decoding audio clip…
              </div>
            ) : audioName ? (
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
                  className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
                  title="Remove music"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Dropzone
                compact
                accept="audio/*,.mp3,.m4a,.wav,.aac,.ogg,.opus,.oga,video/*,.mov,.mp4,.webm"
                title="Drop song or audio clip"
                subtitle="MP3, M4A, WAV, OPUS, or MOV/MP4"
                onFiles={(files) => files[0] && onAudioFile(files[0])}
              />
            )}
          </div>

          {/* Aspect Ratio */}
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              Canvas Aspect
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {LYRIC_ASPECTS.map((a) => {
                const active = aspectId === a.id;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => onAspectChange(a.id)}
                    className={`cursor-pointer rounded-lg border px-2 py-1.5 font-mono text-[11px] transition-colors ${
                      active
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-hairline bg-canvas text-ink-secondary hover:border-hairline-strong hover:text-ink'
                    }`}
                  >
                    {a.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Photo Motion */}
          <div className="space-y-1.5">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              Photo Motion
            </p>
            <div className="grid grid-cols-3 gap-1">
              {LYRIC_PHOTO_MOTIONS.map((m) => {
                const active = photoMotion === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onPhotoMotionChange(m.id)}
                    className={`cursor-pointer rounded-lg border px-1.5 py-1.5 text-[10px] font-medium transition-colors ${
                      active
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-hairline bg-canvas text-ink-secondary hover:border-hairline-strong hover:text-ink'
                    }`}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      )}

      {/* Lyrics / Subtitles Input */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Lyrics &amp; Captions
          </p>
          <button
            type="button"
            onClick={() => lrcInputRef.current?.click()}
            className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] text-accent hover:underline"
          >
            <FileText className="h-3 w-3" />
            Import .LRC / .SRT
          </button>
        </div>

        <textarea
          rows={4}
          value={draftLyrics}
          onChange={(e) => setDraftLyrics(e.target.value)}
          placeholder={'Paste song lyrics (one line per line)\nor paste .LRC / .SRT timestamps…'}
          className="w-full resize-none rounded-xl border border-hairline bg-canvas p-2.5 text-xs leading-relaxed text-ink outline-none focus:border-accent"
        />

        <div className="grid grid-cols-2 gap-1.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={!draftLyrics.trim()}
            onClick={() => onApplyPastedLyrics(draftLyrics)}
          >
            Apply Lines
          </Button>
          <Button
            variant="primary"
            size="sm"
            disabled={!hasAudioSource || isTranscribing}
            onClick={onAiTranscribe}
            icon={
              isTranscribing ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )
            }
          >
            {isTranscribing ? 'AI Running…' : 'AI Transcribe'}
          </Button>
        </div>

        {isTranscribing && transcribeStatus && (
          <p className="rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1.5 font-mono text-[10px] text-accent">
            {transcribeStatus}
          </p>
        )}
      </section>

      {/* Calligraphy & Script Fonts */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Calligraphy &amp; Editorial Font
        </p>

        <div className="grid grid-cols-2 gap-1.5">
          {LYRIC_FONTS.map((f) => {
            const active = fontId === f.id;
            return (
              <button
                key={f.id}
                type="button"
                onClick={() => onFontChange(f.id)}
                className={`cursor-pointer rounded-xl border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/15'
                    : 'border-hairline bg-canvas hover:border-hairline-strong'
                }`}
              >
                <p
                  style={{
                    fontFamily: f.fontFamily,
                    fontStyle: f.fontStyle,
                    fontWeight: f.fontWeight,
                  }}
                  className={`truncate text-lg leading-tight ${active ? 'text-accent' : 'text-ink'}`}
                >
                  {f.sample}
                </p>
                <p className="mt-0.5 font-mono text-[9px] text-ink-muted">{f.name}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Viral Animation Style */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          IG Motion Style
        </p>

        <div className="grid grid-cols-2 gap-1.5">
          {LYRIC_ANIMATIONS.map((anim) => {
            const active = animationId === anim.id;
            return (
              <button
                key={anim.id}
                type="button"
                onClick={() => onAnimationChange(anim.id)}
                className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/15'
                    : 'border-hairline bg-canvas hover:border-hairline-strong'
                }`}
              >
                <p className={`text-xs font-medium ${active ? 'text-accent' : 'text-ink'}`}>
                  {anim.label}
                </p>
                <p className="font-mono text-[9px] text-ink-muted">{anim.hint}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Glow Theme & Placement */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Glow &amp; Styling
        </p>

        <div className="flex items-center gap-2">
          {LYRIC_THEMES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onThemeChange(t.id)}
              title={t.name}
              className={`h-7 w-7 cursor-pointer rounded-full border transition-transform hover:scale-105 ${
                themeId === t.id
                  ? 'border-accent ring-2 ring-accent/45'
                  : 'border-hairline-strong'
              }`}
              style={{ backgroundColor: t.swatch }}
            />
          ))}
        </div>

        <Slider
          label="Calligraphy Size"
          value={fontSizePx}
          min={36}
          max={112}
          step={2}
          unit="px"
          onChange={onFontSizeChange}
        />

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium text-ink-secondary">Vertical Position</span>
            <div className="flex gap-1">
              {[
                { label: 'Top', val: 24 },
                { label: 'Center', val: 50 },
                { label: 'Lower', val: 76 },
              ].map((pos) => (
                <button
                  key={pos.label}
                  type="button"
                  onClick={() => onVerticalPosChange(pos.val)}
                  className="cursor-pointer rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[9px] text-ink-muted hover:border-accent hover:text-accent"
                >
                  {pos.label}
                </button>
              ))}
            </div>
          </div>
          <Slider
            label=""
            value={verticalPosPct}
            min={15}
            max={88}
            unit="%"
            onChange={onVerticalPosChange}
          />
        </div>

        <Slider
          label="Contrast Dimmer"
          value={Math.round(scrimOpacity * 100)}
          min={0}
          max={65}
          unit="%"
          onChange={(v) => onScrimOpacityChange(v / 100)}
        />
      </section>

      {/* Timed Lines List */}
      <section className="space-y-2 border-t border-hairline pt-4">
        <div className="flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Timed Lines ({lines.length})
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onAddLineAtPlayhead}
              className="inline-flex cursor-pointer items-center gap-0.5 font-mono text-[10px] text-accent hover:underline"
            >
              <Plus className="h-3 w-3" />
              Add
            </button>
            {lines.length > 0 && (
              <button
                type="button"
                onClick={onClearLines}
                className="cursor-pointer font-mono text-[10px] text-ink-muted hover:text-danger"
              >
                Clear
              </button>
            )}
          </div>
        </div>

        {lines.length === 0 ? (
          <p className="rounded-lg border border-dashed border-hairline bg-canvas/60 p-2.5 text-[11px] text-ink-muted">
            Paste song lyrics above or run AI Transcribe to create timed captions.
          </p>
        ) : (
          <div className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
            {lines.map((line, idx) => {
              const isActive = activeLineId === line.id;
              return (
                <div
                  key={line.id}
                  onClick={() => onSelectLine(line)}
                  className={`cursor-pointer rounded-lg border p-2 transition-colors ${
                    isActive
                      ? 'border-accent bg-accent/12'
                      : 'border-hairline bg-canvas hover:border-hairline-strong'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1.5">
                    <span className="font-mono text-[9px] text-ink-muted">
                      #{idx + 1} · {formatDuration(line.startSec)} → {formatDuration(line.endSec)}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteLine(line.id);
                      }}
                      className="cursor-pointer rounded p-0.5 text-ink-muted hover:text-danger"
                      title="Delete line"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={line.text}
                    onClick={(e) => e.stopPropagation()}
                    onChange={(e) => onUpdateLine(line.id, { text: e.target.value })}
                    className="mt-1 w-full bg-transparent text-xs text-ink outline-none focus:text-accent"
                  />
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Export Quality */}
      <section className="space-y-2 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Export Quality
        </p>
        <div className="space-y-1.5">
          {LYRIC_QUALITIES.map((q) => {
            const active = qualityId === q.id;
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
    </>
  );
}