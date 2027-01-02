import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Pause, Play, RotateCcw } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Button } from '../../components/ui/Button';
import { ExportOptionsModal } from '../../components/ui/ExportOptionsModal';
import { encodeCanvasAnimationToMp4 } from '../../lib/media/mp4Encoder';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes, formatDuration } from '../../lib/utils';
import {
  STORY_QUALITIES,
  StoryFramesInspector,
  type StoryQualityId,
} from './StoryFramesInspector';
import {
  STORY_FILTERS,
  STORY_PALETTES,
  buildFilmGrainCache,
  renderStoryFrame,
  type StoryFilterId,
  type StoryMediaSlot,
  type StoryPaletteId,
  type StoryTemplateId,
} from './frameTemplates';

const URL_SCOPE = 'tool-story-frames';
const OUT_WIDTH = 1080;
const OUT_HEIGHT = 1920;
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

export function StoryFramesTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  const [templateId, setTemplateId] = useState<StoryTemplateId>('polaroid');
  const [paletteId, setPaletteId] = useState<StoryPaletteId>('warm-paper');
  const [filterId, setFilterId] = useState<StoryFilterId>('none');
  const [textScalePct, setTextScalePct] = useState(100);
  const [slot1, setSlot1] = useState<StoryMediaSlot | null>(null);
  const [slot2, setSlot2] = useState<StoryMediaSlot | null>(null);
  const [headline, setHeadline] = useState('The Quiet Edit');
  const [caption, setCaption] = useState('Golden hour in the studio');
  const [dateStamp, setDateStamp] = useState('01 · 01 · 27');
  const [showDateStamp, setShowDateStamp] = useState(true);
  const [enableMotion, setEnableMotion] = useState(true);
  const [enableGrain, setEnableGrain] = useState(true);
  const [durationSec, setDurationSec] = useState(6);
  const [qualityId, setQualityId] = useState<StoryQualityId>('1080p30');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(true);
  const [uiTimeSec, setUiTimeSec] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timeSecRef = useRef(0);
  const isPlayingRef = useRef(true);
  const slot1Ref = useRef(slot1);
  const slot2Ref = useRef(slot2);
  slot1Ref.current = slot1;
  slot2Ref.current = slot2;

  const grainCanvas = useMemo(() => buildFilmGrainCache(), []);
  const palette = STORY_PALETTES.find((p) => p.id === paletteId) ?? STORY_PALETTES[0];
  const filterPreset = STORY_FILTERS.find((f) => f.id === filterId) ?? STORY_FILTERS[0];
  const qualitySpec = STORY_QUALITIES.find((q) => q.id === qualityId) ?? STORY_QUALITIES[0];

  const exportWidth = OUT_WIDTH * qualitySpec.scale;
  const exportHeight = OUT_HEIGHT * qualitySpec.scale;

  const renderRef = useRef({
    templateId,
    palette,
    filterCss: filterPreset.cssFilter,
    textScalePct,
    slot1,
    slot2,
    headline,
    caption,
    dateStamp,
    showDateStamp,
    enableMotion,
    enableGrain,
    grainCanvas,
    durationSec,
  });
  renderRef.current = {
    templateId,
    palette,
    filterCss: filterPreset.cssFilter,
    textScalePct,
    slot1,
    slot2,
    headline,
    caption,
    dateStamp,
    showDateStamp,
    enableMotion,
    enableGrain,
    grainCanvas,
    durationSec,
  };

  useEffect(() => {
    setTelemetry({
      resolution: `${exportWidth}×${exportHeight}`,
      aspect: '9:16 STORY',
      detail: `${durationSec}s · ${filterPreset.name.toUpperCase()}`,
    });
  }, [exportWidth, exportHeight, durationSec, filterPreset.name, setTelemetry]);

  useEffect(() => {
    return () => {
      [slot1Ref.current, slot2Ref.current].forEach((s) => {
        if (s?.videoEl) {
          s.videoEl.pause();
          s.videoEl.src = '';
        }
      });
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, []);

  const handleClearSlot = useCallback((slotNum: 1 | 2) => {
    const target = slotNum === 1 ? slot1Ref.current : slot2Ref.current;
    if (target) {
      if (target.videoEl) {
        target.videoEl.pause();
        target.videoEl.src = '';
      }
      objectUrlRegistry.revoke(target.objectUrl);
    }
    if (slotNum === 1) setSlot1(null);
    else setSlot2(null);
  }, []);

  const handleSlotFile = useCallback(
    (slotNum: 1 | 2, file: File) => {
      handleClearSlot(slotNum);
      const url = objectUrlRegistry.create(file, URL_SCOPE);

      if (file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          const slot: StoryMediaSlot = {
            kind: 'image',
            name: file.name,
            objectUrl: url,
            imageEl: img,
          };
          if (slotNum === 1) setSlot1(slot);
          else setSlot2(slot);
          timeSecRef.current = 0;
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
          const slot: StoryMediaSlot = {
            kind: 'video',
            name: file.name,
            objectUrl: url,
            videoEl: video,
            durationSec: Number.isFinite(video.duration) ? video.duration : 6,
          };
          if (slotNum === 1) setSlot1(slot);
          else setSlot2(slot);
          timeSecRef.current = 0;
        };
        video.onerror = () => {
          objectUrlRegistry.revoke(url);
          pushToast(`Could not load video ${file.name}`, 'error');
        };
      }
    },
    [handleClearSlot, pushToast],
  );

  useEffect(() => {
    let rafId = 0;
    let prevMs = performance.now();
    let lastUiMs = 0;

    const tick = (nowMs: number) => {
      rafId = window.requestAnimationFrame(tick);
      const dtSec = Math.min(0.1, (nowMs - prevMs) / 1000);
      prevMs = nowMs;

      const p = renderRef.current;
      if (isPlayingRef.current) {
        timeSecRef.current = (timeSecRef.current + dtSec) % p.durationSec;
        if (nowMs - lastUiMs > 120) {
          lastUiMs = nowMs;
          setUiTimeSec(timeSecRef.current);
        }
      }

      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      renderStoryFrame(ctx, {
        width: OUT_WIDTH,
        height: OUT_HEIGHT,
        scale: PREVIEW_SCALE,
        templateId: p.templateId,
        palette: p.palette,
        filterCss: p.filterCss,
        textScalePct: p.textScalePct,
        slot1: p.slot1,
        slot2: p.slot2,
        headline: p.headline,
        caption: p.caption,
        dateStamp: p.dateStamp,
        showDateStamp: p.showDateStamp,
        enableMotion: p.enableMotion,
        enableGrain: p.enableGrain,
        grainCanvas: p.grainCanvas,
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
    [slot1Ref.current, slot2Ref.current].forEach((s) => {
      if (!s?.videoEl) return;
      if (next) void s.videoEl.play().catch(() => {});
      else s.videoEl.pause();
    });
  }, []);

  const handleSaveStillPng = useCallback(async () => {
    const c = document.createElement('canvas');
    c.width = exportWidth;
    c.height = exportHeight;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    renderStoryFrame(ctx, {
      width: OUT_WIDTH,
      height: OUT_HEIGHT,
      scale: qualitySpec.scale,
      templateId,
      palette,
      filterCss: filterPreset.cssFilter,
      textScalePct,
      slot1,
      slot2,
      headline,
      caption,
      dateStamp,
      showDateStamp,
      enableMotion: false,
      enableGrain,
      grainCanvas,
      timeSec: durationSec,
      durationSec,
    });

    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
    if (blob) {
      const tag = qualitySpec.scale === 2 ? '4k' : '1080p';
      triggerBlobDownload(blob, `atelier-story-${templateId}-${tag}.png`);
      pushToast(`Saved ${exportWidth}×${exportHeight} PNG (${formatBytes(blob.size)})`, 'success');
    }
  }, [
    exportWidth,
    exportHeight,
    qualitySpec.scale,
    templateId,
    palette,
    filterPreset.cssFilter,
    textScalePct,
    slot1,
    slot2,
    headline,
    caption,
    dateStamp,
    showDateStamp,
    enableGrain,
    grainCanvas,
    durationSec,
    pushToast,
  ]);

  const handleExportMp4 = useCallback(async () => {
    const controller = new AbortController();
    const videos = [slot1Ref.current, slot2Ref.current].filter(
      (s): s is StoryMediaSlot => Boolean(s && s.kind === 'video' && s.videoEl),
    );
    const wasPlaying = isPlayingRef.current;
    isPlayingRef.current = false;
    setIsPlaying(false);
    videos.forEach((v) => v.videoEl?.pause());

    startExport(
      `Exporting ${qualitySpec.label} Story (${templateId})`,
      `Preparing ${exportWidth}×${exportHeight} canvas…`,
      () => {
        controller.abort();
      },
    );

    try {
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = exportWidth;
      exportCanvas.height = exportHeight;

      const mp4Blob = await encodeCanvasAnimationToMp4({
        canvas: exportCanvas,
        fps: qualitySpec.fps,
        durationSec,
        bitrate: qualitySpec.bitrate,
        signal: controller.signal,
        onProgress: (pct, stage) => updateExport(pct, stage),
        renderFrame: async (ctx, timeSec) => {
          await Promise.all(
            videos.map((v) => (v.videoEl ? seekVideo(v.videoEl, timeSec) : Promise.resolve())),
          );
          renderStoryFrame(ctx, {
            width: OUT_WIDTH,
            height: OUT_HEIGHT,
            scale: qualitySpec.scale,
            templateId,
            palette,
            filterCss: filterPreset.cssFilter,
            textScalePct,
            slot1: slot1Ref.current,
            slot2: slot2Ref.current,
            headline,
            caption,
            dateStamp,
            showDateStamp,
            enableMotion,
            enableGrain,
            grainCanvas,
            timeSec,
            durationSec,
          });
        },
      });

      const tag = qualitySpec.scale === 2 ? '4k' : '1080p';
      const filename = `atelier-story-${templateId}-${tag}.mp4`;
      triggerBlobDownload(mp4Blob, filename);
      completeExport(`Saved ${filename} (${formatBytes(mp4Blob.size)})`);
      pushToast(`Exported ${exportWidth}×${exportHeight} Story MP4 (${formatBytes(mp4Blob.size)})`, 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast('Story export cancelled', 'warning');
      } else {
        const msg = err instanceof Error ? err.message : 'Story export failed';
        failExport(msg);
        pushToast(msg, 'error');
      }
    } finally {
      if (wasPlaying) {
        isPlayingRef.current = true;
        setIsPlaying(true);
        videos.forEach((v) => void v.videoEl?.play().catch(() => {}));
      }
    }
  }, [
    templateId,
    palette,
    filterPreset.cssFilter,
    textScalePct,
    headline,
    caption,
    dateStamp,
    showDateStamp,
    enableMotion,
    enableGrain,
    grainCanvas,
    durationSec,
    qualitySpec,
    exportWidth,
    exportHeight,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: 'Export Story',
      disabled: false,
      action: () => setExportDialogOpen(true),
    });
  }, [registerExportAction]);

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

        <div className="studio-glass mt-3 flex shrink-0 items-center gap-2 rounded-xl border border-hairline px-3 py-1.5">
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
              timeSecRef.current = 0;
              setUiTimeSec(0);
            }}
            icon={<RotateCcw className="h-3.5 w-3.5" />}
            aria-label="Replay entrance"
          />
          <span className="px-2 font-mono text-[11px] text-ink-secondary">
            {formatDuration(uiTimeSec)} / {formatDuration(durationSec)}
          </span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void handleSaveStillPng()}
            icon={<Camera className="h-3.5 w-3.5" />}
          >
            Save PNG
          </Button>
        </div>
      </div>

      <InspectorPanel title="Story Frames">
        <StoryFramesInspector
          templateId={templateId}
          paletteId={paletteId}
          filterId={filterId}
          textScalePct={textScalePct}
          slot1={slot1}
          slot2={slot2}
          headline={headline}
          caption={caption}
          dateStamp={dateStamp}
          showDateStamp={showDateStamp}
          enableMotion={enableMotion}
          enableGrain={enableGrain}
          durationSec={durationSec}
          onTemplateChange={(id) => {
            setTemplateId(id);
            timeSecRef.current = 0;
          }}
          onPaletteChange={setPaletteId}
          onFilterChange={setFilterId}
          onTextScaleChange={setTextScalePct}
          onSlotFile={handleSlotFile}
          onClearSlot={handleClearSlot}
          onHeadlineChange={setHeadline}
          onCaptionChange={setCaption}
          onDateStampChange={setDateStamp}
          onShowDateStampChange={setShowDateStamp}
          onEnableMotionChange={setEnableMotion}
          onEnableGrainChange={setEnableGrain}
          onDurationChange={setDurationSec}
        />
      </InspectorPanel>

      <ExportOptionsModal
        open={exportDialogOpen}
        title="Export Story Frame"
        subtitle={`${exportWidth}×${exportHeight} · ${durationSec}s animated story`}
        sectionLabel="Export Quality"
        options={STORY_QUALITIES.map((q) => ({
          id: q.id,
          label: q.label,
          spec: q.spec,
        }))}
        selectedId={qualityId}
        onSelect={(id) => setQualityId(id as StoryQualityId)}
        primaryLabel={`Export ${qualitySpec.label} MP4`}
        onConfirm={() => void handleExportMp4()}
        secondaryActions={[
          { label: `Save ${qualitySpec.scale === 2 ? '4K' : '1080p'} PNG`, onClick: () => void handleSaveStillPng() },
        ]}
        onClose={() => setExportDialogOpen(false)}
      />
    </>
  );
}