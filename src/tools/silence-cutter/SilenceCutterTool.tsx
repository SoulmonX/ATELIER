import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileCode2, Pause, Play, RotateCcw, Scissors } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Dropzone } from '../../components/ui/Dropzone';
import { Button } from '../../components/ui/Button';
import {
  decodeMediaAudio,
  detectSpeechSegments,
  extractWaveformPeaks,
} from '../../lib/media/audioEngine';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes, formatDuration } from '../../lib/utils';
import { WaveformTimeline } from './WaveformTimeline';
import { SilenceCutterInspector } from './SilenceCutterInspector';
import { buildPremiereXmlBlob, exportTrimmedMp4 } from './silenceExporter';

const URL_SCOPE = 'tool-silence-cutter';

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

  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoSize, setVideoSize] = useState({ width: 1920, height: 1080 });
  const [audioBuffer, setAudioBuffer] = useState<AudioBuffer | null>(null);
  const [peaks, setPeaks] = useState<number[]>([]);

  const [thresholdDb, setThresholdDb] = useState(-34);
  const [minSilenceMs, setMinSilenceMs] = useState(450);
  const [paddingMs, setPaddingMs] = useState(100);
  const [autoSkipPreview, setAutoSkipPreview] = useState(true);

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTimeSec, setCurrentTimeSec] = useState(0);

  const videoRef = useRef<HTMLVideoElement | null>(null);

  const analysis = useMemo(() => {
    if (!audioBuffer) return null;
    return detectSpeechSegments(audioBuffer, {
      thresholdDb,
      minSilenceMs,
      paddingMs,
    });
  }, [audioBuffer, thresholdDb, minSilenceMs, paddingMs]);

  useEffect(() => {
    return () => {
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, []);

  useEffect(() => {
    setTelemetry({
      resolution: videoFile ? `${videoSize.width}×${videoSize.height}` : 'NO VIDEO',
      aspect: analysis ? `${analysis.silenceSegments.length} CUTS` : 'DEAD AIR',
      detail: analysis ? `-${analysis.savedSeconds.toFixed(1)}s SAVED` : 'LOCAL AUDIO',
    });
  }, [videoFile, videoSize, analysis, setTelemetry]);

  const handleUploadVideo = useCallback(
    async (file: File) => {
      objectUrlRegistry.revokeScope(URL_SCOPE);
      const url = objectUrlRegistry.create(file, URL_SCOPE);
      setVideoFile(file);
      setVideoUrl(url);
      setIsPlaying(false);
      setCurrentTimeSec(0);

      try {
        pushToast(`Analyzing audio waveform of ${file.name}…`, 'info');
        const decoded = await decodeMediaAudio(file);
        setAudioBuffer(decoded);
        setPeaks(extractWaveformPeaks(decoded, 180));
        pushToast(`Waveform analyzed (${formatDuration(decoded.duration)})`, 'success');
      } catch {
        setAudioBuffer(null);
        setPeaks([]);
        pushToast('No decodable audio track found in this video', 'error');
      }
    },
    [pushToast],
  );

  const handleClearVideo = useCallback(() => {
    if (videoRef.current) {
      videoRef.current.pause();
    }
    objectUrlRegistry.revokeScope(URL_SCOPE);
    setVideoFile(null);
    setVideoUrl(null);
    setAudioBuffer(null);
    setPeaks([]);
    setIsPlaying(false);
    setCurrentTimeSec(0);
  }, []);

  // Live auto-skip monitor while playing preview
  useEffect(() => {
    if (!videoUrl) return;
    let rafId = 0;

    const monitor = () => {
      rafId = window.requestAnimationFrame(monitor);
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
  }, [videoUrl, autoSkipPreview, analysis]);

  const handleTogglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {});
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, []);

  const handleExportXml = useCallback(() => {
    if (!videoFile || !analysis) return;
    const blob = buildPremiereXmlBlob({
      sourceFilename: videoFile.name,
      width: videoSize.width,
      height: videoSize.height,
      sourceDurationSec: analysis.originalDuration,
      keepSegments: analysis.keepSegments,
      fps: 30,
    });
    const base = videoFile.name.replace(/\.[^.]+$/, '');
    triggerBlobDownload(blob, `${base}-no-dead-air.xml`);
    pushToast('Exported Premiere Pro / DaVinci Resolve XML timeline', 'success');
  }, [videoFile, videoSize, analysis, pushToast]);

  const handleExportMp4 = useCallback(async () => {
    if (!videoUrl || !audioBuffer || !analysis || !videoFile) return;

    videoRef.current?.pause();
    setIsPlaying(false);

    const controller = new AbortController();
    startExport('Exporting Trimmed Video (No Dead Air)', 'Preparing local encoder…', () => {
      controller.abort();
    });

    try {
      const mp4Blob = await exportTrimmedMp4({
        videoUrl,
        audioBuffer,
        keepSegments: analysis.keepSegments,
        fps: 30,
        signal: controller.signal,
        onProgress: (pct, stage) => updateExport(pct, stage),
      });

      const base = videoFile.name.replace(/\.[^.]+$/, '');
      const filename = `${base}-trimmed.mp4`;
      triggerBlobDownload(mp4Blob, filename);
      completeExport(`Saved ${filename} (${formatBytes(mp4Blob.size)})`);
      pushToast(`Saved trimmed MP4 (${formatBytes(mp4Blob.size)})`, 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast('Trimmed MP4 export cancelled', 'warning');
      } else {
        const msg = err instanceof Error ? err.message : 'Trimmed MP4 export failed';
        failExport(msg);
        pushToast(msg, 'error');
      }
    }
  }, [
    videoUrl,
    audioBuffer,
    analysis,
    videoFile,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: 'Export Trimmed MP4',
      disabled: !analysis,
      action: () => {
        void handleExportMp4();
      },
    });
  }, [analysis, registerExportAction, handleExportMp4]);

  return (
    <>
      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-hidden p-5 pb-24">
        {!videoUrl ? (
          <div className="w-full max-w-lg space-y-5">
            <div className="text-center">
              <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
                Web Audio RMS Silence Detection
              </span>
              <h1 className="mt-1 font-serif text-4xl text-ink">Remove Dead Air Instantly</h1>
              <p className="mt-1.5 text-xs text-ink-secondary">
                Drop any talking-head video to automatically detect pauses, preview live jump-cuts,
                and export a clean MP4 or Premiere/DaVinci XML timeline.
              </p>
            </div>
            <Dropzone
              accept="video/*"
              title="Drop your talking-head video"
              subtitle="MP4, MOV, WEBM · Zero uploads"
              onFiles={(files) => files[0] && void handleUploadVideo(files[0])}
            />
          </div>
        ) : (
          <div className="flex w-full max-w-4xl flex-col gap-4">
            {/* Video Preview */}
            <div className="flex justify-center">
              <video
                ref={videoRef}
                src={videoUrl}
                playsInline
                onLoadedMetadata={(e) => {
                  const v = e.currentTarget;
                  setVideoSize({
                    width: v.videoWidth || 1920,
                    height: v.videoHeight || 1080,
                  });
                }}
                onEnded={() => setIsPlaying(false)}
                className="max-h-[44vh] rounded-2xl border border-hairline-strong bg-black shadow-2xl"
              />
            </div>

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
                  onClick={() => {
                    if (videoRef.current) {
                      videoRef.current.currentTime = 0;
                      setCurrentTimeSec(0);
                    }
                  }}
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
                  variant="secondary"
                  size="sm"
                  disabled={!analysis}
                  onClick={handleExportXml}
                  icon={<FileCode2 className="h-3.5 w-3.5" />}
                >
                  XML
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  disabled={!analysis}
                  onClick={() => void handleExportMp4()}
                  icon={<Scissors className="h-3.5 w-3.5" />}
                >
                  Export MP4
                </Button>
              </div>
            </div>

            {/* Interactive Waveform Timeline */}
            {analysis && (
              <WaveformTimeline
                peaks={peaks}
                durationSec={analysis.originalDuration}
                currentTimeSec={currentTimeSec}
                silenceSegments={analysis.silenceSegments}
                onSeek={(sec) => {
                  if (videoRef.current) {
                    videoRef.current.currentTime = sec;
                    setCurrentTimeSec(sec);
                  }
                }}
              />
            )}
          </div>
        )}
      </div>

      <InspectorPanel title="Dead Air Cutter">
        <SilenceCutterInspector
          fileName={videoFile?.name ?? null}
          thresholdDb={thresholdDb}
          minSilenceMs={minSilenceMs}
          paddingMs={paddingMs}
          autoSkipPreview={autoSkipPreview}
          analysis={analysis}
          onUploadVideo={(file) => void handleUploadVideo(file)}
          onClearVideo={handleClearVideo}
          onThresholdDbChange={setThresholdDb}
          onMinSilenceMsChange={setMinSilenceMs}
          onPaddingMsChange={setPaddingMs}
          onAutoSkipPreviewChange={setAutoSkipPreview}
          onExportMp4={() => void handleExportMp4()}
          onExportXml={handleExportXml}
        />
      </InspectorPanel>
    </>
  );
}