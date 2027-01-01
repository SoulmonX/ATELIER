import { useCallback, useEffect, useRef, useState } from 'react';
import { Columns2, Download, LayoutGrid, Sparkles } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { InspectorPanel } from '../../components/layout/InspectorPanel';
import { Dropzone } from '../../components/ui/Dropzone';
import { Button } from '../../components/ui/Button';
import { STUDIO_WALLPAPERS } from '../../lib/canvas/wallpapers';
import { objectUrlRegistry, triggerBlobDownload } from '../../lib/media/objectUrlRegistry';
import { formatBytes } from '../../lib/utils';
import { MagicResizeInspector } from './MagicResizeInspector';
import {
  SOCIAL_RATIO_SPECS,
  exportMagicResizePack,
  renderResizedCanvas,
  renderSingleRatioBlob,
  runLocalBgRemoval,
  type BackdropMode,
  type BgModelQuality,
  type ExportImageFormat,
  type SocialRatioId,
  type SocialRatioSpec,
} from './bgRemovalService';

const URL_SCOPE = 'tool-magic-resize';

const CHECKERBOARD_STYLE = {
  backgroundImage:
    'linear-gradient(45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(-45deg, rgba(128,128,128,0.16) 25%, transparent 25%), linear-gradient(45deg, transparent 75%, rgba(128,128,128,0.16) 75%), linear-gradient(-45deg, transparent 75%, rgba(128,128,128,0.16) 75%)',
  backgroundSize: '18px 18px',
  backgroundPosition: '0 0, 0 9px, 9px -9px, -9px 0px',
};

interface RatioCardProps {
  spec: SocialRatioSpec;
  image: HTMLImageElement;
  backdropMode: BackdropMode;
  solidColor: string;
  wallpaper: (typeof STUDIO_WALLPAPERS)[number];
  subjectScalePct: number;
  offsetXPct: number;
  offsetYPct: number;
  dropShadow: boolean;
  selected: boolean;
  onDownloadSingle: (spec: SocialRatioSpec) => void;
}

function RatioPreviewCard({
  spec,
  image,
  backdropMode,
  solidColor,
  wallpaper,
  subjectScalePct,
  offsetXPct,
  offsetYPct,
  dropShadow,
  selected,
  onDownloadSingle,
}: RatioCardProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // Preview at 1/3rd resolution for instant slider responsiveness
    const previewW = Math.round(spec.width / 3);
    const previewH = Math.round(spec.height / 3);
    renderResizedCanvas(canvas, {
      image,
      width: previewW,
      height: previewH,
      backdropMode,
      solidColor,
      wallpaper,
      subjectScalePct,
      offsetXPct,
      offsetYPct,
      dropShadow,
    });
  }, [
    image,
    spec.width,
    spec.height,
    backdropMode,
    solidColor,
    wallpaper,
    subjectScalePct,
    offsetXPct,
    offsetYPct,
    dropShadow,
  ]);

  return (
    <div
      className={`flex flex-col justify-between rounded-2xl border bg-surface/90 p-3 shadow-lg transition-all ${
        selected ? 'border-hairline-strong' : 'border-hairline opacity-50'
      }`}
    >
      <div className="mb-2 flex items-center justify-between">
        <div>
          <span className="font-mono text-xs font-semibold text-ink">{spec.label}</span>
          <span className="ml-2 text-[11px] text-ink-muted">{spec.platform}</span>
        </div>
        <button
          type="button"
          onClick={() => onDownloadSingle(spec)}
          title={`Download ${spec.label}`}
          className="cursor-pointer rounded-md border border-hairline bg-canvas p-1.5 text-ink-secondary transition-colors hover:border-accent hover:text-accent"
        >
          <Download className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        className="flex h-48 w-full items-center justify-center overflow-hidden rounded-xl border border-hairline bg-canvas/70 p-2"
        style={backdropMode === 'transparent' ? CHECKERBOARD_STYLE : undefined}
      >
        <canvas ref={canvasRef} className="max-h-full max-w-full rounded object-contain" />
      </div>

      <div className="mt-2 flex items-center justify-between font-mono text-[10px] text-ink-muted">
        <span>
          {spec.width}×{spec.height}
        </span>
        <span>{backdropMode === 'transparent' ? 'PNG ALPHA' : 'READY'}</span>
      </div>
    </div>
  );
}

export function MagicResizeTool() {
  const {
    setTelemetry,
    registerExportAction,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  } = useStudioStore();

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [originalUrl, setOriginalUrl] = useState<string | null>(null);
  const [originalImg, setOriginalImg] = useState<HTMLImageElement | null>(null);

  const [cutoutUrl, setCutoutUrl] = useState<string | null>(null);
  const [cutoutImg, setCutoutImg] = useState<HTMLImageElement | null>(null);
  const [useCutout, setUseCutout] = useState(true);

  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [removalStage, setRemovalStage] = useState('');
  const [removalProgress, setRemovalProgress] = useState(0);
  const [modelQuality, setModelQuality] = useState<BgModelQuality>('isnet_quint8');

  const [viewMode, setViewMode] = useState<'grid' | 'compare'>('grid');
  const [compareSplit, setCompareSplit] = useState(50);

  const [backdropMode, setBackdropMode] = useState<BackdropMode>('transparent');
  const [solidColor, setSolidColor] = useState('#F5F4F0');
  const [wallpaper, setWallpaper] = useState(STUDIO_WALLPAPERS[0]);
  const [subjectScalePct, setSubjectScalePct] = useState(100);
  const [offsetXPct, setOffsetXPct] = useState(0);
  const [offsetYPct, setOffsetYPct] = useState(0);
  const [dropShadow, setDropShadow] = useState(true);
  const [selectedRatios, setSelectedRatios] = useState<SocialRatioId[]>([
    '16:9',
    '9:16',
    '4:5',
    '1:1',
  ]);
  const [exportFormat, setExportFormat] = useState<ExportImageFormat>('png');

  const activeImage = useCutout && cutoutImg ? cutoutImg : originalImg;

  useEffect(() => {
    return () => {
      objectUrlRegistry.revokeScope(URL_SCOPE);
    };
  }, []);

  useEffect(() => {
    setTelemetry({
      resolution: originalImg
        ? `${originalImg.naturalWidth}×${originalImg.naturalHeight}`
        : 'NO IMAGE',
      aspect: `${selectedRatios.length} RATIOS`,
      detail: cutoutImg ? 'BG REMOVED' : 'LOCAL AI',
    });
  }, [originalImg, selectedRatios.length, cutoutImg, setTelemetry]);

  const handleUploadFile = useCallback(
    (file: File) => {
      objectUrlRegistry.revokeScope(URL_SCOPE);
      const url = objectUrlRegistry.create(file, URL_SCOPE);
      const img = new Image();
      img.onload = () => {
        setSourceFile(file);
        setOriginalUrl(url);
        setOriginalImg(img);
        setCutoutUrl(null);
        setCutoutImg(null);
        setUseCutout(true);
        setViewMode('grid');
        pushToast(`Loaded ${file.name} (${img.naturalWidth}×${img.naturalHeight})`, 'success');
      };
      img.onerror = () => {
        objectUrlRegistry.revoke(url);
        pushToast(`Could not load ${file.name}`, 'error');
      };
      img.src = url;
    },
    [pushToast],
  );

  const handleClearImage = useCallback(() => {
    objectUrlRegistry.revokeScope(URL_SCOPE);
    setSourceFile(null);
    setOriginalUrl(null);
    setOriginalImg(null);
    setCutoutUrl(null);
    setCutoutImg(null);
    setViewMode('grid');
  }, []);

  const handleRunBgRemoval = useCallback(async () => {
    if (!sourceFile) return;
    setIsRemovingBg(true);
    setRemovalProgress(5);
    setRemovalStage('Initializing local ONNX model…');

    try {
      const pngBlob = await runLocalBgRemoval(sourceFile, modelQuality, (pct, stage) => {
        setRemovalProgress(pct);
        setRemovalStage(stage);
      });

      if (cutoutUrl) objectUrlRegistry.revoke(cutoutUrl);
      const url = objectUrlRegistry.create(pngBlob, URL_SCOPE);

      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          setCutoutUrl(url);
          setCutoutImg(img);
          setUseCutout(true);
          setViewMode('compare');
          resolve();
        };
        img.onerror = () => reject(new Error('Failed to decode transparent cutout PNG'));
        img.src = url;
      });

      pushToast('Background removed 100% locally!', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Background removal failed';
      pushToast(msg, 'error');
    } finally {
      setIsRemovingBg(false);
    }
  }, [sourceFile, modelQuality, cutoutUrl, pushToast]);

  const handleToggleRatio = useCallback((id: SocialRatioId) => {
    setSelectedRatios((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((r) => r !== id) : prev;
      }
      return [...prev, id];
    });
  }, []);

  const handleDownloadSingle = useCallback(
    async (spec: SocialRatioSpec) => {
      if (!activeImage) return;
      try {
        const blob = await renderSingleRatioBlob(spec, exportFormat, {
          image: activeImage,
          backdropMode,
          solidColor,
          wallpaper,
          subjectScalePct,
          offsetXPct,
          offsetYPct,
          dropShadow,
        });
        const ext = backdropMode === 'transparent' ? 'png' : exportFormat;
        triggerBlobDownload(blob, `atelier-${spec.id.replace(':', 'x')}.${ext}`);
        pushToast(`Downloaded ${spec.label} (${formatBytes(blob.size)})`, 'success');
      } catch (err) {
        pushToast(err instanceof Error ? err.message : 'Export failed', 'error');
      }
    },
    [
      activeImage,
      exportFormat,
      backdropMode,
      solidColor,
      wallpaper,
      subjectScalePct,
      offsetXPct,
      offsetYPct,
      dropShadow,
      pushToast,
    ],
  );

  const handleExportZipPack = useCallback(async () => {
    if (!activeImage || !sourceFile) return;

    startExport('Exporting Magic Resize Pack', 'Rendering selected social aspect ratios…');
    try {
      const result = await exportMagicResizePack({
        baseName: sourceFile.name,
        selectedRatios,
        format: exportFormat,
        renderOpts: {
          image: activeImage,
          backdropMode,
          solidColor,
          wallpaper,
          subjectScalePct,
          offsetXPct,
          offsetYPct,
          dropShadow,
        },
        onProgress: (pct, stage) => updateExport(pct, stage),
      });

      const filename = `atelier-magic-resize-${result.count}x.zip`;
      triggerBlobDownload(result.blob, filename);
      completeExport(`Saved ${filename} (${formatBytes(result.blob.size)})`);
      pushToast(`Exported ${result.count} resized assets in ZIP`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Magic Resize export failed';
      failExport(msg);
      pushToast(msg, 'error');
    }
  }, [
    activeImage,
    sourceFile,
    selectedRatios,
    exportFormat,
    backdropMode,
    solidColor,
    wallpaper,
    subjectScalePct,
    offsetXPct,
    offsetYPct,
    dropShadow,
    startExport,
    updateExport,
    completeExport,
    failExport,
    pushToast,
  ]);

  useEffect(() => {
    registerExportAction({
      label: `Export ZIP (${selectedRatios.length})`,
      disabled: !activeImage || isRemovingBg,
      action: () => {
        void handleExportZipPack();
      },
    });
  }, [activeImage, isRemovingBg, selectedRatios.length, registerExportAction, handleExportZipPack]);

  return (
    <>
      <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden p-5 pb-24">
        {!activeImage ? (
          <div className="flex flex-1 items-center justify-center">
            <div className="w-full max-w-lg space-y-5">
              <div className="text-center">
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">
                  100% Client-Side AI Segmentation
                </span>
                <h1 className="mt-1 font-serif text-4xl text-ink">
                  Magic Resize &amp; Transparent BG
                </h1>
                <p className="mt-1.5 text-xs text-ink-secondary">
                  Remove backgrounds locally with zero uploads, then export crisp 16:9, 9:16, 4:5,
                  and 1:1 social assets in one ZIP.
                </p>
              </div>
              <Dropzone
                accept="image/*"
                title="Drop any portrait, product, or graphic"
                subtitle="Runs locally via WebAssembly / WebGPU"
                onFiles={(files) => files[0] && handleUploadFile(files[0])}
              />
            </div>
          </div>
        ) : (
          <>
            {/* Top Stage Mode Switcher */}
            <div className="mb-4 flex items-center justify-between">
              <div className="studio-glass flex items-center gap-1 rounded-xl border border-hairline p-1">
                <Button
                  variant={viewMode === 'grid' ? 'primary' : 'ghost'}
                  size="sm"
                  onClick={() => setViewMode('grid')}
                  icon={<LayoutGrid className="h-3.5 w-3.5" />}
                >
                  4-Ratio Pack
                </Button>
                <Button
                  variant={viewMode === 'compare' ? 'primary' : 'ghost'}
                  size="sm"
                  disabled={!cutoutUrl}
                  onClick={() => setViewMode('compare')}
                  icon={<Columns2 className="h-3.5 w-3.5" />}
                >
                  Before / After
                </Button>
              </div>

              {!cutoutUrl && (
                <Button
                  variant="primary"
                  size="sm"
                  disabled={isRemovingBg}
                  onClick={() => void handleRunBgRemoval()}
                  icon={<Sparkles className="h-3.5 w-3.5" />}
                >
                  {isRemovingBg ? `Processing ${removalProgress}%…` : 'Remove Background'}
                </Button>
              )}
            </div>

            {/* Stage Content */}
            {viewMode === 'compare' && originalUrl && cutoutUrl ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-4">
                <div
                  className="relative max-h-[60vh] overflow-hidden rounded-2xl border border-hairline-strong shadow-2xl select-none"
                  style={CHECKERBOARD_STYLE}
                >
                  <img
                    src={cutoutUrl}
                    alt="Transparent cutout"
                    className="block max-h-[60vh] w-auto object-contain"
                  />
                  <div
                    className="pointer-events-none absolute inset-0 overflow-hidden"
                    style={{ clipPath: `inset(0 ${100 - compareSplit}% 0 0)` }}
                  >
                    <img
                      src={originalUrl}
                      alt="Original image"
                      className="block h-full w-full object-contain"
                    />
                  </div>
                  <div
                    className="pointer-events-none absolute inset-y-0 w-0.5 bg-accent shadow-[0_0_12px_rgba(255,77,0,0.9)]"
                    style={{ left: `${compareSplit}%` }}
                  />
                  <span className="pointer-events-none absolute top-3 left-3 rounded bg-black/70 px-2 py-0.5 font-mono text-[10px] text-white">
                    ORIGINAL
                  </span>
                  <span className="pointer-events-none absolute top-3 right-3 rounded bg-accent px-2 py-0.5 font-mono text-[10px] text-white">
                    TRANSPARENT PNG
                  </span>
                </div>

                <div className="studio-glass flex w-full max-w-sm items-center gap-3 rounded-xl border border-hairline px-3.5 py-2">
                  <span className="font-mono text-[10px] text-ink-muted">SPLIT</span>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={compareSplit}
                    onChange={(e) => setCompareSplit(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-accent"
                  />
                  <span className="w-8 text-right font-mono text-[10px] text-ink">
                    {compareSplit}%
                  </span>
                </div>
              </div>
            ) : (
              <div className="grid flex-1 grid-cols-1 gap-4 overflow-y-auto pr-1 sm:grid-cols-2">
                {SOCIAL_RATIO_SPECS.map((spec) => (
                  <RatioPreviewCard
                    key={spec.id}
                    spec={spec}
                    image={activeImage}
                    backdropMode={backdropMode}
                    solidColor={solidColor}
                    wallpaper={wallpaper}
                    subjectScalePct={subjectScalePct}
                    offsetXPct={offsetXPct}
                    offsetYPct={offsetYPct}
                    dropShadow={dropShadow}
                    selected={selectedRatios.includes(spec.id)}
                    onDownloadSingle={(s) => void handleDownloadSingle(s)}
                  />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <InspectorPanel title="Magic Resize Inspector">
        <MagicResizeInspector
          fileName={sourceFile?.name ?? null}
          hasCutout={Boolean(cutoutImg)}
          useCutout={useCutout}
          isRemovingBg={isRemovingBg}
          removalStage={removalStage}
          removalProgress={removalProgress}
          modelQuality={modelQuality}
          backdropMode={backdropMode}
          solidColor={solidColor}
          wallpaper={wallpaper}
          subjectScalePct={subjectScalePct}
          offsetXPct={offsetXPct}
          offsetYPct={offsetYPct}
          dropShadow={dropShadow}
          selectedRatios={selectedRatios}
          exportFormat={exportFormat}
          onUploadFile={handleUploadFile}
          onClearImage={handleClearImage}
          onModelQualityChange={setModelQuality}
          onRunBgRemoval={() => void handleRunBgRemoval()}
          onUseCutoutChange={setUseCutout}
          onBackdropModeChange={setBackdropMode}
          onSolidColorChange={setSolidColor}
          onWallpaperChange={setWallpaper}
          onSubjectScaleChange={setSubjectScalePct}
          onOffsetXChange={setOffsetXPct}
          onOffsetYChange={setOffsetYPct}
          onDropShadowChange={setDropShadow}
          onToggleRatio={handleToggleRatio}
          onExportFormatChange={setExportFormat}
        />
      </InspectorPanel>
    </>
  );
}