import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, Pause, Play, RotateCcw, Scissors } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Dropzone } from '../../components/ui/Dropzone';
import { Button } from '../../components/ui/Button';
import { ExportOptionsModal } from '../../components/ui/ExportOptionsModal';
import {
  concatAudioSegments,
  decodeMediaAudio,
  detectSpeechSegments,
  extractWaveformPeaks,
} from '../../lib/media/audioEngine';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes, formatDuration } from '../../lib/utils';
import { WaveformTimeline } from './WaveformTimeline';
import { DEAD_AIR_MEDIA_ACCEPT, SilenceCutterInspector } from './SilenceCutterInspector';
import {
  SILENCE_EXPORT_FORMATS,
  buildCmx3600EdlBlob,
  buildPremiereXmlBlob,
  encodeAudioBufferToWavBlob,
  exportTrimmedAudioM4a,
  exportTrimmedVideo,
  type SilenceExportFormatId,
} from './silenceExporter';

const URL_SCOPE = 'tool-silence-cutter';

function isAudioOnlyFile(file: File): boolean {
  if (file.type.startsWith('audio/')) return true;
  if (file.type.startsWith('video/')) return false;
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  return ['opus', 'ogg', 'oga', 'mp3', 'wav', 'm4a', 'aac', 'flac'].includes(ext);
}

export function SilenceCutterTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  const [mediaFile, setMediaFile] = useState<File | null>(null);
  const [mediaUrl, setMediaUrl] = useState<string | null>(null);
  const [isAudioOnly, setIsAudioOnly] = useState(false);
  const [videoSize, setVideoSize] = useState({ width: 1920, height: 1080 });
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);

  const [thresholdDb, setThresholdDb] = useState(-34);
  const [minSilenceMs, setMinSilenceMs] = useState(450);
  const [paddingMs, setPaddingMs] = useState(100);
  const [autoSkipPreview, setAutoSkipPreview] = useState(true);
  const [exportFormat, setExportFormat] = useState<SilenceExportFormatId>('mp4');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioSourceRef = useRef<AudioBufferSourceNode | null>(null);
  const audioPlayStartCtxRef = useRef(0);
  const audioPlayOffsetSecRef = useRef(0);
  const audioPlayingRef = useRef(false);

  const availableFormats = isAudioOnly
    ? SILENCE_EXPORT_FORMATS.filter((f) => f.kind === 'audio')
    : SILENCE_EXPORT_FORMATS;

  const effectiveFormat: SilenceExportFormatId =
    isAudioOnly && exportFormat !== 'wav' && exportFormat !== 'm4a' ? 'wav' : exportFormat;
  const activeFormatSpec =
    SILENCE_EXPORT_FORMATS.find((f) => f.id === effectiveFormat) ?? SILENCE_EXPORT_FORMATS[0];

  const analysis = useMemo(() => {
    if (!audioBuffer) return null;
    return detectSpeechSegments(audioBuffer, {
      thresholdDb,
      minSilenceMs,
      paddingMs,
    });
  }, [audioBuffer, thresholdDb, minSilenceMs, paddingMs]);

  const stopWebAudioPlayback = useCallback(() => {
    audioPlayingRef.current = false;
    if (audioSourceRef.current) {
      try {
        audioSourceRef.current.onended = null;
        audioSourceRef.current.stop();
        audioSourceRef.current.disconnect();
      } catch {
        // Ignore already-stopped source
      }
      audioSourceRef.current = null;
    }
  }, []);

  const startWebAudioAt = useCallback(
    (offsetSec: number) => {
      if (!audioBuffer) return;
      stopWebAudioPlayback();

      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!audioCtxRef.current || audioCtxRef.current.state === 'closed') {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }

      const clamped = Math.max(0, Math.min(audioBuffer.duration - 0.01, offsetSec));
      const src = ctx.createBufferSource();
      src.buffer = audioBuffer;
      src.connect(ctx.destination);
      src.onended = () => {
        if (audioSourceRef.current === src) {
          audioPlayingRef.current = false;
          audioSourceRef.current = null;
          setIsPlaying(false);
        }
      };

      audioSourceRef.current = src;
      audioPlayStartCtxRef.current = ctx.currentTime;
      audioPlayOffsetSecRef.current = clamped;
      audioPlayingRef.current = true;
      src.start(0, clamped);
      setIsPlaying(true);
    },
    [audioBuffer, stopWebAudioPlayback],
  );

  useEffect(() => {
    return () => {
      stopWebAudioPlayback();
      if (audioCtxRef.current && audioCtxRef.current.state !== 'closed') {
        void audioCtxRef.current.close();
      }
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, [stopWebAudioPlayback]);

  useEffect(() => {
    setTelemetry({
      resolution: !mediaFile
        ? 'NO MEDIA'
        : isAudioOnly
          ? 'AUDIO ONLY'
          : `${videoSize.width}×${videoSize.height}`,
      aspect: analysis ? `${analysis.silenceSegments.length} CUTS` : 'DEAD AIR',
      detail: analysis ? `-${analysis.savedSeconds.toFixed(1)}s SAVED` : 'LOCAL AUDIO',
    });
  }, [mediaFile, isAudioOnly, videoSize, analysis, setTelemetry]);

  const handleUploadMedia = useCallback(
    async (file: File) => {
      stopWebAudioPlayback();
      if (videoRef.current) {
        videoRef.current.pause();
      }
      objectUrlRegistry.revokeScope(URL_SCOPE);

      const audioOnly = isAudioOnlyFile(file);
      const url = objectUrlRegistry.create(file, URL_SCOPE);
      setMediaFile(file);
      setMediaUrl(url);
      setIsAudioOnly(audioOnly);
      setExportFormat(audioOnly ? 'wav' : 'mp4');
      setIsPlaying(false);
      setCurrentTimeSec(0);
      audioPlayOffsetSecRef.current = 0;

      try {
        pushToast(`Analyzing waveform of ${file.name}…`, 'info');
        const decoded = await decodeMediaAudio(file);
        setAudioBuffer(decoded);
        setPeaks(extractWaveformPeaks(decoded, 180));
        pushToast(`Waveform analyzed (${formatDuration(decoded.duration)})`, 'success');
      } catch (err) {
        setAudioBuffer(null);
        setPeaks([]);
        pushToast(
          err instanceof Error ? err.message : 'No decodable audio track found in this file',
          'error',
        );
      }
    },
    [stopWebAudioPlayback, pushToast],
  );

  const handleClearMedia = useCallback(() => {
    stopWebAudioPlayback();
    if (videoRef.current) {
      videoRef.current.pause();
    }
    objectUrlRegistry.revokeScope(URL_SCOPE);
    setMediaFile(null);
    setMediaUrl(null);
    setIsAudioOnly(false);
    setAudioBuffer(null);
    setPeaks([]);
    setIsPlaying(false);
    setCurrentTimeSec(0);
    audioPlayOffsetSecRef.current = 0;
  }, [stopWebAudioPlayback]);

  // Live auto-skip monitor for both Video and Audio-Only playback
  useEffect(() => {
    if (!mediaUrl) return;
    let rafId = 0;

    const monitor = () => {
      rafId = window.requestAnimationFrame(monitor);

      if (isAudioOnly) {
        if (!audioPlayingRef.current || !audioCtxRef.current || !audioBuffer) return;
        const elapsed = audioCtxRef.current.currentTime - audioPlayStartCtxRef.current;
        const t = Math.min(audioBuffer.duration, audioPlayOffsetSecRef.current + elapsed);
        setCurrentTimeSec(t);

        if (autoSkipPreview && analysis) {
          for (const silence of analysis.silenceSegments) {
            if (t >= silence.start && t < silence.end - 0.04) {
              if (silence.end >= audioBuffer.duration - 0.05) {
                stopWebAudioPlayback();
                setIsPlaying(false);
                setCurrentTimeSec(audioBuffer.duration);
              } else {
                startWebAudioAt(silence.end);
              }
              break;
            }
          }
        }
        return;
      }

      const video = videoRef.current;
      if (!video) return;

      const t = video.currentTime;
      setCurrentTimeSec(t);

      if (autoSkipPreview && !video.paused && analysis) {
        for (const silence of analysis.silenceSegments) {
          if (t >= silence.start && t < silence.end - 0.04) {
            video.currentTime = Math.min(video.duration || silence.end, silence.end);
            break;
          }
        }
      }
    };

    rafId = window.requestAnimationFrame(monitor);
    return () => window.cancelAnimationFrame(rafId);
  }, [
    mediaUrl,
    isAudioOnly,
    audioBuffer,
    autoSkipPreview,
    analysis,
    startWebAudioAt,
    stopWebAudioPlayback,
  ]);

  const handleTogglePlay = useCallback(() => {
    if (isAudioOnly) {
      if (!audioBuffer) return;
      if (audioPlayingRef.current) {
        if (audioCtxRef.current) {
          const elapsed = audioCtxRef.current.currentTime - audioPlayStartCtxRef.current;
          audioPlayOffsetSecRef.current = Math.min(
            audioBuffer.duration,
            audioPlayOffsetSecRef.current + elapsed,
          );
          setCurrentTimeSec(audioPlayOffsetSecRef.current);
        }
        stopWebAudioPlayback();
        setIsPlaying(false);
      } else {
        const startPos =
          currentTimeSec >= audioBuffer.duration - 0.08 ? 0 : currentTimeSec;
        startWebAudioAt(startPos);
      }
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [isAudioOnly, audioBuffer, currentTimeSec, startWebAudioAt, stopWebAudioPlayback]);

  const handleSeek = useCallback(
    (sec: number) => {
      if (isAudioOnly) {
        audioPlayOffsetSecRef.current = sec;
        setCurrentTimeSec(sec);
        if (audioPlayingRef.current) {
          startWebAudioAt(sec);
        }
        return;
      }
      if (videoRef.current) {
        videoRef.current.currentTime = sec;
        setCurrentTimeSec(sec);
      }
    },
    [isAudioOnly, startWebAudioAt],
  );

  const handleExportXml = useCallback(() => {
    if (!mediaFile || !analysis) return;
    const blob = buildPremiereXmlBlob({
      sourceFilename: mediaFile.name,
      width: videoSize.width,
      height: videoSize.height,
      sourceDurationSec: analysis.originalDuration,
      keepSegments: analysis.keepSegments,
      fps: 30,
    });
    const base = mediaFile.name.replace(/\.[^.]+$/, '');
    triggerBlobDownload(blob, `${base}-no-dead-air.xml`);
    pushToast('Exported Premiere Pro / DaVinci Resolve XML timeline', 'success');
  }, [mediaFile, videoSize, analysis, pushToast]);

  const handleExportEdl = useCallback(() => {
    if (!mediaFile || !analysis) return;
    const blob = buildCmx3600EdlBlob({
      sourceFilename: mediaFile.name,
      keepSegments: analysis.keepSegments,
      isAudioOnly,
      fps: 30,
    });
    const base = mediaFile.name.replace(/\.[^.]+$/, '');
    triggerBlobDownload(blob, `${base}-no-dead-air.edl`);
    pushToast('Exported CMX 3600 EDL cut list (Resolve / Avid / Premiere)', 'success');
  }, [mediaFile, analysis, isAudioOnly, pushToast]);

  const handleExportPrimary = useCallback(async () => {
    if (!mediaUrl || !audioBuffer || !analysis || !mediaFile) return;

    stopWebAudioPlayback();
    videoRef.current?.pause();
    setIsPlaying(false);

    const base = mediaFile.name.replace(/\.[^.]+$/, '');

    if (effectiveFormat === 'wav') {
      try {
        const trimmedBuffer = concatAudioSegments(audioBuffer, analysis.keepSegments);
        const wavBlob = encodeAudioBufferToWavBlob(trimmedBuffer);
        const filename = `${base}-trimmed.wav`;
        triggerBlobDownload(wavBlob, filename);
        pushToast(`Saved trimmed WAV (${formatBytes(wavBlob.size)})`, 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Trimmed WAV export failed', 'error');
      }
      return;
    }

    if (effectiveFormat === 'm4a') {
      startExport('Exporting Trimmed M4A Audio', 'Encoding AAC 192 kbps…');
      try {
        const m4aBlob = await exportTrimmedAudioM4a({
          audioBuffer,
          keepSegments: analysis.keepSegments,
          onProgress: (pct, stage) => updateExport(pct, stage),
        });
        const filename = `${base}-trimmed.m4a`;
        triggerBlobDownload(m4aBlob, filename);
        completeExport(`Saved ${filename} (${formatBytes(m4aBlob.size)})`);
        pushToast(`Saved trimmed M4A (${formatBytes(m4aBlob.size)})`, 'success');
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Trimmed M4A export failed';
        failExport(msg);
        pushToast(msg, 'error');
      }
      return;
    }

    const fmtLabel = activeFormatSpec.label;
    const controller = new AbortController();
    startExport(`Exporting Trimmed ${fmtLabel} (No Dead Air)`, 'Preparing local encoder…', () => {
      controller.abort();
    });

    try {
      const videoBlob = await exportTrimmedVideo({
        videoUrl: mediaUrl,
        audioBuffer,
        keepSegments: analysis.keepSegments,
        format: effectiveFormat,
        fps: 30,
        signal: controller.signal,
        onProgress: (pct, stage) => updateExport(pct, stage),
      });

      const filename = `${base}-trimmed.${activeFormatSpec.ext}`;
      triggerBlobDownload(videoBlob, filename);
      completeExport(`Saved ${filename} (${formatBytes(videoBlob.size)})`);
      pushToast(`Saved trimmed ${fmtLabel} (${formatBytes(videoBlob.size)})`, 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast(`Trimmed ${fmtLabel} export cancelled`, 'warning');
      } else {
        const msg = err instanceof Error ? err.message : `Trimmed ${fmtLabel} export failed`;
        failExport(msg);
        pushToast(msg, 'error');
      }
    }
  }, [
    mediaUrl,
    audioBuffer,
    analysis,
    mediaFile,
    effectiveFormat,
    activeFormatSpec,
    stopWebAudioPlayback,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: 'Export',
      disabled: !analysis,
      action: () => setExportDialogOpen(true),
    });
  }, [analysis, registerExportAction]);

  return (
    <>
      <div className="relative flex min-h-0 min-w-0 flex-1 flex-col items-center justify-center overflow-hidden p-4 pb-20 sm:p-5 sm:pb-24">
        {!mediaUrl ? (
          <div className="w-full max-w-lg space-y-5">
            <div className="text-center">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
                Web Audio RMS Silence Detection
              </span>
              <h1 className="mt-1 font-serif text-4xl text-ink">Remove Dead Air Instantly</h1>
              <p className="mt-1.5 text-xs text-ink-secondary">
                Drop any talking-head video, podcast, or WhatsApp voice note to cut pauses and
                export clean MP4, MOV, WebM, MKV, WAV, M4A, XML, or CMX 3600 EDL.
              </p>
            </div>
            <Dropzone
              accept={DEAD_AIR_MEDIA_ACCEPT}
              title="Drop video, audio, or WhatsApp voice note"
              subtitle="MP4, MOV, MP3, M4A, WAV, .OPUS · Zero uploads"
              onFiles={(files) => files[0] && void handleUploadMedia(files[0])}
            />
          </div>
        ) : (
          <div className="flex w-full max-w-4xl flex-col gap-3 sm:gap-4">
            {isAudioOnly ? (
              <div className="mx-auto flex w-full max-w-xl items-center gap-4 rounded-2xl border border-hairline bg-surface/95 p-5 shadow-xl">
                <div
                  className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-hairline bg-elevated text-accent ${
                    isPlaying ? 'animate-pulse' : ''
                  }`}
                >
                  <AudioLines className="h-6 w-6" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
                    Audio Voice Track
                  </p>
                  <h2 className="mt-0.5 truncate text-sm font-semibold text-ink">
                    {mediaFile?.name}
                  </h2>
                  {audioBuffer && (
                    <p className="mt-1 font-mono text-[11px] text-ink-muted">
                      {(audioBuffer.sampleRate / 1000).toFixed(1)} kHz ·{' '}
                      {audioBuffer.numberOfChannels === 1 ? 'Mono' : 'Stereo'} ·{' '}
                      {formatDuration(audioBuffer.duration)}
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <video
                  ref={videoRef}
                  src={mediaUrl}
                  playsInline
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    setVideoSize({
                      width: v.videoWidth || 1920,
                      height: v.videoHeight || 1080,
                    });
                  }}
                  onEnded={() => setIsPlaying(false)}
                  className="max-h-[42vh] rounded-2xl border border-hairline-strong bg-black shadow-2xl"
                />
              </div>
            )}

            {/* Transport & Quick Actions */}
            <div className="studio-glass flex flex-wrap items-center justify-between gap-2 rounded-xl border border-hairline px-3.5 py-2">
              <div className="flex items-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={handleTogglePlay}
                  icon={isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                >
                  {isPlaying ? 'Pause' : 'Play'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleSeek(0)}
                  icon={<RotateCcw className="h-3.5 w-3.5" />}
                />
                <span className="font-mono text-xs text-ink-secondary">
                  {formatDuration(currentTimeSec)} /{' '}
                  {formatDuration(analysis?.originalDuration ?? 0)}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-1 font-mono text-[10px] ${
                    autoSkipPreview
                      ? 'border-accent/40 bg-accent/15 text-accent'
                      : 'border-hairline bg-canvas text-ink-muted'
                  }`}
                >
                  {autoSkipPreview ? 'AUTO-SKIP LIVE' : 'RAW PLAYBACK'}
                </span>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!analysis}
                  onClick={() => setExportDialogOpen(true)}
                  icon={<Scissors className="h-3.5 w-3.5" />}
                >
                  Export
                </Button>
              </div>
            </div>

            {analysis && (
              <WaveformTimeline
                peaks={peaks}
                durationSec={analysis.originalDuration}
                currentTimeSec={currentTimeSec}
                silenceSegments={analysis.silenceSegments}
                onSeek={handleSeek}
              />
            )}
          </div>
        )}
      </div>

      <InspectorPanel title="Dead Air Cutter">
        <SilenceCutterInspector
          fileName={mediaFile?.name ?? null}
          isAudioOnly={isAudioOnly}
          thresholdDb={thresholdDb}
          minSilenceMs={minSilenceMs}
          paddingMs={paddingMs}
          autoSkipPreview={autoSkipPreview}
          analysis={analysis}
          onUploadMedia={(file) => void handleUploadMedia(file)}
          onClearMedia={handleClearMedia}
          onThresholdDbChange={setThresholdDb}
          onMinSilenceMsChange={setMinSilenceMs}
          onPaddingMsChange={setPaddingMs}
          onAutoSkipPreviewChange={setAutoSkipPreview}
        />
      </InspectorPanel>

      <ExportOptionsModal
        open={exportDialogOpen}
        title="Export Trimmed Media"
        subtitle={
          analysis
            ? `${formatDuration(analysis.trimmedDuration)} trimmed · ${analysis.silenceSegments.length} cuts removed`
            : undefined
        }
        sectionLabel="Output Format"
        options={availableFormats.map((f) => ({
          id: f.id,
          label: `.${f.label}`,
          spec: f.hint,
          badge: f.kind,
        }))}
        selectedId={effectiveFormat}
        onSelect={(id) => setExportFormat(id as SilenceExportFormatId)}
        primaryLabel={`Export ${activeFormatSpec.label}`}
        onConfirm={() => void handleExportPrimary()}
        secondaryActions={[
          { label: 'Premiere / Resolve XML', onClick: handleExportXml },
          { label: 'CMX 3600 EDL', onClick: handleExportEdl },
        ]}
        onClose={() => setExportDialogOpen(false)}
      />
    </>
  );
}