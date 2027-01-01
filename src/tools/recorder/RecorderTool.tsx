import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react';
import { CircleDot, Download, Monitor, RotateCcw, Square, Trash2 } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Button } from '../../components/ui/Button';
import { STUDIO_WALLPAPERS, drawWallpaper } from '../../lib/canvas/wallpapers';
import { drawRoundedRectPath } from '../../lib/canvas/drawRoundedMedia';
import {
  createRealtimeCanvasRecorder,
  type RealtimeCanvasRecorder,
} from '../../lib/media/mp4Encoder';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes, formatDuration } from '../../lib/utils';
import {
  RECORDER_QUALITIES,
  RecorderInspector,
  type RecorderAspect,
  type RecorderQuality,
} from './RecorderInspector';
import {
  createInitialZoomState,
  resetZoomCamera,
  stepZoomCamera,
  toggleZoomAtPoint,
} from './zoomEngine';

const URL_SCOPE = 'tool-recorder';

function getRecorderDimensions(aspect: RecorderAspect, scale: 1 | 2): { width: number; height: number } {
  if (aspect === '16:9') return { width: 1920 * scale, height: 1080 * scale };
  if (aspect === '9:16') return { width: 1080 * scale, height: 1920 * scale };
  return { width: 1080 * scale, height: 1080 * scale };
}

export function RecorderTool() {
  const { setTelemetry, registerExportAction, pushToast } = useStudioStore();

  const [aspect, setAspect] = useState<RecorderAspect>('16:9');
  const [quality, setQuality] = useState<RecorderQuality>('1080p30');
  const [wallpaper, setWallpaper] = useState(STUDIO_WALLPAPERS[0]);
  const [paddingPct, setPaddingPct] = useState(10);
  const [cornerRadius, setCornerRadius] = useState(20);
  const [shadowBlur, setShadowBlur] = useState(48);
  const [showWindowChrome, setShowWindowChrome] = useState(true);
  const [zoomDepth, setZoomDepth] = useState(1.9);
  const [zoomSpeed, setZoomSpeed] = useState(7);
  const [showClickRipple, setShowClickRipple] = useState(true);

  const [hasStream, setHasStream] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [recordedClip, setRecordedClip] = useState<{ blob: Blob; url: string } | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const zoomStateRef = useRef(createInitialZoomState());
  const recorderRef = useRef<RealtimeCanvasRecorder | null>(null);
  const isRecordingRef = useRef(false);
  const recStartMsRef = useRef(0);
  const lastFrameCaptureMsRef = useRef(0);
  const lastTimestampSecRef = useRef(-1);
  const isCapturingFrameRef = useRef(false);

  const qualitySpec = RECORDER_QUALITIES.find((q) => q.id === quality) ?? RECORDER_QUALITIES[0];
  const { width: canvasWidth, height: canvasHeight } = getRecorderDimensions(
    aspect,
    qualitySpec.scale,
  );

  // Sync live parameters into a ref so the 60fps render loop never restarts
  const settingsRef = useRef({
    wallpaper,
    paddingPct,
    cornerRadius,
    shadowBlur,
    showWindowChrome,
    zoomSpeed,
    showClickRipple,
    fps: qualitySpec.fps,
    scale: qualitySpec.scale,
  });
  settingsRef.current = {
    wallpaper,
    paddingPct,
    cornerRadius,
    shadowBlur,
    showWindowChrome,
    zoomSpeed,
    showClickRipple,
    fps: qualitySpec.fps,
    scale: qualitySpec.scale,
  };

  useEffect(() => {
    setTelemetry({
      resolution: `${canvasWidth}×${canvasHeight}`,
      aspect: `${aspect} · ${qualitySpec.fps}FPS`,
      detail: isRecording ? `REC ${formatDuration(elapsedSec)}` : hasStream ? 'LIVE' : 'IDLE',
    });
  }, [canvasWidth, canvasHeight, aspect, qualitySpec.fps, isRecording, elapsedSec, hasStream, setTelemetry]);

  const stopRecording = useCallback(async () => {
    if (!isRecordingRef.current || !recorderRef.current) return;
    isRecordingRef.current = false;
    setIsRecording(false);

    const activeRecorder = recorderRef.current;
    recorderRef.current = null;

    try {
      const mp4Blob = await activeRecorder.stop();
      objectUrlRegistry.revokeScope(URL_SCOPE);
      const url = objectUrlRegistry.create(mp4Blob, URL_SCOPE);
      setRecordedClip({ blob: mp4Blob, url });
      pushToast(`Recording saved locally (${formatBytes(mp4Blob.size)})`, 'success');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Failed to finalize recording', 'error');
    }
  }, [pushToast]);

  const stopShare = useCallback(() => {
    if (isRecordingRef.current) {
      void stopRecording();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setHasStream(false);
    resetZoomCamera(zoomStateRef.current);
  }, [stopRecording]);

  const startShare = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          frameRate: { ideal: 60 },
        },
        audio: false,
      });

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener('ended', () => {
          stopShare();
        });
      }

      streamRef.current = stream;
      if (!videoRef.current) {
        videoRef.current = document.createElement('video');
        videoRef.current.muted = true;
        videoRef.current.playsInline = true;
      }
      videoRef.current.srcObject = stream;
      await videoRef.current.play();

      setRecordedClip(null);
      setHasStream(true);
      pushToast('Screen connected — click anywhere on the preview to smooth-zoom!', 'info');
    } catch {
      pushToast('Screen share cancelled', 'warning');
    }
  }, [stopShare, pushToast]);

  const startRecording = useCallback(async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasStream) return;

    try {
      const rec = createRealtimeCanvasRecorder(canvas, {
        fps: qualitySpec.fps,
        bitrate: qualitySpec.bitrate,
      });
      await rec.start();

      recorderRef.current = rec;
      isRecordingRef.current = true;
      recStartMsRef.current = performance.now();
      lastFrameCaptureMsRef.current = 0;
      lastTimestampSecRef.current = -1;
      isCapturingFrameRef.current = false;
      setElapsedSec(0);
      setRecordedClip(null);
      setIsRecording(true);
      pushToast('Recording started — click preview to zoom in/out', 'info');
    } catch (err) {
      pushToast(err instanceof Error ? err.message : 'Could not start MP4 recorder', 'error');
    }
  }, [hasStream, qualitySpec.fps, qualitySpec.bitrate, pushToast]);

  const handleToggleRecording = useCallback(() => {
    if (isRecordingRef.current) {
      void stopRecording();
    } else {
      void startRecording();
    }
  }, [startRecording, stopRecording]);

  // Keyboard shortcut: Z to reset zoom
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === 'z' && hasStream) {
        resetZoomCamera(zoomStateRef.current);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [hasStream]);

  // Full cleanup on tool unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        void recorderRef.current.cancel();
        recorderRef.current = null;
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, []);

  // Register TopBar Export button
  useEffect(() => {
    registerExportAction({
      label: 'Download MP4',
      disabled: !recordedClip,
      action: recordedClip
        ? () => {
            triggerBlobDownload(recordedClip.blob, `atelier-screen-${Date.now()}.mp4`);
            pushToast('Downloaded screen recording MP4', 'success');
          }
        : null,
    });
  }, [recordedClip, registerExportAction, pushToast]);

  // 60fps Canvas Compositor + Real-time Mediabunny Frame Pump
  useEffect(() => {
    if (!hasStream) return;
    let rafId = 0;
    let prevMs = performance.now();

    const renderLoop = (nowMs: number) => {
      rafId = window.requestAnimationFrame(renderLoop);

      const dtSec = (nowMs - prevMs) / 1000;
      prevMs = nowMs;

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video || video.readyState < 2) return;

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const cfg = settingsRef.current;
      const z = zoomStateRef.current;
      stepZoomCamera(z, dtSec, cfg.zoomSpeed);

      const cw = canvas.width;
      const ch = canvas.height;
      const s = cfg.scale;

      // 1. Studio Wallpaper Backdrop
      drawWallpaper(ctx, cw, ch, cfg.wallpaper);

      // 2. Camera Zoom Transform centered on normalized (currentX, currentY)
      ctx.save();
      const focusPx = z.currentX * cw;
      const focusPy = z.currentY * ch;
      ctx.translate(focusPx, focusPy);
      ctx.scale(z.currentScale, z.currentScale);
      ctx.translate(-focusPx, -focusPy);

      // 3. Fit Screen Capture inside padded area
      const padX = (cw * cfg.paddingPct) / 100;
      const padY = (ch * cfg.paddingPct) / 100;
      const availW = Math.max(100, cw - padX * 2);
      const availH = Math.max(100, ch - padY * 2);
      const chromeH = cfg.showWindowChrome ? 34 * s : 0;

      const vw = video.videoWidth || 1920;
      const vh = video.videoHeight || 1080;
      const fitScale = Math.min(availW / vw, (availH - chromeH) / vh);
      const drawW = Math.round(vw * fitScale);
      const drawH = Math.round(vh * fitScale);
      const frameH = drawH + chromeH;
      const drawX = Math.round((cw - drawW) / 2);
      const drawY = Math.round((ch - frameH) / 2);
      const rad = cfg.cornerRadius * s;

      // Realistic Drop Shadow
      if (cfg.shadowBlur > 0) {
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = cfg.shadowBlur * s;
        ctx.shadowOffsetY = Math.round(cfg.shadowBlur * 0.35 * s);
        ctx.fillStyle = '#0B0B0C';
        drawRoundedRectPath(ctx, drawX, drawY, drawW, frameH, rad);
        ctx.fill();
        ctx.restore();
      }

      // Clipped Window + Live Screen Video
      ctx.save();
      drawRoundedRectPath(ctx, drawX, drawY, drawW, frameH, rad);
      ctx.clip();

      if (cfg.showWindowChrome) {
        ctx.fillStyle = '#19191D';
        ctx.fillRect(drawX, drawY, drawW, chromeH);
        const dotY = drawY + chromeH / 2;
        const dotR = 6 * s;
        const colors = ['#FF5F56', '#FFBD2E', '#27C93F'];
        colors.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(drawX + (20 + i * 20) * s, dotY, dotR, 0, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.drawImage(video, drawX, drawY + chromeH, drawW, drawH);
      ctx.restore();

      // Subtle 1px glass edge highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
      ctx.lineWidth = Math.max(1, 1.5 * s);
      drawRoundedRectPath(ctx, drawX, drawY, drawW, frameH, rad);
      ctx.stroke();

      ctx.restore();

      // 4. Optional Click Ripple Ring
      if (cfg.showClickRipple && z.rippleAgeSec >= 0) {
        const progress = Math.min(1, z.rippleAgeSec / 0.65);
        const rx = z.rippleX * cw;
        const ry = z.rippleY * ch;
        const radius = (18 + progress * 68) * s;
        ctx.save();
        ctx.strokeStyle = `rgba(255, 77, 0, ${1 - progress})`;
        ctx.lineWidth = 4 * s;
        ctx.beginPath();
        ctx.arc(rx, ry, radius, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // 5. Feed Real-Time Frame to Mediabunny Recorder at Target FPS
      if (isRecordingRef.current && recorderRef.current && !isCapturingFrameRef.current) {
        const intervalMs = 1000 / cfg.fps;
        if (nowMs - lastFrameCaptureMsRef.current >= intervalMs - 2) {
          const timestampSec = (nowMs - recStartMsRef.current) / 1000;
          if (timestampSec > lastTimestampSecRef.current) {
            const frameDur =
              lastTimestampSecRef.current < 0
                ? 1 / cfg.fps
                : Math.max(1 / cfg.fps, timestampSec - lastTimestampSecRef.current);

            lastFrameCaptureMsRef.current = nowMs;
            lastTimestampSecRef.current = timestampSec;
            setElapsedSec(timestampSec);

            isCapturingFrameRef.current = true;
            void recorderRef.current
              .captureFrame(timestampSec, frameDur)
              .finally(() => {
                isCapturingFrameRef.current = false;
              });
          }
        }
      }
    };

    rafId = window.requestAnimationFrame(renderLoop);
    return () => window.cancelAnimationFrame(rafId);
  }, [hasStream, canvasWidth, canvasHeight]);

  const handleCanvasClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / rect.width;
    const normY = (e.clientY - rect.top) / rect.height;
    toggleZoomAtPoint(zoomStateRef.current, normX, normY, zoomDepth);
  };

  return (
    <>
      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-hidden p-6 pb-24">
        {/* Top Live Status Pill */}
        {hasStream && (
          <div className="studio-glass mb-4 flex items-center gap-3 rounded-xl border border-hairline px-3.5 py-2">
            {isRecording ? (
              <span className="inline-flex items-center gap-2 font-mono text-xs font-semibold text-danger">
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-danger" />
                REC {formatDuration(elapsedSec)}
              </span>
            ) : (
              <span className="font-mono text-[11px] text-ink-secondary">
                LIVE PREVIEW · CLICK CANVAS TO SMOOTH-ZOOM · PRESS Z TO RESET
              </span>
            )}

            <Button
              variant={isRecording ? 'danger' : 'primary'}
              size="sm"
              onClick={handleToggleRecording}
              icon={
                isRecording ? (
                  <Square className="h-3 w-3 fill-current" />
                ) : (
                  <CircleDot className="h-3.5 w-3.5" />
                )
              }
            >
              {isRecording ? 'Stop' : 'Record'}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => resetZoomCamera(zoomStateRef.current)}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              1×
            </Button>
          </div>
        )}

        {/* Stage Content: Live Canvas OR Recorded Playback OR Empty Prompt */}
        {hasStream ? (
          <div className="relative flex max-h-[calc(100%-64px)] max-w-full items-center justify-center">
            <canvas
              ref={canvasRef}
              width={canvasWidth}
              height={canvasHeight}
              onClick={handleCanvasClick}
              className="max-h-[68vh] max-w-full cursor-crosshair rounded-2xl border border-hairline-strong shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
            />
          </div>
        ) : recordedClip ? (
          <div className="flex w-full max-w-3xl flex-col items-center gap-4">
            <video
              src={recordedClip.url}
              controls
              autoPlay
              loop
              className="max-h-[62vh] w-full rounded-2xl border border-hairline-strong bg-black shadow-2xl"
            />
            <div className="flex items-center gap-2">
              <Button
                variant="primary"
                onClick={() =>
                  triggerBlobDownload(recordedClip.blob, `atelier-screen-${Date.now()}.mp4`)
                }
                icon={<Download className="h-3.5 w-3.5" />}
              >
                Download MP4 ({formatBytes(recordedClip.blob.size)})
              </Button>
              <Button
                variant="secondary"
                onClick={() => void startShare()}
                icon={<Monitor className="h-3.5 w-3.5" />}
              >
                Record Another
              </Button>
              <Button
                variant="danger"
                onClick={() => {
                  objectUrlRegistry.revokeScope(URL_SCOPE);
                  setRecordedClip(null);
                }}
                icon={<Trash2 className="h-3.5 w-3.5" />}
              >
                Discard
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex max-w-md flex-col items-center rounded-2xl border border-hairline bg-surface/95 p-8 text-center shadow-xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-elevated text-accent">
              <Monitor className="h-5 w-5" />
            </div>
            <h1 className="font-serif text-4xl text-ink">Smooth-Zoom Recorder</h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              Share any screen, tab, or app window. Click anywhere on the studio preview during
              recording to trigger eased Screen-Studio-style zoom animations—encoded 100% locally as
              MP4.
            </p>
            <Button
              variant="primary"
              className="mt-6"
              onClick={() => void startShare()}
              icon={<Monitor className="h-4 w-4" />}
            >
              Select Screen or Window
            </Button>
          </div>
        )}
      </div>

      <InspectorPanel title="Recorder Inspector">
        <RecorderInspector
          hasStream={hasStream}
          isRecording={isRecording}
          aspect={aspect}
          quality={quality}
          wallpaper={wallpaper}
          paddingPct={paddingPct}
          cornerRadius={cornerRadius}
          shadowBlur={shadowBlur}
          showWindowChrome={showWindowChrome}
          zoomDepth={zoomDepth}
          zoomSpeed={zoomSpeed}
          showClickRipple={showClickRipple}
          onStartShare={() => void startShare()}
          onStopShare={stopShare}
          onToggleRecording={handleToggleRecording}
          onResetZoom={() => resetZoomCamera(zoomStateRef.current)}
          onAspectChange={setAspect}
          onQualityChange={setQuality}
          onWallpaperChange={setWallpaper}
          onPaddingChange={setPaddingPct}
          onCornerRadiusChange={setCornerRadius}
          onShadowBlurChange={setShadowBlur}
          onShowWindowChromeChange={setShowWindowChrome}
          onZoomDepthChange={setZoomDepth}
          onZoomSpeedChange={setZoomSpeed}
          onShowClickRippleChange={setShowClickRipple}
        />
      </InspectorPanel>
    </>
  );
}