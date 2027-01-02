import { useCallback, useEffect, useRef, useState } from 'react';
import { Camera, Film, Pause, Play, RotateCcw } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Button } from '../../components/ui/Button';
import { ExportOptionsModal } from '../../components/ui/ExportOptionsModal';
import { STUDIO_WALLPAPERS } from '../../lib/canvas/wallpapers';
import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes } from '../../lib/utils';
import {
  MOCKUP_QUALITIES,
  MockupInspector,
  type MockupQualityId,
} from './MockupInspector';
import {
  getMockupDimensions,
  renderMockupFrame,
  type DeviceFrameId,
  type MockupAspectId,
  type MockupMedia,
  type MockupMotionId,
} from './deviceFrames';

const URL_SCOPE = 'tool-mockup';
const PREVIEW_SCALE = 0.5;

function seekVideo(video: HTMLVideoElement, targetTime: number): Promise<void> {
  const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
  const wrapped = targetTime % duration;
  if (Math.abs(video.currentTime - wrapped) < 0.008) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const done = () => {
      if (settled) return;
      settled = true;
      video.removeEventListener('seeked', done);
      window.clearTimeout(timer);
      resolve();
    };
    const timer = window.setTimeout(done, 260);
    video.addEventListener('seeked', done, { once: true });
    video.currentTime = wrapped;
  });
}

export function MockupTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  const [media, setMedia] = useState<MockupMedia | null>(null);
  const [device, setDevice] = useState<DeviceFrameId>('macbook');
  const [aspect, setAspect] = useState<MockupAspectId>('16:9');
  const [quality, setQuality] = useState<MockupQualityId>('standard-1080p');
  const [showExportModal, setShowExportModal] = useState(false);
  const [wallpaper, setWallpaper] = useState(STUDIO_WALLPAPERS[0]);
  const [browserUrl, setBrowserUrl] = useState('atelier.studio');
  const [deviceScalePct, setDeviceScalePct] = useState(92);
  const [tiltXDeg, setTiltXDeg] = useState(6);
  const [tiltYDeg, setTiltYDeg] = useState(-3);
  const [shadowBlur, setShadowBlur] = useState(52);
  const [showGlare, setShowGlare] = useState(true);
  const [motion, setMotion] = useState<MockupMotionId>('float');
  const [durationSec, setDurationSec] = useState(5);
  const [isPlaying, setIsPlaying] = useState(true);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeSecRef = useRef(0);
  const isPlayingRef = useRef(true);
  const mediaRef = useRef(media);
  mediaRef.current = media;

  const qualitySpec = MOCKUP_QUALITIES.find((q) => q.id === quality) ?? MOCKUP_QUALITIES[0];
  const { width: outW, height: outH } = getMockupDimensions(aspect);
  const exportW = outW * qualitySpec.scale;
  const exportH = outH * qualitySpec.scale;
  const isVideoExport = motion !== 'none' || media?.kind === 'video';

  const renderRef = useRef({
    outW,
    outH,
    device,
    wallpaper,
    media,
    browserUrl,
    deviceScalePct,
    tiltXDeg,
    tiltYDeg,
    shadowBlur,
    showGlare,
    motion,
    durationSec,
  });
  renderRef.current = {
    outW,
    outH,
    device,
    wallpaper,
    media,
    browserUrl,
    deviceScalePct,
    tiltXDeg,
    tiltYDeg,
    shadowBlur,
    showGlare,
    motion,
    durationSec,
  };

  useEffect(() => {
    setTelemetry({
      resolution: `${exportW}×${exportH}`,
      aspect: `${device.toUpperCase()} · ${aspect}`,
      detail: motion === 'none' ? 'STATIC PNG' : `${qualitySpec.fps}FPS MP4`,
    });
  }, [exportW, exportH, device, aspect, motion, qualitySpec.fps, setTelemetry]);

  useEffect(() => {
    return () => {
      if (mediaRef.current?.videoEl) {
        mediaRef.current.videoEl.pause();
        mediaRef.current.videoEl.src = '';
      }
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, []);

  const handleClearMedia = useCallback(() => {
    if (mediaRef.current?.videoEl) {
      mediaRef.current.videoEl.pause();
      mediaRef.current.videoEl.src = '';
    }
    objectUrlRegistry.revokeScope(URL_SCOPE);
    setMedia(null);
  }, []);

  const handleMediaFile = useCallback(
    (file: File) => {
      handleClearMedia();
      const url = objectUrlRegistry.create(file, URL_SCOPE);

      if (file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          setMedia({ kind: 'image', name: file.name, objectUrl: url, imageEl: img });
          if (img.naturalHeight > img.naturalWidth * 1.4) {
            setDevice('iphone');
          }
          pushToast(`Loaded ${file.name}`, 'success');
        };
        img.onerror = () => {
          objectUrlRegistry.revoke(url);
          pushToast(`Could not load ${file.name}`, 'error');
        };
        img.src = url;
      } else if (file.type.startsWith('video/')) {
        const video = document.createElement('video');
        video.src = url;
        video.muted = true;
        video.loop = true;
        video.playsInline = true;
        video.crossOrigin = 'anonymous';
        video.onloadedmetadata = () => {
          if (isPlayingRef.current) {
            void video.play().catch(() => {});
          }
          const dur = Number.isFinite(video.duration)
            ? Math.min(15, Math.max(3, Math.round(video.duration)))
            : 6;
          setDurationSec(dur);
          setMedia({
            kind: 'video',
            name: file.name,
            objectUrl: url,
            videoEl: video,
            durationSec: video.duration,
          });
          if (video.videoHeight > video.videoWidth * 1.4) {
            setDevice('iphone');
          }
          pushToast(`Loaded video "${file.name}"`, 'success');
        };
        video.onerror = () => {
          objectUrlRegistry.revoke(url);
          pushToast(`Could not load video ${file.name}`, 'error');
        };
      }
    },
    [handleClearMedia, pushToast],
  );

  // Locked 60fps preview loop
  useEffect(() => {
    let rafId = 0;
    let prevMs = performance.now();

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dtSec = Math.min(0.1, (nowMs - prevMs) / 1000);
      prevMs = nowMs;

      const p = renderRef.current;
      if (isPlayingRef.current) {
        timeSecRef.current = (timeSecRef.current + dtSec) % p.durationSec;
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      renderMockupFrame(ctx, {
        width: p.outW,
        height: p.outH,
        scale: PREVIEW_SCALE,
        device: p.device,
        wallpaper: p.wallpaper,
        media: p.media,
        browserUrl: p.browserUrl,
        deviceScalePct: p.deviceScalePct,
        tiltXDeg: p.tiltXDeg,
        tiltYDeg: p.tiltYDeg,
        shadowBlur: p.shadowBlur,
        showGlare: p.showGlare,
        motion: p.motion,
        timeSec: timeSecRef.current,
        durationSec: p.durationSec,
      });
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const handleTogglePlay = useCallback(() => {
    const next = !isPlayingRef.current;
    isPlayingRef.current = next;
    setIsPlaying(next);
    if (mediaRef.current?.videoEl) {
      if (next) void mediaRef.current.videoEl.play().catch(() => {});
      else mediaRef.current.videoEl.pause();
    }
  }, []);

  const handleExportPng = useCallback(async () => {
    const c = document.createElement('canvas');
    c.width = exportW;
    c.height = exportH;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    renderMockupFrame(ctx, {
      width: outW,
      height: outH,
      scale: qualitySpec.scale,
      device,
      wallpaper,
      media: mediaRef.current,
      browserUrl,
      deviceScalePct,
      tiltXDeg,
      tiltYDeg,
      shadowBlur,
      showGlare,
      motion: 'none',
      timeSec: 0,
      durationSec,
    });

    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (blob) {
      const tag = qualitySpec.scale === 2 ? '4k' : '1080p';
      triggerBlobDownload(blob, `atelier-mockup-${device}-${aspect.replace(':', 'x')}-${tag}.png`);
      pushToast(`Saved ${exportW}×${exportH} PNG (${formatBytes(blob.size)})`, 'success');
    }
  }, [
    outW,
    outH,
    exportW,
    exportH,
    qualitySpec.scale,
    device,
    aspect,
    wallpaper,
    browserUrl,
    deviceScalePct,
    tiltXDeg,
    tiltYDeg,
    shadowBlur,
    showGlare,
    durationSec,
    pushToast,
  ]);

  const handleExportMp4 = useCallback(async () => {
    const controller = new AbortController();
    const videoEl = mediaRef.current?.kind === 'video' ? mediaRef.current.videoEl : undefined;
    const wasPlaying = isPlayingRef.current;
    isPlayingRef.current = false;
    setIsPlaying(false);
    videoEl?.pause();

    startExport(
      `Exporting ${qualitySpec.label} ${device.toUpperCase()} Mockup`,
      'Preparing MP4 encoder…',
      () => {
        controller.abort();
      },
    );

    try {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = exportW;
      exportCanvas.height = exportH;

      const mp4Blob = await encodeCanvasAnimationToMp4({
        canvas: exportCanvas,
        fps: qualitySpec.fps,
        durationSec,
        bitrate: qualitySpec.bitrate,
        signal: controller.signal,
        onProgress: (pct, stage) => updateExport(pct, stage),
        renderFrame: async (ctx, timeSec) => {
          if (videoEl) {
            await seekVideo(videoEl, timeSec);
          }
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          renderMockupFrame(ctx, {
            width: outW,
            height: outH,
            scale: qualitySpec.scale,
            device,
            wallpaper,
            media: mediaRef.current,
            browserUrl,
            deviceScalePct,
            tiltXDeg,
            tiltYDeg,
            shadowBlur,
            showGlare,
            motion,
            timeSec,
            durationSec,
          });
        },
      });

      const tag = qualitySpec.scale === 2 ? '4k' : `${qualitySpec.fps}fps`;
      const filename = `atelier-mockup-${device}-${aspect.replace(':', 'x')}-${tag}.mp4`;
      triggerBlobDownload(mp4Blob, filename);
      completeExport(`Saved ${filename} (${formatBytes(mp4Blob.size)})`);
      pushToast(`Exported ${qualitySpec.label} mockup MP4 (${formatBytes(mp4Blob.size)})`, 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast('Mockup export cancelled', 'warning');
      } else {
        const msg = err instanceof Error ? err.message : 'Mockup export failed';
        failExport(msg);
        pushToast(msg, 'error');
      }
    } finally {
      if (wasPlaying) {
        isPlayingRef.current = true;
        setIsPlaying(true);
        void videoEl?.play().catch(() => {});
      }
    }
  }, [
    outW,
    outH,
    exportW,
    exportH,
    qualitySpec.label,
    qualitySpec.fps,
    qualitySpec.bitrate,
    qualitySpec.scale,
    device,
    aspect,
    wallpaper,
    browserUrl,
    deviceScalePct,
    tiltXDeg,
    tiltYDeg,
    shadowBlur,
    showGlare,
    motion,
    durationSec,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: isVideoExport ? 'Export MP4' : 'Export PNG',
      disabled: false,
      action: () => setShowExportModal(true),
    });
  }, [isVideoExport, registerExportAction]);

  return (
    <>
      <div className="relative flex min-w-0 flex-1 flex-col items-center justify-center overflow-hidden p-5 pb-24">
        <canvas
          ref={canvasRef}
          width={Math.round(outW * PREVIEW_SCALE)}
          height={Math.round(outH * PREVIEW_SCALE)}
          className="max-h-[66vh] max-w-full rounded-2xl border border-hairline-strong shadow-[0_24px_60px_rgba(0,0,0,0.45)]"
        />

        {/* Compact Action Bar */}
        <div className="studio-glass mt-4 flex items-center gap-2 rounded-xl border border-hairline px-3 py-1.5">
          <Button
            variant="ghost"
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
              setTiltXDeg(0);
              setTiltYDeg(0);
              setDeviceScalePct(92);
            }}
            icon={<RotateCcw className="h-3.5 w-3.5" />}
          >
            Reset Tilt
          </Button>
          <span className="h-4 w-px bg-hairline" />
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleExportPng()}
            icon={<Camera className="h-3.5 w-3.5" />}
          >
            PNG
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setShowExportModal(true)}
            icon={<Film className="h-3.5 w-3.5" />}
          >
            MP4
          </Button>
        </div>
      </div>

      <InspectorPanel title="Mockup Studio">
        <MockupInspector
          media={media}
          device={device}
          aspect={aspect}
          wallpaper={wallpaper}
          browserUrl={browserUrl}
          deviceScalePct={deviceScalePct}
          tiltXDeg={tiltXDeg}
          tiltYDeg={tiltYDeg}
          shadowBlur={shadowBlur}
          showGlare={showGlare}
          motion={motion}
          durationSec={durationSec}
          onMediaFile={handleMediaFile}
          onClearMedia={handleClearMedia}
          onDeviceChange={setDevice}
          onAspectChange={setAspect}
          onWallpaperChange={setWallpaper}
          onBrowserUrlChange={setBrowserUrl}
          onDeviceScaleChange={setDeviceScalePct}
          onTiltXChange={setTiltXDeg}
          onTiltYChange={setTiltYDeg}
          onShadowBlurChange={setShadowBlur}
          onShowGlareChange={setShowGlare}
          onMotionChange={setMotion}
          onDurationChange={setDurationSec}
        />
      </InspectorPanel>

      <ExportOptionsModal
        open={showExportModal}
        title="Export Device Mockup"
        subtitle={`${exportW}×${exportH} · ${device.toUpperCase()} (${aspect})`}
        sectionLabel="Export Quality"
        options={MOCKUP_QUALITIES.map((q) => ({
          id: q.id,
          label: q.label,
          spec: q.spec,
        }))}
        selectedId={quality}
        onSelect={(id) => setQuality(id as MockupQualityId)}
        primaryLabel={
          isVideoExport
            ? `Export MP4 (${qualitySpec.label})`
            : `Export PNG (${qualitySpec.label})`
        }
        onConfirm={() => {
          if (isVideoExport) {
            void handleExportMp4();
          } else {
            void handleExportPng();
          }
        }}
        secondaryActions={[
          isVideoExport
            ? { label: 'Save Still PNG', onClick: () => void handleExportPng() }
            : { label: 'Export Animated MP4', onClick: () => void handleExportMp4() },
        ]}
        onClose={() => setShowExportModal(false)}
      />
    </>
  );
}