import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Button } from '../../components/ui/Button';
import { ExportOptionsModal } from '../../components/ui/ExportOptionsModal';
import { STUDIO_WALLPAPERS } from '../../lib/canvas/wallpapers';
import {
  computeAudioBandLevels,
  decodeMediaAudio,
  sliceAudioBuffer,
} from '../../lib/media/audioEngine';
import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes, formatDuration } from '../../lib/utils';
import {
  AUDIOGRAM_QUALITIES,
  AudiogramInspector,
  type AudiogramQualityId,
} from './AudiogramInspector';
import {
  buildBlurredCoverCache,
  renderAudiogramFrame,
  type WaveformStyle,
} from './waveformRenderer';

const URL_SCOPE = 'tool-audiogram';
const OUT_WIDTH = 1080;
const OUT_HEIGHT = 1920;
const PREVIEW_SCALE = 0.5;

export function AudiogramTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [audioName, setAudioName] = useState<string | null>(null);
  const [coverImage, setCoverImage] = useState<HTMLImageElement | null>(null);
  const [coverName, setCoverName] = useState<string | null>(null);

  const [trimStart, setTrimStart] = useState(0);
  const [clipDuration, setClipDuration] = useState(15);
  const [showLabel, setShowLabel] = useState('EPISODE 01 · ATELIER');
  const [episodeTitle, setEpisodeTitle] = useState('Designing Without Noise');
  const [subtitle, setSubtitle] = useState('Studio Sessions · Audio Clip');
  const [waveformStyle, setWaveformStyle] = useState<WaveformStyle>('mirrored');
  const [accentColor, setAccentColor] = useState('#FF4D00');
  const [barCount, setBarCount] = useState(40);
  const [sensitivity, setSensitivity] = useState(1.2);
  const [wallpaper, setWallpaper] = useState(STUDIO_WALLPAPERS[0]);
  const [ambientCoverBlur, setAmbientCoverBlur] = useState(true);
  const [qualityId, setQualityId] = useState<AudiogramQualityId>('1080p30');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [uiPlayheadSec, setUiPlayheadSec] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<AudioBufferSourceNode | null>(null);
  const playStartCtxTimeRef = useRef(0);
  const playOffsetRef = useRef(0);
  const playheadSecRef = useRef(0);
  const isPlayingRef = useRef(false);

  const qualitySpec =
    AUDIOGRAM_QUALITIES.find((q) => q.id === qualityId) ?? AUDIOGRAM_QUALITIES[0];
  const exportWidth = OUT_WIDTH * qualitySpec.scale;
  const exportHeight = OUT_HEIGHT * qualitySpec.scale;

  const blurredCoverCanvas = useMemo(
    () => (coverImage ? buildBlurredCoverCache(coverImage) : null),
    [coverImage],
  );

  const effectiveDuration = audioBuffer
    ? Math.max(1, Math.min(clipDuration, audioBuffer.duration - trimStart))
    : 15;

  const renderParamsRef = useRef({
    audioBuffer,
    trimStart,
    effectiveDuration,
    wallpaper,
    ambientCoverBlur,
    blurredCoverCanvas,
    coverImage,
    showLabel,
    episodeTitle,
    subtitle,
    waveformStyle,
    accentColor,
    barCount,
    sensitivity,
  });

  renderParamsRef.current = {
    audioBuffer,
    trimStart,
    effectiveDuration,
    wallpaper,
    ambientCoverBlur,
    blurredCoverCanvas,
    coverImage,
    showLabel,
    episodeTitle,
    subtitle,
    waveformStyle,
    accentColor,
    barCount,
    sensitivity,
  };

  useEffect(() => {
    setTelemetry({
      resolution: `${exportWidth}×${exportHeight}`,
      aspect: '9:16 REELS / TIKTOK',
      detail: audioBuffer ? `${effectiveDuration.toFixed(1)}s CLIP` : 'NO AUDIO',
    });
  }, [exportWidth, exportHeight, audioBuffer, effectiveDuration, setTelemetry]);

  const stopPlayback = useCallback(() => {
    if (isPlayingRef.current && audioCtxRef.current) {
      const current = Math.min(
        renderParamsRef.current.effectiveDuration,
        playOffsetRef.current + (audioCtxRef.current.currentTime - playStartCtxTimeRef.current),
      );
      playheadSecRef.current = current;
      setUiPlayheadSec(current);
    }

    isPlayingRef.current = false;
    setIsPlaying(false);

    if (sourceNodeRef.current) {
      try {
        sourceNodeRef.current.onended = null;
        sourceNodeRef.current.stop();
        sourceNodeRef.current.disconnect();
      } catch {
        // Ignore already stopped source
      }
      sourceNodeRef.current = null;
    }
  }, []);

  const startPlayback = useCallback(
    async (offsetWithinClip = playheadSecRef.current) => {
      const buf = renderParamsRef.current.audioBuffer;
      const dur = renderParamsRef.current.effectiveDuration;
      const start = renderParamsRef.current.trimStart;

      if (!buf) {
        pushToast('Upload an audio file first to preview playback', 'warning');
        return;
      }

      stopPlayback();

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }

      const source = ctx.createBufferSource();
      source.buffer = buf;
      source.connect(ctx.destination);

      const safeOffset = offsetWithinClip >= dur - 0.1 ? 0 : Math.max(0, offsetWithinClip);
      const remaining = Math.max(0.05, dur - safeOffset);

      playOffsetRef.current = safeOffset;
      playheadSecRef.current = safeOffset;
      playStartCtxTimeRef.current = ctx.currentTime;
      isPlayingRef.current = true;
      setIsPlaying(true);

      source.onended = () => {
        if (isPlayingRef.current) {
          isPlayingRef.current = false;
          setIsPlaying(false);
          playheadSecRef.current = 0;
          playOffsetRef.current = 0;
          setUiPlayheadSec(0);
        }
      };

      source.start(0, start + safeOffset, remaining);
      sourceNodeRef.current = source;
    },
    [stopPlayback, pushToast],
  );

  const handleTogglePlay = useCallback(() => {
    if (isPlayingRef.current) {
      stopPlayback();
    } else {
      void startPlayback(playheadSecRef.current);
    }
  }, [startPlayback, stopPlayback]);

  useEffect(() => {
    return () => {
      stopPlayback();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, [stopPlayback]);

  const handleAudioFile = useCallback(
    async (file: File) => {
      stopPlayback();
      try {
        pushToast(`Decoding ${file.name} locally…`, 'info');
        const decoded = await decodeMediaAudio(file);
        setAudioBuffer(decoded);
        setAudioName(file.name);
        setTrimStart(0);
        setClipDuration(Math.min(15, Math.max(1, Math.floor(decoded.duration))));
        playheadSecRef.current = 0;
        setUiPlayheadSec(0);
        pushToast(`Loaded ${file.name} (${formatDuration(decoded.duration)})`, 'success');
      } catch {
        pushToast(`Could not decode audio from ${file.name}`, 'error');
      }
    },
    [stopPlayback, pushToast],
  );

  const handleCoverFile = useCallback(
    (file: File) => {
      objectUrlRegistry.revokeScope(URL_SCOPE);
      const url = objectUrlRegistry.create(file, URL_SCOPE);
      const img = new Image();
      img.onload = () => {
        setCoverImage(img);
        setCoverName(file.name);
      };
      img.onerror = () => {
        objectUrlRegistry.revoke(url);
        pushToast(`Could not load cover art ${file.name}`, 'error');
      };
      img.src = url;
    },
    [pushToast],
  );

  useEffect(() => {
    let rafId = 0;
    let lastUiSyncMs = 0;

    const renderLoop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(renderLoop);
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const p = renderParamsRef.current;
      let currentTime = playheadSecRef.current;

      if (isPlayingRef.current && audioCtxRef.current) {
        currentTime = Math.min(
          p.effectiveDuration,
          playOffsetRef.current + (audioCtxRef.current.currentTime - playStartCtxTimeRef.current),
        );
        playheadSecRef.current = currentTime;

        if (nowMs - lastUiSyncMs > 100) {
          lastUiSyncMs = nowMs;
          setUiPlayheadSec(currentTime);
        }
      }

      let levels: number[];
      if (p.audioBuffer) {
        levels = computeAudioBandLevels(p.audioBuffer, p.trimStart + currentTime, p.barCount);
      } else {
        const t = nowMs / 1000;
        levels = Array.from({ length: p.barCount }, (_, i) => {
          const wave = Math.sin(t * 2.6 + i * 0.35) * 0.25 + 0.32;
          const env = 1 - Math.pow((i / (p.barCount - 1)) * 2 - 1, 2) * 0.4;
          return Math.max(0.08, wave * env);
        });
      }

      renderAudiogramFrame(ctx, {
        width: OUT_WIDTH,
        height: OUT_HEIGHT,
        scale: PREVIEW_SCALE,
        wallpaper: p.wallpaper,
        ambientCoverBlur: p.ambientCoverBlur,
        blurredCoverCanvas: p.blurredCoverCanvas,
        coverImage: p.coverImage,
        showLabel: p.showLabel,
        episodeTitle: p.episodeTitle,
        subtitle: p.subtitle,
        waveformStyle: p.waveformStyle,
        accentColor: p.accentColor,
        levels,
        sensitivity: p.sensitivity,
        currentTimeSec: currentTime,
        totalDurationSec: p.effectiveDuration,
      });
    };

    rafId = window.requestAnimationFrame(renderLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleExportMp4 = useCallback(async () => {
    if (!audioBuffer) {
      pushToast('Upload an audio file first to export an audiogram', 'warning');
      return;
    }

    stopPlayback();
    const controller = new AbortController();
    startExport(`Exporting ${qualitySpec.label} Audiogram`, 'Slicing audio segment…', () => {
      controller.abort();
    });

    try {
      const trimmedAudio = sliceAudioBuffer(
        audioBuffer,
        trimStart,
        trimStart + effectiveDuration,
      );

      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = exportWidth;
      exportCanvas.height = exportHeight;

      const mp4Blob = await encodeCanvasAnimationToMp4({
        canvas: exportCanvas,
        fps: qualitySpec.fps,
        durationSec: effectiveDuration,
        bitrate: qualitySpec.bitrate,
        audioBuffer: trimmedAudio,
        signal: controller.signal,
        onProgress: (pct, stage) => updateExport(pct, stage),
        renderFrame: (ctx, timeSec) => {
          const levels = computeAudioBandLevels(trimmedAudio, timeSec, barCount);
          renderAudiogramFrame(ctx, {
            width: OUT_WIDTH,
            height: OUT_HEIGHT,
            scale: qualitySpec.scale,
            wallpaper,
            ambientCoverBlur,
            blurredCoverCanvas,
            coverImage,
            showLabel,
            episodeTitle,
            subtitle,
            waveformStyle,
            accentColor,
            levels,
            sensitivity,
            currentTimeSec: timeSec,
            totalDurationSec: effectiveDuration,
          });
        },
      });

      const filename = `atelier-audiogram-${exportWidth}x${exportHeight}.mp4`;
      triggerBlobDownload(mp4Blob, filename);
      completeExport(`Saved ${filename} (${formatBytes(mp4Blob.size)})`);
      pushToast(`Exported ${exportWidth}×${exportHeight} Audiogram (${formatBytes(mp4Blob.size)})`, 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast('Audiogram export cancelled', 'warning');
      } else {
        const msg = err instanceof Error ? err.message : 'Audiogram export failed';
        failExport(msg);
        pushToast(msg, 'error');
      }
    }
  }, [
    audioBuffer,
    trimStart,
    effectiveDuration,
    barCount,
    wallpaper,
    ambientCoverBlur,
    blurredCoverCanvas,
    coverImage,
    showLabel,
    episodeTitle,
    subtitle,
    waveformStyle,
    accentColor,
    sensitivity,
    qualitySpec,
    exportWidth,
    exportHeight,
    stopPlayback,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: 'Export MP4',
      disabled: !audioBuffer,
      action: () => setExportDialogOpen(true),
    });
  }, [audioBuffer, registerExportAction]);

  return (
    <>
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden p-4 pb-20 sm:p-5 sm:pb-24">
        <div className="flex min-h-0 flex-1 items-center justify-center">
          <canvas
            ref={canvasRef}
            width={Math.round(OUT_WIDTH * PREVIEW_SCALE)}
            height={Math.round(OUT_HEIGHT * PREVIEW_SCALE)}
            className="max-h-full max-w-full rounded-2xl border border-hairline-strong shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
          />
        </div>

        <div className="studio-glass mt-3 flex w-full max-w-md shrink-0 items-center gap-3 rounded-xl border border-hairline px-3.5 py-2">
          <Button
            variant="primary"
            size="sm"
            disabled={!audioBuffer}
            onClick={handleTogglePlay}
            icon={
              isPlaying ? (
                <Pause className="h-3.5 w-3.5" />
              ) : (
                <Play className="h-3.5 w-3.5" />
              )
            }
          >
            {isPlaying ? 'Pause' : 'Preview'}
          </Button>

          <input
            type="range"
            min={0}
            max={effectiveDuration}
            step={0.1}
            value={uiPlayheadSec}
            disabled={!audioBuffer}
            onChange={(e) => {
              const val = Number(e.target.value);
              playheadSecRef.current = val;
              setUiPlayheadSec(val);
              if (isPlayingRef.current) {
                void startPlayback(val);
              }
            }}
            className="h-1.5 flex-1 cursor-pointer accent-accent"
          />

          <span className="font-mono text-[11px] text-ink-secondary">
            {formatDuration(uiPlayheadSec)} / {formatDuration(effectiveDuration)}
          </span>

          <Button
            variant="ghost"
            size="sm"
            disabled={!audioBuffer}
            onClick={() => {
              stopPlayback();
              playheadSecRef.current = 0;
              setUiPlayheadSec(0);
            }}
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            aria-label="Rewind"
          />
        </div>
      </div>

      <InspectorPanel title="Audiogram Inspector">
        <AudiogramInspector
          audioName={audioName}
          audioDuration={audioBuffer?.duration ?? 0}
          coverName={coverName}
          trimStart={trimStart}
          clipDuration={clipDuration}
          showLabel={showLabel}
          episodeTitle={episodeTitle}
          subtitle={subtitle}
          waveformStyle={waveformStyle}
          accentColor={accentColor}
          barCount={barCount}
          sensitivity={sensitivity}
          wallpaper={wallpaper}
          ambientCoverBlur={ambientCoverBlur}
          onAudioFile={(file) => void handleAudioFile(file)}
          onClearAudio={() => {
            stopPlayback();
            setAudioBuffer(null);
            setAudioName(null);
            playheadSecRef.current = 0;
            setUiPlayheadSec(0);
          }}
          onCoverFile={handleCoverFile}
          onClearCover={() => {
            objectUrlRegistry.revokeScope(URL_SCOPE);
            setCoverImage(null);
            setCoverName(null);
          }}
          onTrimStartChange={(v) => {
            stopPlayback();
            setTrimStart(v);
            playheadSecRef.current = 0;
            setUiPlayheadSec(0);
          }}
          onClipDurationChange={(v) => {
            stopPlayback();
            setClipDuration(v);
            playheadSecRef.current = 0;
            setUiPlayheadSec(0);
          }}
          onShowLabelChange={setShowLabel}
          onEpisodeTitleChange={setEpisodeTitle}
          onSubtitleChange={setSubtitle}
          onWaveformStyleChange={setWaveformStyle}
          onAccentColorChange={setAccentColor}
          onBarCountChange={setBarCount}
          onSensitivityChange={setSensitivity}
          onWallpaperChange={setWallpaper}
          onAmbientCoverBlurChange={setAmbientCoverBlur}
        />
      </InspectorPanel>

      <ExportOptionsModal
        open={exportDialogOpen}
        title="Export Audiogram MP4"
        subtitle={`${exportWidth}×${exportHeight} · ${effectiveDuration.toFixed(1)}s clip`}
        sectionLabel="Export Quality"
        options={AUDIOGRAM_QUALITIES.map((q) => ({
          id: q.id,
          label: q.label,
          spec: q.spec,
        }))}
        selectedId={qualityId}
        onSelect={(id) => setQualityId(id as AudiogramQualityId)}
        primaryLabel={`Export ${qualitySpec.label}`}
        onConfirm={() => void handleExportMp4()}
        onClose={() => setExportDialogOpen(false)}
      />
    </>
  );
}