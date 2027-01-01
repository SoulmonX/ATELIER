import { useEffect, useRef, useState, type DragEvent } from 'react';
import Konva from 'konva';
import {
  Stage,
  Layer,
  Rect,
  Line,
  Image as KonvaImage,
  Text as KonvaText,
  Transformer,
  Group,
} from 'react-konva';
import { Play, Pause, Plus, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import type { WallpaperPreset } from '../../lib/canvas/wallpapers';
import { Button } from '../../components/ui/Button';
import {
  SLIDE_WIDTH,
  getSlideHeight,
  getVideoSlideFlags,
  type CarouselAspect,
  type CarouselLayer,
} from './types';

interface CarouselStageProps {
  slideCount: number;
  aspect: CarouselAspect;
  bgColor: string;
  wallpaper: WallpaperPreset | null;
  layers: CarouselLayer[];
  selectedId: string | null;
  isPlaying: boolean;
  zoom: number;
  onZoomChange: (zoom: number) => void;
  onSelect: (id: string | null) => void;
  onUpdateLayer: (id: string, patch: Partial<CarouselLayer>) => void;
  onDeleteLayer: (id: string) => void;
  onTogglePlay: () => void;
  onDropFiles: (files: File[]) => void;
  onAddText: () => void;
}

export function CarouselStage({
  slideCount,
  aspect,
  bgColor,
  wallpaper,
  layers,
  selectedId,
  isPlaying,
  zoom,
  onZoomChange,
  onSelect,
  onUpdateLayer,
  onDeleteLayer,
  onTogglePlay,
  onDropFiles,
  onAddText,
}: CarouselStageProps) {
  const layerRef = useRef<Konva.Layer | null>(null);
  const trRef = useRef<Konva.Transformer | null>(null);
  const nodeRefs = useRef<Record<string, Konva.Node | null>>({});
  const [isDragOver, setIsDragOver] = useState(false);

  const slideHeight = getSlideHeight(aspect);
  const totalWidth = slideCount * SLIDE_WIDTH;
  const scale = zoom / 100;
  const stageWidth = Math.round(totalWidth * scale);
  const stageHeight = Math.round(slideHeight * scale);

  const videoSlideFlags = getVideoSlideFlags(layers, slideCount);
  const hasVideos = layers.some((l) => l.kind === 'video');

  useEffect(() => {
    const tr = trRef.current;
    if (!tr) return;
    const node = selectedId ? nodeRefs.current[selectedId] : null;
    if (node) {
      tr.nodes([node]);
    } else {
      tr.nodes([]);
    }
    tr.getLayer()?.batchDraw();
  }, [selectedId, layers]);

  useEffect(() => {
    const layer = layerRef.current;
    if (!layer || !hasVideos || !isPlaying) return;

    const anim = new Konva.Animation(() => {
      // Layer redraws automatically on each tick
    }, layer);

    anim.start();
    return () => {
      anim.stop();
    };
  }, [hasVideos, isPlaying]);

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (!isDragOver) setIsDragOver(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const files = Array.from(e.dataTransfer.files).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/'),
    );
    if (files.length > 0) {
      onDropFiles(files);
    }
  };

  const gradientProps = (() => {
    if (!wallpaper) return { fill: bgColor };
    const rad = (wallpaper.angleDeg * Math.PI) / 180;
    const cx = totalWidth / 2;
    const cy = slideHeight / 2;
    const len = Math.hypot(totalWidth, slideHeight) / 2;
    return {
      fillLinearGradientStartPoint: {
        x: cx - Math.cos(rad) * len,
        y: cy - Math.sin(rad) * len,
      },
      fillLinearGradientEndPoint: {
        x: cx + Math.cos(rad) * len,
        y: cy + Math.sin(rad) * len,
      },
      fillLinearGradientColorStops: [
        0,
        wallpaper.stops[0],
        0.55,
        wallpaper.stops[1],
        1,
        wallpaper.stops[2],
      ],
    };
  })();

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className="relative flex min-w-0 flex-1 flex-col overflow-hidden pb-20"
    >
      {/* Top Floating Stage Toolbar */}
      <div className="z-10 flex items-center justify-between px-4 pt-3">
        <div className="studio-glass flex items-center gap-1.5 rounded-xl border border-hairline px-2 py-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onZoomChange(Math.max(15, zoom - 5))}
            icon={<ZoomOut className="h-3.5 w-3.5" />}
            aria-label="Zoom out"
          />
          <span className="min-w-10 text-center font-mono text-[11px] text-ink">
            {zoom}%
          </span>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onZoomChange(Math.min(75, zoom + 5))}
            icon={<ZoomIn className="h-3.5 w-3.5" />}
            aria-label="Zoom in"
          />
        </div>

        <div className="studio-glass flex items-center gap-1.5 rounded-xl border border-hairline px-2 py-1">
          {hasVideos && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onTogglePlay}
              icon={
                isPlaying ? (
                  <Pause className="h-3.5 w-3.5 text-accent" />
                ) : (
                  <Play className="h-3.5 w-3.5 text-accent" />
                )
              }
            >
              {isPlaying ? 'Pause' : 'Play'}
            </Button>
          )}
          <Button
            variant="secondary"
            size="sm"
            onClick={onAddText}
            icon={<Plus className="h-3.5 w-3.5" />}
          >
            Add Text
          </Button>
          {selectedId && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => onDeleteLayer(selectedId)}
              icon={<Trash2 className="h-3.5 w-3.5" />}
            >
              Delete
            </Button>
          )}
        </div>
      </div>

      {/* Horizontally Scrollable Continuous Canvas Viewport */}
      <div className="flex flex-1 items-center overflow-x-auto overflow-y-auto px-10 py-6">
        <div className="mx-auto flex flex-col gap-2">
          {/* Slide Header Badges (JPG vs MP4 smart indicator) */}
          <div className="flex" style={{ width: stageWidth }}>
            {Array.from({ length: slideCount }).map((_, idx) => {
              const isMp4 = videoSlideFlags[idx];
              return (
                <div
                  key={idx}
                  style={{ width: SLIDE_WIDTH * scale }}
                  className="flex items-center justify-between px-2 font-mono text-[10px]"
                >
                  <span className="text-ink-muted">
                    SLIDE {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span
                    className={
                      isMp4
                        ? 'rounded bg-accent/20 px-1.5 py-0.5 font-semibold text-accent'
                        : 'rounded bg-elevated px-1.5 py-0.5 text-ink-secondary'
                    }
                  >
                    {isMp4 ? 'MP4' : 'JPG'}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Konva Continuous Multi-Slide Stage */}
          <div
            className={`relative rounded-xl border transition-colors ${
              isDragOver
                ? 'border-accent ring-2 ring-accent/40'
                : 'border-hairline-strong shadow-[0_24px_60px_rgba(0,0,0,0.45)]'
            }`}
            style={{ width: stageWidth, height: stageHeight }}
          >
            <Stage
              width={stageWidth}
              height={stageHeight}
              scaleX={scale}
              scaleY={scale}
              onMouseDown={(e) => {
                if (e.target === e.target.getStage() || e.target.name() === 'bg-rect') {
                  onSelect(null);
                }
              }}
            >
              <Layer ref={layerRef}>
                {/* Continuous Backdrop */}
                <Rect
                  name="bg-rect"
                  x={0}
                  y={0}
                  width={totalWidth}
                  height={slideHeight}
                  {...gradientProps}
                />

                {/* User Media & Text Layers */}
                {layers.map((layer) => {
                  if (layer.kind === 'image' && layer.imageEl) {
                    return (
                      <Group
                        key={layer.id}
                        ref={(node) => {
                          nodeRefs.current[layer.id] = node;
                        }}
                        x={layer.x}
                        y={layer.y}
                        width={layer.width}
                        height={layer.height}
                        rotation={layer.rotation}
                        opacity={layer.opacity}
                        draggable
                        onClick={() => onSelect(layer.id)}
                        onTap={() => onSelect(layer.id)}
                        onDragEnd={(e) => {
                          onUpdateLayer(layer.id, {
                            x: Math.round(e.target.x()),
                            y: Math.round(e.target.y()),
                          });
                        }}
                        onTransformEnd={(e) => {
                          const node = e.target;
                          const sx = node.scaleX();
                          const sy = node.scaleY();
                          node.scaleX(1);
                          node.scaleY(1);
                          onUpdateLayer(layer.id, {
                            x: Math.round(node.x()),
                            y: Math.round(node.y()),
                            width: Math.max(40, Math.round(layer.width * sx)),
                            height: Math.max(40, Math.round(layer.height * sy)),
                            rotation: Math.round(node.rotation()),
                          });
                        }}
                        clipFunc={(ctx) => {
                          const r = Math.min(layer.cornerRadius, layer.width / 2, layer.height / 2);
                          ctx.beginPath();
                          ctx.moveTo(r, 0);
                          ctx.arcTo(layer.width, 0, layer.width, layer.height, r);
                          ctx.arcTo(layer.width, layer.height, 0, layer.height, r);
                          ctx.arcTo(0, layer.height, 0, 0, r);
                          ctx.arcTo(0, 0, layer.width, 0, r);
                          ctx.closePath();
                        }}
                      >
                        <KonvaImage
                          image={layer.imageEl}
                          width={layer.width}
                          height={layer.height}
                        />
                      </Group>
                    );
                  }

                  if (layer.kind === 'video' && layer.videoEl) {
                    return (
                      <Group
                        key={layer.id}
                        ref={(node) => {
                          nodeRefs.current[layer.id] = node;
                        }}
                        x={layer.x}
                        y={layer.y}
                        width={layer.width}
                        height={layer.height}
                        rotation={layer.rotation}
                        opacity={layer.opacity}
                        draggable
                        onClick={() => onSelect(layer.id)}
                        onTap={() => onSelect(layer.id)}
                        onDragEnd={(e) => {
                          onUpdateLayer(layer.id, {
                            x: Math.round(e.target.x()),
                            y: Math.round(e.target.y()),
                          });
                        }}
                        onTransformEnd={(e) => {
                          const node = e.target;
                          const sx = node.scaleX();
                          const sy = node.scaleY();
                          node.scaleX(1);
                          node.scaleY(1);
                          onUpdateLayer(layer.id, {
                            x: Math.round(node.x()),
                            y: Math.round(node.y()),
                            width: Math.max(60, Math.round(layer.width * sx)),
                            height: Math.max(60, Math.round(layer.height * sy)),
                            rotation: Math.round(node.rotation()),
                          });
                        }}
                        clipFunc={(ctx) => {
                          const r = Math.min(layer.cornerRadius, layer.width / 2, layer.height / 2);
                          ctx.beginPath();
                          ctx.moveTo(r, 0);
                          ctx.arcTo(layer.width, 0, layer.width, layer.height, r);
                          ctx.arcTo(layer.width, layer.height, 0, layer.height, r);
                          ctx.arcTo(0, layer.height, 0, 0, r);
                          ctx.arcTo(0, 0, layer.width, 0, r);
                          ctx.closePath();
                        }}
                      >
                        <KonvaImage
                          image={layer.videoEl}
                          width={layer.width}
                          height={layer.height}
                        />
                      </Group>
                    );
                  }

                  if (layer.kind === 'text') {
                    return (
                      <KonvaText
                        key={layer.id}
                        ref={(node) => {
                          nodeRefs.current[layer.id] = node;
                        }}
                        x={layer.x}
                        y={layer.y}
                        width={layer.width}
                        rotation={layer.rotation}
                        opacity={layer.opacity}
                        text={layer.text ?? ''}
                        fontSize={layer.fontSize ?? 72}
                        fontFamily={layer.fontFamily ?? 'Inter'}
                        fontStyle={layer.fontStyle ?? 'bold'}
                        fill={layer.fill ?? '#FFFFFF'}
                        align={layer.align ?? 'left'}
                        lineHeight={1.15}
                        draggable
                        onClick={() => onSelect(layer.id)}
                        onTap={() => onSelect(layer.id)}
                        onDragEnd={(e) => {
                          onUpdateLayer(layer.id, {
                            x: Math.round(e.target.x()),
                            y: Math.round(e.target.y()),
                          });
                        }}
                        onTransformEnd={(e) => {
                          const node = e.target;
                          const sx = node.scaleX();
                          node.scaleX(1);
                          node.scaleY(1);
                          onUpdateLayer(layer.id, {
                            x: Math.round(node.x()),
                            y: Math.round(node.y()),
                            width: Math.max(120, Math.round(layer.width * sx)),
                            fontSize: Math.max(
                              18,
                              Math.round((layer.fontSize ?? 72) * sx),
                            ),
                            rotation: Math.round(node.rotation()),
                          });
                        }}
                      />
                    );
                  }

                  return null;
                })}

                {/* Dashed Vertical Slide Divider Guides */}
                {Array.from({ length: slideCount - 1 }).map((_, idx) => {
                  const x = (idx + 1) * SLIDE_WIDTH;
                  return (
                    <Line
                      key={`guide-${idx}`}
                      points={[x, 0, x, slideHeight]}
                      stroke="#FF4D00"
                      strokeWidth={3 / Math.max(0.2, scale)}
                      dash={[18, 14]}
                      opacity={0.75}
                      listening={false}
                    />
                  );
                })}

                {/* Selection Transformer */}
                <Transformer
                  ref={trRef}
                  rotateEnabled
                  keepRatio={false}
                  borderStroke="#FF4D00"
                  borderStrokeWidth={2}
                  anchorFill="#FFFFFF"
                  anchorStroke="#FF4D00"
                  anchorSize={10}
                  anchorCornerRadius={3}
                  boundBoxFunc={(oldBox, newBox) => {
                    if (newBox.width < 30 || newBox.height < 20) return oldBox;
                    return newBox;
                  }}
                />
              </Layer>
            </Stage>

            {/* Empty-Canvas Hint */}
            {layers.length === 0 && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <div className="rounded-xl border border-hairline bg-surface/85 px-5 py-3 text-center backdrop-blur-md">
                  <p className="text-xs font-medium text-ink">
                    Drop photos or videos anywhere across the slides
                  </p>
                  <p className="mt-1 font-mono text-[10px] text-ink-muted">
                    Drag items across the dashed orange borders for seamless Instagram carousels
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}