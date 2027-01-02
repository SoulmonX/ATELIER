import { useCallback, useEffect, useRef, useState } from 'react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { ExportOptionsModal } from '../../components/ui/ExportOptionsModal';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { STUDIO_WALLPAPERS, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { formatBytes } from '../../lib/utils';
import { CarouselStage } from './CarouselStage';
import { CarouselInspector } from './CarouselInspector';
import { exportCarouselToZip } from './carouselExporter';
import { loadLibraryItemAsImage, type CarouselLibraryItem } from './carouselLibrary';
import {
  CAROUSEL_QUALITY_PRESETS,
  SLIDE_WIDTH,
  getSlideHeight,
  getVideoSlideFlags,
  type CarouselAspect,
  type CarouselLayer,
  type CarouselQualityId,
} from './types';

const URL_SCOPE = 'tool-carousel';

export function CarouselTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  const [slideCount, setSlideCount] = useState(4);
  const [aspect, setAspect] = useState<CarouselAspect>('4:5');
  const [qualityId, setQualityId] = useState<CarouselQualityId>('1080p-social');
  const [showExportModal, setShowExportModal] = useState(false);
  const [bgColor, setBgColor] = useState('#0F0F12');
  const [wallpaper, setWallpaper] = useState<WallpaperPreset | null>(STUDIO_WALLPAPERS[0]);
  const [maxVideoDurationSec, setMaxVideoDurationSec] = useState(6);
  const [layers, setLayers] = useState<CarouselLayer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(true);
  const [zoom, setZoom] = useState(32);

  const layersRef = useRef(layers);
  layersRef.current = layers;

  const qualityPreset =
    CAROUSEL_QUALITY_PRESETS.find((q) => q.id === qualityId) ?? CAROUSEL_QUALITY_PRESETS[0];

  const videoSlideFlags = getVideoSlideFlags(layers, slideCount);
  const mp4Count = videoSlideFlags.filter(Boolean).length;
  const jpgCount = slideCount - mp4Count;

  useEffect(() => {
    return () => {
      layersRef.current.forEach((l) => {
        if (l.videoEl) {
          l.videoEl.pause();
          l.videoEl.src = '';
        }
      });
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, []);

  useEffect(() => {
    const outW = SLIDE_WIDTH * qualityPreset.scale;
    const outH = getSlideHeight(aspect) * qualityPreset.scale;
    setTelemetry({
      resolution: `${outW}×${outH}`,
      aspect: `${slideCount} SLIDES (${aspect})`,
      detail: `${jpgCount} JPG · ${mp4Count} MP4`,
    });
  }, [slideCount, aspect, qualityPreset, jpgCount, mp4Count, setTelemetry]);

  const handleDeleteLayer = useCallback((id: string) => {
    setLayers((prev) => {
      const target = prev.find((l) => l.id === id);
      const remaining = prev.filter((l) => l.id !== id);
      if (target?.objectUrl && !remaining.some((l) => l.objectUrl === target.objectUrl)) {
        if (target.videoEl) {
          target.videoEl.pause();
          target.videoEl.src = '';
        }
        objectUrlRegistry.revoke(target.objectUrl);
      }
      return remaining;
    });
    setSelectedId((curr) => (curr === id ? null : curr));
  }, []);

  const handleClearAllLayers = useCallback(() => {
    layersRef.current.forEach((l) => {
      if (l.videoEl) {
        l.videoEl.pause();
        l.videoEl.src = '';
      }
    });
    objectUrlRegistry.revokeScope(URL_SCOPE);
    setLayers([]);
    setSelectedId(null);
    pushToast('Cleared all layers from carousel', 'info');
  }, [pushToast]);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.isContentEditable)
      ) {
        return;
      }
      if ((e.key === 'Delete' || e.key === 'Backspace') && selectedId) {
        e.preventDefault();
        handleDeleteLayer(selectedId);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [selectedId, handleDeleteLayer]);

  const handleAddMediaFiles = useCallback(
    (files: File[]) => {
      const slideHeight = getSlideHeight(aspect);

      files.forEach((file, fileIdx) => {
        const objectUrl = objectUrlRegistry.create(file, URL_SCOPE);
        const offset = (layersRef.current.length + fileIdx) * 60;

        if (file.type.startsWith('image/')) {
          const img = new Image();
          img.onload = () => {
            const maxDim = 760;
            const ratio = Math.min(maxDim / img.naturalWidth, maxDim / img.naturalHeight, 1);
            const w = Math.round(img.naturalWidth * ratio);
            const h = Math.round(img.naturalHeight * ratio);
            const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

            const newLayer: CarouselLayer = {
              id,
              kind: 'image',
              name: file.name,
              x: Math.round(SLIDE_WIDTH * 0.65 + offset),
              y: Math.round((slideHeight - h) / 2),
              width: w,
              height: h,
              rotation: 0,
              opacity: 1,
              cornerRadius: 24,
              objectUrl,
              imageEl: img,
            };

            setLayers((prev) => [...prev, newLayer]);
            setSelectedId(id);
          };
          img.onerror = () => {
            objectUrlRegistry.revoke(objectUrl);
            pushToast(`Could not load image ${file.name}`, 'error');
          };
          img.src = objectUrl;
        } else if (file.type.startsWith('video/')) {
          const video = document.createElement('video');
          video.src = objectUrl;
          video.muted = true;
          video.loop = true;
          video.playsInline = true;
          video.crossOrigin = 'anonymous';

          video.onloadedmetadata = () => {
            const maxDim = 760;
            const vw = video.videoWidth || 720;
            const vh = video.videoHeight || 1280;
            const ratio = Math.min(maxDim / vw, maxDim / vh, 1);
            const w = Math.round(vw * ratio);
            const h = Math.round(vh * ratio);
            const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

            if (isPlaying) {
              void video.play().catch(() => {});
            }

            const newLayer: CarouselLayer = {
              id,
              kind: 'video',
              name: file.name,
              x: Math.round(SLIDE_WIDTH * 0.7 + offset),
              y: Math.round((slideHeight - h) / 2),
              width: w,
              height: h,
              rotation: 0,
              opacity: 1,
              cornerRadius: 28,
              objectUrl,
              videoEl: video,
              durationSec: Number.isFinite(video.duration) ? video.duration : 5,
            };

            setLayers((prev) => [...prev, newLayer]);
            setSelectedId(id);
            pushToast(`Added video "${file.name}" — touching slides auto-export as MP4`, 'info');
          };
          video.onerror = () => {
            objectUrlRegistry.revoke(objectUrl);
            pushToast(`Could not load video ${file.name}`, 'error');
          };
        }
      });
    },
    [aspect, isPlaying, pushToast],
  );

  const handleAddLibraryItem = useCallback(
    async (item: CarouselLibraryItem) => {
      try {
        const { objectUrl, imageEl } = await loadLibraryItemAsImage(item, URL_SCOPE);
        const slideHeight = getSlideHeight(aspect);
        const id = `el-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

        const newLayer: CarouselLayer = {
          id,
          kind: 'image',
          name: item.name,
          x: Math.round(SLIDE_WIDTH - item.defaultWidth / 2),
          y: Math.round((slideHeight - item.defaultHeight) / 2),
          width: item.defaultWidth,
          height: item.defaultHeight,
          rotation: 0,
          opacity: 1,
          cornerRadius: 0,
          objectUrl,
          imageEl,
        };

        setLayers((prev) => [...prev, newLayer]);
        setSelectedId(id);
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Failed to add element', 'error');
      }
    },
    [aspect, pushToast],
  );

  const handleAddText = useCallback(() => {
    const id = `txt-${Date.now()}`;
    const newLayer: CarouselLayer = {
      id,
      kind: 'text',
      name: 'Editorial Headline',
      x: Math.round(SLIDE_WIDTH * 0.65),
      y: 180,
      width: 920,
      height: 160,
      rotation: 0,
      opacity: 1,
      cornerRadius: 0,
      text: 'SEAMLESS\nSTORYTELLING',
      fontSize: 96,
      fontFamily: 'Instrument Serif',
      fontStyle: 'normal',
      fill: '#FFFFFF',
      align: 'left',
    };
    setLayers((prev) => [...prev, newLayer]);
    setSelectedId(id);
  }, []);

  const handleUpdateLayer = useCallback((id: string, patch: Partial<CarouselLayer>) => {
    setLayers((prev) => prev.map((l) => (l.id === id ? { ...l, ...patch } : l)));
  }, []);

  const handleMoveLayer = useCallback((id: string, dir: 'up' | 'down') => {
    setLayers((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(targetIdx, 0, item);
      return next;
    });
  }, []);

  const handleDuplicateLayer = useCallback((id: string) => {
    setLayers((prev) => {
      const source = prev.find((l) => l.id === id);
      if (!source) return prev;
      const cloneId = `${source.kind}-${Date.now()}`;
      const clone: CarouselLayer = {
        ...source,
        id: cloneId,
        name: `${source.name} copy`,
        x: source.x + 60,
        y: source.y + 60,
      };
      setSelectedId(cloneId);
      return [...prev, clone];
    });
  }, []);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => {
      const next = !prev;
      layersRef.current.forEach((l) => {
        if (!l.videoEl) return;
        if (next) {
          void l.videoEl.play().catch(() => {});
        } else {
          l.videoEl.pause();
        }
      });
      return next;
    });
  }, []);

  const handleExportZip = useCallback(async () => {
    const controller = new AbortController();
    startExport(
      `Exporting Carousel (${qualityPreset.label})`,
      'Analyzing slide boundaries…',
      () => {
        controller.abort();
      },
    );

    try {
      const result = await exportCarouselToZip({
        slideCount,
        aspect,
        quality: qualityPreset,
        bgColor,
        wallpaper,
        layers: layersRef.current,
        maxVideoDurationSec,
        fps: 30,
        signal: controller.signal,
        onProgress: (pct, stage) => updateExport(pct, stage),
      });

      const filename = `atelier-carousel-${slideCount}slides-${qualityPreset.id}.zip`;
      triggerBlobDownload(result.blob, filename);
      completeExport(
        `Saved ${filename} (${result.jpgCount} JPG, ${result.mp4Count} MP4 · ${formatBytes(result.blob.size)})`,
      );
      pushToast(`Carousel exported at ${qualityPreset.label}`, 'success');
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        pushToast('Carousel export cancelled', 'warning');
      } else {
        const msg = err instanceof Error ? err.message : 'Carousel export failed';
        failExport(msg);
        pushToast(msg, 'error');
      }
    }
  }, [
    slideCount,
    aspect,
    qualityPreset,
    bgColor,
    wallpaper,
    maxVideoDurationSec,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: 'Export ZIP',
      disabled: false,
      action: () => setShowExportModal(true),
    });
  }, [registerExportAction]);

  const selectedLayer = layers.find((l) => l.id === selectedId) ?? null;

  return (
    <>
      <CarouselStage
        slideCount={slideCount}
        aspect={aspect}
        bgColor={bgColor}
        wallpaper={wallpaper}
        layers={layers}
        selectedId={selectedId}
        isPlaying={isPlaying}
        zoom={zoom}
        onZoomChange={setZoom}
        onSelect={setSelectedId}
        onUpdateLayer={handleUpdateLayer}
        onDeleteLayer={handleDeleteLayer}
        onTogglePlay={handleTogglePlay}
        onDropFiles={handleAddMediaFiles}
        onAddText={handleAddText}
      />

      <InspectorPanel title="Carousel Inspector">
        <CarouselInspector
          slideCount={slideCount}
          aspect={aspect}
          bgColor={bgColor}
          wallpaper={wallpaper}
          maxVideoDurationSec={maxVideoDurationSec}
          layers={layers}
          selectedLayer={selectedLayer}
          onSlideCountChange={setSlideCount}
          onAspectChange={setAspect}
          onBgColorChange={setBgColor}
          onWallpaperChange={setWallpaper}
          onMaxVideoDurationChange={setMaxVideoDurationSec}
          onAddMediaFiles={handleAddMediaFiles}
          onAddText={handleAddText}
          onAddLibraryItem={(item) => void handleAddLibraryItem(item)}
          onSelectLayer={setSelectedId}
          onUpdateLayer={handleUpdateLayer}
          onMoveLayer={handleMoveLayer}
          onDuplicateLayer={handleDuplicateLayer}
          onDeleteLayer={handleDeleteLayer}
          onClearAllLayers={handleClearAllLayers}
        />
      </InspectorPanel>

      <ExportOptionsModal
        open={showExportModal}
        title="Export Seamless Carousel"
        subtitle={`${slideCount} slides (${aspect}) · ${jpgCount} JPG, ${mp4Count} MP4`}
        sectionLabel="Export Quality"
        options={CAROUSEL_QUALITY_PRESETS.map((p) => ({
          id: p.id,
          label: p.label,
          spec: p.spec,
        }))}
        selectedId={qualityId}
        onSelect={(id) => setQualityId(id as CarouselQualityId)}
        primaryLabel={`Export ZIP (${qualityPreset.label})`}
        onConfirm={() => void handleExportZip()}
        onClose={() => setShowExportModal(false)}
      />
    </>
  );
}