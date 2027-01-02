import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type MouseEvent,
} from 'react';
import {
  Crosshair,
  Download,
  Monitor,
  Pause,
  Play,
  Square,
  Upload,
} from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Button } from '../../components/ui/Button';
import { ExportOptionsModal } from '../../components/ui/ExportOptionsModal';
import { STUDIO_WALLPAPERS, drawWallpaper, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { drawRoundedRectPath } from '../../lib/canvas/drawRoundedMedia';
import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { isIOSDevice } from '../../lib/media/iosShare';
import { formatDuration } from '../../lib/utils';
import {
  RECORDER_QUALITIES,
  RecorderInspector,
  type RecorderAspect,
  type RecorderQuality,
} from './RecorderInspector';
import { evaluateZoomAtTime, type ZoomKeyframe } from './zoomEngine';

const URL_SCOPE = 'tool-recorder';

function getRecorderDimensions(aspect: RecorderAspect, scale: 1 | 2): { width: number; height: number } {
  if (aspect === '16:9') return { width: 1920 * scale, height: 1080 * scale };
  if (aspect === '9:16') return { width: 1080 * scale, height: 1920 * scale };
  return { width: 1080 * scale, height: 1080 * scale };
}

function pickSupportedRecorderMime(): string {
  if (typeof MediaRecorder === 'undefined') return '';
  const candidates = [
    'video/webm;codecs=vp9',
    'video/mp4;codecs=avc1.640034',
    'video/mp4',
    'video/webm;codecs=vp8',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return '';
}

function seekVideoElement(video: HTMLVideoElement, targetSec: number): Promise<void> {
  return new Promise((resolve) => {
    const clamped = Math.max(0, Math.min(video.duration || targetSec, targetSec));
    if (Math.abs(video.currentTime - clamped) < 0.004 && video.readyState >= 2) {
      resolve();
      return;
    }

    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', finish);
      resolve();
    };

    video.addEventListener('seeked', finish, { once: true });
    video.currentTime = clamped;
    window.setTimeout(finish, 350);
  });
}

interface RenderFrameConfig {
  wallpaper: WallpaperPreset;
  paddingPct: number;
  cornerRadius: number;
  shadowBlur: number;
  showWindowChrome: boolean;
  showClickRipple: boolean;
  transitionSec: number;
  scale: number;
  keyframes: ZoomKeyframe[];
  showEditorMarkers: boolean;
  selectedKeyframeId: string | null;
}

function drawStudioScreenFrame(
  ctx: CanvasRenderingContext2D,
  video: HTMLVideoElement,
  cw: number,
  ch: number,
  timeSec: number,
  cfg: RenderFrameConfig,
): void {
  const s = cfg.scale;
  const zoom = evaluateZoomAtTime(cfg.keyframes, timeSec, cfg.transitionSec);

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  // 1. Studio Wallpaper Backdrop
  drawWallpaper(ctx, cw, ch, cfg.wallpaper);

  // 2. Smooth Zoom Camera Transform
  ctx.save();
  const focusPx = zoom.focusX * cw;
  const focusPy = zoom.focusY * ch;
  ctx.translate(focusPx, focusPy);
  ctx.scale(zoom.scale, zoom.scale);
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

  // Drop Shadow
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

  // Clipped Window + Video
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

  if (video.readyState >= 2) {
    ctx.drawImage(video, drawX, drawY + chromeH, drawW, drawH);
  }
  ctx.restore();

  // Glass edge highlight
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = Math.max(1, 1.5 * s);
  drawRoundedRectPath(ctx, drawX, drawY, drawW, frameH, rad);
  ctx.stroke();

  ctx.restore();

  // 4. Optional Click Ripple Ring (rendered in both preview & export)
  if (cfg.showClickRipple && zoom.rippleProgress >= 0) {
    const p = zoom.rippleProgress;
    const rx = zoom.rippleX * cw;
    const ry = zoom.rippleY * ch;
    const radius = (18 + p * 64) * s;
    ctx.save();
    ctx.strokeStyle = `rgba(255, 77, 0, ${1 - p})`;
    ctx.lineWidth = 4 * s;
    ctx.beginPath();
    ctx.arc(rx, ry, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // 5. Preview-only Visual Target Crosshairs so you can see exactly where clicks added zooms
  if (cfg.showEditorMarkers && cfg.keyframes.length > 0) {
    cfg.keyframes.forEach((kf, idx) => {
      const isActive = zoom.activeKeyframeId === kf.id;
      const isSelected = cfg.selectedKeyframeId === kf.id;
      if (!isActive && !isSelected) return;

      const mx = kf.normX * cw;
      const my = kf.normY * ch;

      ctx.save();
      ctx.strokeStyle = '#FF4D00';
      ctx.lineWidth = 2.5 * s;
      ctx.beginPath();
      ctx.arc(mx, my, 20 * s, 0, Math.PI * 2);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(mx - 28 * s, my);
      ctx.lineTo(mx - 12 * s, my);
      ctx.moveTo(mx + 12 * s, my);
      ctx.lineTo(mx + 28 * s, my);
      ctx.moveTo(mx, my - 28 * s);
      ctx.lineTo(mx, my - 12 * s);
      ctx.moveTo(mx, my + 12 * s);
      ctx.lineTo(mx, my + 28 * s);
      ctx.stroke();

      const badgeR = 11 * s;
      const bx = mx + 22 * s;
      const by = my - 22 * s;
      ctx.fillStyle = '#FF4D00';
      ctx.beginPath();
      ctx.arc(bx, by, badgeR, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `700 ${Math.round(11 * s)}px "JetBrains Mono", monospace`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), bx, by + 0.5 * s);
      ctx.restore();
    });
  }
}

export function RecorderTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  const canCaptureScreen =
    typeof navigator !== 'undefined' &&
    !isIOSDevice() &&
    Boolean(navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices);

  const [aspect, setAspect] = useState<RecorderAspect>('16:9');
  const [quality, setQuality] = useState<RecorderQuality>('1080p30');
  const [showExportModal, setShowExportModal] = useState(false);
  const [wallpaper, setWallpaper] = useState(STUDIO_WALLPAPERS[0]);
  const [paddingPct, setPaddingPct] = useState(10);
  const [cornerRadius, setCornerRadius] = useState(20);
  const [shadowBlur, setShadowBlur] = useState(48);
  const [showWindowChrome, setShowWindowChrome] = useState(true);
  const [zoomDepth, setZoomDepth] = useState(1.9);
  const [zoomDuration, setZoomDuration] = useState(2.6);
  const [transitionSec, setTransitionSec] = useState(0.42);
  const [showClickRipple, setShowClickRipple] = useState(true);

  const [isRecording, setIsRecording] = useState(false);
  const [recElapsedSec, setRecElapsedSec] = useState(0);

  const [sourceClip, setSourceClip] = useState<{
    url: string;
    durationSec: number;
    sourceWidth: number;
    sourceHeight: number;
  } | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playheadSec, setPlayheadSec] = useState(0);
  const [keyframes, setKeyframes] = useState<ZoomKeyframe[]>([]);
  const [selectedKeyframeId, setSelectedKeyframeId] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordedChunksRef = useRef<Blob[]>([]);
  const recStartMsRef = useRef(0);
  const recTimerRef = useRef<number | null>(null);
  const exportAbortRef = useRef<AbortController | null>(null);

  const qualitySpec = RECORDER_QUALITIES.find((q) => q.id === quality) ?? RECORDER_QUALITIES[0];
  const { width: exportWidth, height: exportHeight } = getRecorderDimensions(
    aspect,
    qualitySpec.scale,
  );

  // Preview canvas runs at crisp 0.75x of 1080p for sharp large-stage viewing
  const previewScale = 0.75;
  const { width: baseW, height: baseH } = getRecorderDimensions(aspect, 1);
  const previewWidth = Math.round(baseW * previewScale);
  const previewHeight = Math.round(baseH * previewScale);

  const settingsRef = useRef({
    wallpaper,
    paddingPct,
    cornerRadius,
    shadowBlur,
    showWindowChrome,
    showClickRipple,
    transitionSec,
    keyframes,
    selectedKeyframeId,
  });
  settingsRef.current = {
    wallpaper,
    paddingPct,
    cornerRadius,
    shadowBlur,
    showWindowChrome,
    showClickRipple,
    transitionSec,
    keyframes,
    selectedKeyframeId,
  };

  useEffect(() => {
    setTelemetry({
      resolution: `${exportWidth}×${exportHeight}`,
      aspect: `${aspect} · ${qualitySpec.fps}FPS`,
      detail: isRecording
        ? `REC ${formatDuration(recElapsedSec)}`
        : sourceClip
          ? `${keyframes.length} ZOOMS`
          : 'READY',
    });
  }, [
    exportWidth,
    exportHeight,
    aspect,
    qualitySpec.fps,
    isRecording,
    recElapsedSec,
    sourceClip,
    keyframes.length,
    setTelemetry,
  ]);

  const loadClipBlob = useCallback(
    async (blob: Blob, fallbackDurationSec?: number) => {
      objectUrlRegistry.revokeScope(URL_SCOPE);
      const url = objectUrlRegistry.create(blob, URL_SCOPE);

      const probe = document.createElement('video');
      probe.preload = 'metadata';
      probe.muted = true;
      probe.playsInline = true;
      probe.src = url;

      await new Promise<void>((resolve) => {
        probe.onloadedmetadata = () => resolve();
        probe.onerror = () => resolve();
      });

      let duration =
        Number.isFinite(probe.duration) && probe.duration > 0
          ? probe.duration
          : fallbackDurationSec ?? 0;

      if (!Number.isFinite(duration) || duration <= 0) {
        await new Promise<void>((resolve) => {
          probe.ontimeupdate = () => {
            probe.ontimeupdate = null;
            if (Number.isFinite(probe.duration) && probe.duration > 0) {
              duration = probe.duration;
            }
            resolve();
          };
          probe.currentTime = 1e6;
          window.setTimeout(resolve, 600);
        });
      }

      if (!Number.isFinite(duration) || duration <= 0) {
        duration = fallbackDurationSec || 5;
      }

      const sourceWidth = probe.videoWidth || 1920;
      const sourceHeight = probe.videoHeight || 1080;

      setKeyframes([]);
      setSelectedKeyframeId(null);
      setPlayheadSec(0);
      setIsPlaying(false);
      setSourceClip({ url, durationSec: duration, sourceWidth, sourceHeight });
      pushToast(
        `Clip ready (${sourceWidth}×${sourceHeight}) — click preview to add smooth zooms!`,
        'success',
      );
    },
    [pushToast],
  );

  const stopRecording = useCallback(() => {
    if (recTimerRef.current !== null) {
      window.clearInterval(recTimerRef.current);
      recTimerRef.current = null;
    }

    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== 'inactive') {
      mr.stop();
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }

    setIsRecording(false);
  }, []);

  const startRecording = useCallback(async () => {
    if (!canCaptureScreen) {
      pushToast('iPhone Safari blocks browser screen recording — tap Import Screen Recording instead.', 'info');
      return;
    }

    try {
      // Request full native physical resolution (up to 4K) so UI text stays sharp even when zoomed
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: {
          width: { ideal: 3840 },
          height: { ideal: 2160 },
          frameRate: { ideal: 60 },
        },
        audio: false,
      });

      streamRef.current = stream;
      recordedChunksRef.current = [];
      recStartMsRef.current = performance.now();
      setRecElapsedSec(0);

      const mimeType = pickSupportedRecorderMime();
      // High 28 Mbps intermediate capture bitrate keeps UI text razor-sharp before final MP4 render
      const mr = new MediaRecorder(
        stream,
        mimeType ? { mimeType, videoBitsPerSecond: 28_000_000 } : undefined,
      );
      mediaRecorderRef.current = mr;

      mr.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          recordedChunksRef.current.push(ev.data);
        }
      };

      mr.onstop = () => {
        const elapsed = Math.max(0.5, (performance.now() - recStartMsRef.current) / 1000);
        const blob = new Blob(recordedChunksRef.current, {
          type: mimeType || 'video/webm',
        });
        recordedChunksRef.current = [];
        mediaRecorderRef.current = null;
        if (blob.size > 0) {
          void loadClipBlob(blob, elapsed);
        }
      };

      const videoTrack = stream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.addEventListener('ended', () => {
          stopRecording();
        });
      }

      mr.start(250);
      setIsRecording(true);

      recTimerRef.current = window.setInterval(() => {
        setRecElapsedSec((performance.now() - recStartMsRef.current) / 1000);
      }, 100);

      pushToast(
        'Recording active — switch to any tab or app, then hit Stop Sharing when done!',
        'info',
      );
    } catch {
      pushToast('Screen recording cancelled', 'warning');
    }
  }, [canCaptureScreen, loadClipBlob, stopRecording, pushToast]);

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void loadClipBlob(file);
  };

  const handleDiscardClip = useCallback(() => {
    objectUrlRegistry.revokeScope(URL_SCOPE);
    setSourceClip(null);
    setKeyframes([]);
    setSelectedKeyframeId(null);
    setPlayheadSec(0);
    setIsPlaying(false);
  }, []);

  useEffect(() => {
    return () => {
      if (recTimerRef.current !== null) {
        window.clearInterval(recTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      exportAbortRef.current?.abort();
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, []);

  useEffect(() => {
    if (!sourceClip) return;
    let rafId = 0;
    let lastUiSyncMs = 0;

    const renderPreview = (nowMs: number) => {
      rafId = window.requestAnimationFrame(renderPreview);

      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (!canvas || !video) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const t = video.currentTime || 0;
      const cfg = settingsRef.current;

      drawStudioScreenFrame(ctx, video, canvas.width, canvas.height, t, {
        wallpaper: cfg.wallpaper,
        paddingPct: cfg.paddingPct,
        cornerRadius: cfg.cornerRadius,
        shadowBlur: cfg.shadowBlur,
        showWindowChrome: cfg.showWindowChrome,
        showClickRipple: cfg.showClickRipple,
        transitionSec: cfg.transitionSec,
        scale: previewScale,
        keyframes: cfg.keyframes,
        showEditorMarkers: true,
        selectedKeyframeId: cfg.selectedKeyframeId,
      });

      if (!video.paused && nowMs - lastUiSyncMs > 60) {
        lastUiSyncMs = nowMs;
        setPlayheadSec(t);
      }
    };

    rafId = window.requestAnimationFrame(renderPreview);
    return () => window.cancelAnimationFrame(rafId);
  }, [sourceClip, previewWidth, previewHeight]);

  const togglePlay = useCallback(() => {
    const video = videoRef.current;
    if (!video || !sourceClip) return;
    if (video.paused) {
      if (video.currentTime >= sourceClip.durationSec - 0.08) {
        video.currentTime = 0;
      }
      void video.play();
      setIsPlaying(true);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  }, [sourceClip]);

  const seekTo = useCallback(
    (sec: number) => {
      const video = videoRef.current;
      if (!video || !sourceClip) return;
      const clamped = Math.max(0, Math.min(sourceClip.durationSec, sec));
      video.currentTime = clamped;
      setPlayheadSec(clamped);
    },
    [sourceClip],
  );

  const handleCanvasClick = (e: MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const video = videoRef.current;
    if (!canvas || !video || !sourceClip) return;

    const rect = canvas.getBoundingClientRect();
    const normX = Math.max(0.08, Math.min(0.92, (e.clientX - rect.left) / rect.width));
    const normY = Math.max(0.08, Math.min(0.92, (e.clientY - rect.top) / rect.height));
    const startSec = Math.max(0, Math.min(sourceClip.durationSec - 0.4, video.currentTime));
    const clampedDur = Math.min(zoomDuration, Math.max(0.5, sourceClip.durationSec - startSec));

    const newKf: ZoomKeyframe = {
      id: `zoom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      startSec,
      durationSec: clampedDur,
      normX,
      normY,
      scale: zoomDepth,
    };

    setKeyframes((prev) => [...prev, newKf].sort((a, b) => a.startSec - b.startSec));
    setSelectedKeyframeId(newKf.id);
    pushToast(`Added ${zoomDepth.toFixed(1)}× zoom at ${formatDuration(startSec)}`, 'info');
  };

  const handleExportMp4 = useCallback(async () => {
    if (!sourceClip) return;

    const controller = new AbortController();
    exportAbortRef.current = controller;

    if (videoRef.current && !videoRef.current.paused) {
      videoRef.current.pause();
      setIsPlaying(false);
    }

    startExport('Exporting Screen Video', 'Preparing offscreen encoder…', () => {
      controller.abort();
    });

    try {
      const exportVideo = document.createElement('video');
      exportVideo.muted = true;
      exportVideo.playsInline = true;
      exportVideo.preload = 'auto';
      exportVideo.src = sourceClip.url;

      await new Promise<void>((resolve, reject) => {
        exportVideo.onloadeddata = () => resolve();
        exportVideo.onerror = () => reject(new Error('Could not load recorded clip for export'));
      });

      const offscreen = document.createElement('canvas');
      offscreen.width = exportWidth;
      offscreen.height = exportHeight;

      const cfgSnapshot: RenderFrameConfig = {
        wallpaper,
        paddingPct,
        cornerRadius,
        shadowBlur,
        showWindowChrome,
        showClickRipple,
        transitionSec,
        scale: qualitySpec.scale,
        keyframes,
        showEditorMarkers: false,
        selectedKeyframeId: null,
      };

      const mp4Blob = await encodeCanvasAnimationToMp4({
        canvas: offscreen,
        fps: qualitySpec.fps,
        durationSec: sourceClip.durationSec,
        bitrate: qualitySpec.bitrate,
        signal: controller.signal,
        renderFrame: async (ctx, timeSec) => {
          await seekVideoElement(exportVideo, timeSec);
          drawStudioScreenFrame(ctx, exportVideo, exportWidth, exportHeight, timeSec, cfgSnapshot);
        },
        onProgress: (pct, stage) => updateExport(pct, stage),
      });

      triggerBlobDownload(mp4Blob, `atelier-screen-${Date.now()}.mp4`);
      completeExport('MP4 ready');
      pushToast('Exported polished screen recording MP4!', 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast('Export cancelled', 'warning');
      } else {
        failExport(err instanceof Error ? err.message : 'Screen video export failed');
      }
    } finally {
      exportAbortRef.current = null;
    }
  }, [
    sourceClip,
    exportWidth,
    exportHeight,
    wallpaper,
    paddingPct,
    cornerRadius,
    shadowBlur,
    showWindowChrome,
    showClickRipple,
    transitionSec,
    qualitySpec.fps,
    qualitySpec.bitrate,
    qualitySpec.scale,
    keyframes,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: 'Export MP4',
      disabled: !sourceClip || isRecording,
      action: sourceClip && !isRecording ? () => setShowExportModal(true) : null,
    });
  }, [sourceClip, isRecording, registerExportAction]);

  return (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept="video/*"
        onChange={handleImportFile}
        className="hidden"
      />

      {sourceClip && (
        <video
          ref={videoRef}
          src={sourceClip.url}
          muted
          playsInline
          onEnded={() => setIsPlaying(false)}
          className="hidden"
        />
      )}

      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-hidden p-3 pb-20 sm:p-4 sm:pb-24">
        {isRecording ? (
          <div className="flex max-w-md flex-col items-center rounded-2xl border border-danger/40 bg-surface/95 p-8 text-center shadow-2xl">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-danger/15 text-danger">
              <span className="h-3.5 w-3.5 animate-pulse rounded-full bg-danger" />
            </div>
            <p className="font-mono text-2xl font-bold text-ink">
              {formatDuration(recElapsedSec)}
            </p>
            <h2 className="mt-2 text-sm font-semibold text-ink">Recording Your Screen…</h2>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              You can freely switch to any other tab, window, or app — recording stays smooth in the
              background. When you stop, your clip opens here so you can click to place visual zooms.
            </p>
            <Button
              variant="danger"
              className="mt-6"
              onClick={stopRecording}
              icon={<Square className="h-3.5 w-3.5 fill-current" />}
            >
              Stop & Open Zoom Editor
            </Button>
          </div>
        ) : sourceClip ? (
          <div className="flex h-full w-full max-w-6xl flex-col items-center justify-center gap-2.5">
            {/* Compact helper bar */}
            <div className="studio-glass flex flex-wrap items-center justify-center gap-2 rounded-xl border border-hairline px-3 py-1 font-mono text-[10px] text-ink-secondary sm:text-[11px]">
              <Crosshair className="h-3.5 w-3.5 text-accent" />
              <span>CLICK VIDEO TO ADD ZOOM AT PLAYHEAD</span>
              <span className="text-hairline-strong">·</span>
              <span className="text-ink-muted">
                SRC {sourceClip.sourceWidth}×{sourceClip.sourceHeight}
              </span>
              <span className="text-hairline-strong">·</span>
              <span className="text-accent">{keyframes.length} ZOOM{keyframes.length === 1 ? '' : 'S'}</span>
            </div>

            {/* Large Interactive Canvas Stage */}
            <div className="relative flex min-h-0 flex-1 w-full items-center justify-center">
              <canvas
                ref={canvasRef}
                width={previewWidth}
                height={previewHeight}
                onClick={handleCanvasClick}
                className="max-h-[68dvh] max-w-full cursor-crosshair rounded-2xl border border-hairline-strong shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
              />
            </div>

            {/* Playable Visual Zoom Timeline */}
            <div className="w-full max-w-4xl shrink-0 rounded-2xl border border-hairline bg-surface/95 p-2.5 shadow-lg">
              <div className="flex items-center gap-3">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={togglePlay}
                  icon={isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                />

                <span className="shrink-0 font-mono text-[11px] text-ink-secondary">
                  {formatDuration(playheadSec)} / {formatDuration(sourceClip.durationSec)}
                </span>

                <div
                  onClick={(e) => {
                    const rect = e.currentTarget.getBoundingClientRect();
                    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
                    seekTo(ratio * sourceClip.durationSec);
                  }}
                  className="relative h-8 flex-1 cursor-pointer overflow-hidden rounded-lg border border-hairline bg-canvas"
                >
                  {keyframes.map((kf, idx) => {
                    const leftPct = (kf.startSec / sourceClip.durationSec) * 100;
                    const widthPct = Math.max(
                      3,
                      (kf.durationSec / sourceClip.durationSec) * 100,
                    );
                    const isSelected = selectedKeyframeId === kf.id;
                    return (
                      <button
                        key={kf.id}
                        type="button"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setSelectedKeyframeId(kf.id);
                          seekTo(kf.startSec + 0.05);
                        }}
                        title={`Zoom #${idx + 1} (${kf.scale.toFixed(1)}×)`}
                        style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                        className={`absolute inset-y-1 flex cursor-pointer items-center justify-center rounded-md border font-mono text-[9px] font-bold transition-colors ${
                          isSelected
                            ? 'border-white bg-accent text-white shadow'
                            : 'border-accent/60 bg-accent/25 text-accent hover:bg-accent/40'
                        }`}
                      >
                        #{idx + 1}
                      </button>
                    );
                  })}

                  <div
                    style={{
                      left: `${Math.min(100, (playheadSec / sourceClip.durationSec) * 100)}%`,
                    }}
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                  />
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setShowExportModal(true)}
                  className="hidden shrink-0 sm:inline-flex"
                  icon={<Download className="h-3.5 w-3.5" />}
                >
                  Export
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex max-w-md flex-col items-center rounded-2xl border border-hairline bg-surface/95 p-6 text-center shadow-xl sm:p-8">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl border border-hairline bg-elevated text-accent">
              <Monitor className="h-5 w-5" />
            </div>
            <h1 className="font-serif text-3xl text-ink sm:text-4xl">Smooth-Zoom Recorder</h1>
            <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
              {canCaptureScreen
                ? 'Record any tab, app window, or entire screen smoothly in the background — then click anywhere on the timeline preview to add visual Screen-Studio zooms and export MP4.'
                : 'Import any iPhone screen recording, wrap it in a studio wallpaper, tap anywhere to drop smooth zoom points on the timeline, and save straight to Photos.'}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {canCaptureScreen && (
                <Button
                  variant="primary"
                  onClick={() => void startRecording()}
                  icon={<Monitor className="h-4 w-4" />}
                >
                  Record Screen / Window
                </Button>
              )}
              <Button
                variant={canCaptureScreen ? 'secondary' : 'primary'}
                onClick={() => fileInputRef.current?.click()}
                icon={<Upload className="h-4 w-4" />}
              >
                Import Screen Recording
              </Button>
            </div>
          </div>
        )}
      </div>

      <InspectorPanel title="Recorder Inspector">
        <RecorderInspector
          canCaptureScreen={canCaptureScreen}
          isRecording={isRecording}
          hasClip={Boolean(sourceClip)}
          aspect={aspect}
          wallpaper={wallpaper}
          paddingPct={paddingPct}
          cornerRadius={cornerRadius}
          shadowBlur={shadowBlur}
          showWindowChrome={showWindowChrome}
          zoomDepth={zoomDepth}
          zoomDuration={zoomDuration}
          transitionSec={transitionSec}
          showClickRipple={showClickRipple}
          keyframes={keyframes}
          selectedKeyframeId={selectedKeyframeId}
          onStartRecording={() => void startRecording()}
          onStopRecording={stopRecording}
          onImportClip={() => fileInputRef.current?.click()}
          onDiscardClip={handleDiscardClip}
          onSelectKeyframe={(kf) => {
            setSelectedKeyframeId(kf.id);
            seekTo(kf.startSec + 0.05);
          }}
          onDeleteKeyframe={(id) => {
            setKeyframes((prev) => prev.filter((k) => k.id !== id));
            if (selectedKeyframeId === id) setSelectedKeyframeId(null);
          }}
          onClearKeyframes={() => {
            setKeyframes([]);
            setSelectedKeyframeId(null);
          }}
          onAspectChange={setAspect}
          onWallpaperChange={setWallpaper}
          onPaddingChange={setPaddingPct}
          onCornerRadiusChange={setCornerRadius}
          onShadowBlurChange={setShadowBlur}
          onShowWindowChromeChange={setShowWindowChrome}
          onZoomDepthChange={setZoomDepth}
          onZoomDurationChange={setZoomDuration}
          onTransitionSecChange={setTransitionSec}
          onShowClickRippleChange={setShowClickRipple}
        />
      </InspectorPanel>

      <ExportOptionsModal
        open={showExportModal}
        title="Export Screen Recording"
        subtitle={`${exportWidth}×${exportHeight} · ${aspect} · ${formatDuration(sourceClip?.durationSec ?? 0)}`}
        sectionLabel="Export Quality"
        options={RECORDER_QUALITIES.map((q) => ({
          id: q.id,
          label: q.label,
          spec: q.spec,
        }))}
        selectedId={quality}
        onSelect={(id) => setQuality(id as RecorderQuality)}
        primaryLabel={`Export MP4 (${qualitySpec.label})`}
        onConfirm={() => void handleExportMp4()}
        onClose={() => setShowExportModal(false)}
      />
    </>
  );
}