import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Film,
  Image as ImageIcon,
  Trash2,
  Type,
} from 'lucide-react';
import { STUDIO_WALLPAPERS, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { Dropzone } from '../../components/ui/Dropzone';
import { Slider } from '../../components/ui/Slider';
import { Button } from '../../components/ui/Button';
import {
  CAROUSEL_LIBRARY,
  type CarouselLibraryItem,
  type LibraryCategory,
} from './carouselLibrary';
import {
  CAROUSEL_QUALITY_PRESETS,
  type CarouselAspect,
  type CarouselFontFamily,
  type CarouselLayer,
  type CarouselQualityId,
} from './types';

interface CarouselInspectorProps {
  slideCount: number;
  aspect: CarouselAspect;
  qualityId: CarouselQualityId;
  bgColor: string;
  wallpaper: WallpaperPreset | null;
  maxVideoDurationSec: number;
  layers: CarouselLayer[];
  selectedLayer: CarouselLayer | null;
  onSlideCountChange: (count: number) => void;
  onAspectChange: (aspect: CarouselAspect) => void;
  onQualityChange: (id: CarouselQualityId) => void;
  onBgColorChange: (hex: string) => void;
  onWallpaperChange: (preset: WallpaperPreset | null) => void;
  onMaxVideoDurationChange: (sec: number) => void;
  onAddMediaFiles: (files: File[]) => void;
  onAddText: () => void;
  onAddLibraryItem: (item: CarouselLibraryItem) => void;
  onSelectLayer: (id: string) => void;
  onUpdateLayer: (id: string, patch: Partial<CarouselLayer>) => void;
  onMoveLayer: (id: string, dir: 'up' | 'down') => void;
  onDuplicateLayer: (id: string) => void;
  onDeleteLayer: (id: string) => void;
  onClearAllLayers: () => void;
}

const SOLID_SWATCHES = ['#0B0B0C', '#18181B', '#F5F4F0', '#E8E0D5', '#1E293B', '#2A1812'];
const TEXT_COLORS = ['#FFFFFF', '#0B0B0C', '#F5F4F0', '#FF4D00', '#F59E0B', '#D4D4D8'];
const FONT_OPTIONS: CarouselFontFamily[] = ['Inter', 'Instrument Serif', 'JetBrains Mono'];
const LIBRARY_TABS: Array<{ id: LibraryCategory; label: string }> = [
  { id: 'frames', label: 'Frames' },
  { id: 'stickers', label: 'Stickers' },
  { id: 'shapes', label: 'Shapes' },
];

export function CarouselInspector({
  slideCount,
  aspect,
  qualityId,
  bgColor,
  wallpaper,
  maxVideoDurationSec,
  layers,
  selectedLayer,
  onSlideCountChange,
  onAspectChange,
  onQualityChange,
  onBgColorChange,
  onWallpaperChange,
  onMaxVideoDurationChange,
  onAddMediaFiles,
  onAddText,
  onAddLibraryItem,
  onSelectLayer,
  onUpdateLayer,
  onMoveLayer,
  onDuplicateLayer,
  onDeleteLayer,
  onClearAllLayers,
}: CarouselInspectorProps) {
  const [libraryTab, setLibraryTab] = useState<LibraryCategory>('frames');
  const libraryItems = CAROUSEL_LIBRARY.filter((item) => item.category === libraryTab);

  return (
    <>
      {/* Media Intake */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Add Media
        </p>
        <Dropzone
          compact
          multiple
          accept="image/*,video/*"
          title="Drop photos or videos"
          subtitle="JPG, PNG, WEBP, MP4, MOV"
          onFiles={onAddMediaFiles}
        />
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={onAddText}
          icon={<Type className="h-3.5 w-3.5" />}
        >
          Add Editorial Text
        </Button>
      </section>

      {/* Frames, Stickers & Shapes Library */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Elements Library
        </p>

        <div className="grid grid-cols-3 gap-1 rounded-lg border border-hairline bg-canvas p-1">
          {LIBRARY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setLibraryTab(tab.id)}
              className={`cursor-pointer rounded-md py-1 text-[11px] font-medium transition-colors ${
                libraryTab === tab.id
                  ? 'bg-accent text-white'
                  : 'text-ink-secondary hover:text-ink'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 gap-2">
          {libraryItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onAddLibraryItem(item)}
              className="group flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border border-hairline bg-canvas/80 p-2 text-center transition-all hover:border-accent hover:bg-elevated active:scale-[0.98]"
            >
              <div
                className="flex h-16 w-full items-center justify-center overflow-hidden rounded-lg bg-[#141418] p-1.5 [&>svg]:max-h-full [&>svg]:max-w-full"
                dangerouslySetInnerHTML={{ __html: item.svg }}
              />
              <span className="w-full truncate font-mono text-[10px] text-ink-secondary group-hover:text-ink">
                {item.name}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Canvas Geometry & Export Quality */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Carousel Layout &amp; Quality
        </p>

        <Slider
          label="Slide Count"
          value={slideCount}
          min={2}
          max={10}
          unit=" slides"
          onChange={onSlideCountChange}
        />

        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-ink-secondary">Aspect Ratio</span>
          <div className="grid grid-cols-2 gap-1.5">
            {(['4:5', '1:1'] as CarouselAspect[]).map((ratio) => (
              <button
                key={ratio}
                type="button"
                onClick={() => onAspectChange(ratio)}
                className={`cursor-pointer rounded-lg border px-3 py-1.5 font-mono text-xs transition-colors ${
                  aspect === ratio
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
                }`}
              >
                {ratio} · {ratio === '4:5' ? 'Portrait' : 'Square'}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-ink-secondary">Export Quality</span>
          <div className="space-y-1.5">
            {CAROUSEL_QUALITY_PRESETS.map((preset) => {
              const active = qualityId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onQualityChange(preset.id)}
                  className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors ${
                    active
                      ? 'border-accent bg-accent/15 text-ink'
                      : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
                  }`}
                >
                  <div>
                    <p className={`text-xs font-medium ${active ? 'text-accent' : 'text-ink'}`}>
                      {preset.label}
                    </p>
                    <p className="font-mono text-[10px] text-ink-muted">{preset.spec}</p>
                  </div>
                  {active && <span className="h-2 w-2 rounded-full bg-accent" />}
                </button>
              );
            })}
          </div>
        </div>

        <Slider
          label="Max Video Slide Length"
          value={maxVideoDurationSec}
          min={2}
          max={15}
          unit="s"
          onChange={onMaxVideoDurationChange}
        />
      </section>

      {/* Background */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Continuous Backdrop
        </p>

        <div className="flex items-center gap-1.5">
          {SOLID_SWATCHES.map((hex) => (
            <button
              key={hex}
              type="button"
              onClick={() => {
                onWallpaperChange(null);
                onBgColorChange(hex);
              }}
              className={`h-6 w-6 cursor-pointer rounded-md border transition-transform hover:scale-105 ${
                !wallpaper && bgColor === hex
                  ? 'border-accent ring-2 ring-accent/40'
                  : 'border-hairline-strong'
              }`}
              style={{ backgroundColor: hex }}
              title={hex}
            />
          ))}
          <input
            type="color"
            value={bgColor}
            onChange={(e) => {
              onWallpaperChange(null);
              onBgColorChange(e.target.value);
            }}
            className="h-6 w-7 cursor-pointer rounded border border-hairline bg-transparent"
            title="Custom color"
          />
        </div>

        <div className="grid grid-cols-4 gap-1.5">
          {STUDIO_WALLPAPERS.map((wp) => (
            <button
              key={wp.id}
              type="button"
              onClick={() => onWallpaperChange(wp)}
              title={wp.name}
              className={`h-7 cursor-pointer rounded-md border transition-transform hover:scale-105 ${
                wallpaper?.id === wp.id
                  ? 'border-accent ring-2 ring-accent/40'
                  : 'border-hairline'
              }`}
              style={{ background: wp.previewCss }}
            />
          ))}
        </div>
      </section>

      {/* Selected Layer Inspector */}
      {selectedLayer && (
        <section className="space-y-3 border-t border-hairline pt-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-accent">
              Selected Layer
            </p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onMoveLayer(selectedLayer.id, 'up')}
                title="Bring Forward"
                className="cursor-pointer rounded p-1 text-ink-secondary hover:bg-elevated hover:text-ink"
              >
                <ArrowUp className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onMoveLayer(selectedLayer.id, 'down')}
                title="Send Backward"
                className="cursor-pointer rounded p-1 text-ink-secondary hover:bg-elevated hover:text-ink"
              >
                <ArrowDown className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDuplicateLayer(selectedLayer.id)}
                title="Duplicate"
                className="cursor-pointer rounded p-1 text-ink-secondary hover:bg-elevated hover:text-ink"
              >
                <Copy className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => onDeleteLayer(selectedLayer.id)}
                title="Delete (Del)"
                className="cursor-pointer rounded p-1 text-danger hover:bg-danger/15"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {selectedLayer.kind === 'text' && (
            <div className="space-y-2.5">
              <textarea
                rows={2}
                value={selectedLayer.text ?? ''}
                onChange={(e) => onUpdateLayer(selectedLayer.id, { text: e.target.value })}
                className="w-full rounded-lg border border-hairline bg-canvas p-2 text-xs text-ink outline-none focus:border-accent"
              />

              <div className="grid grid-cols-3 gap-1">
                {FONT_OPTIONS.map((font) => (
                  <button
                    key={font}
                    type="button"
                    onClick={() => onUpdateLayer(selectedLayer.id, { fontFamily: font })}
                    className={`cursor-pointer truncate rounded-md border px-1.5 py-1 text-[10px] ${
                      selectedLayer.fontFamily === font
                        ? 'border-accent bg-accent/15 text-accent'
                        : 'border-hairline bg-canvas text-ink-secondary'
                    }`}
                  >
                    {font.split(' ')[0]}
                  </button>
                ))}
              </div>

              <Slider
                label="Font Size"
                value={selectedLayer.fontSize ?? 72}
                min={24}
                max={220}
                unit="px"
                onChange={(v) => onUpdateLayer(selectedLayer.id, { fontSize: v })}
              />

              <div className="flex items-center gap-1.5">
                {TEXT_COLORS.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => onUpdateLayer(selectedLayer.id, { fill: hex })}
                    className={`h-5 w-5 cursor-pointer rounded-full border ${
                      selectedLayer.fill === hex
                        ? 'border-accent ring-2 ring-accent/40'
                        : 'border-hairline-strong'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
              </div>
            </div>
          )}

          {selectedLayer.kind !== 'text' && (
            <Slider
              label="Corner Radius"
              value={selectedLayer.cornerRadius}
              min={0}
              max={120}
              unit="px"
              onChange={(v) => onUpdateLayer(selectedLayer.id, { cornerRadius: v })}
            />
          )}

          <Slider
            label="Opacity"
            value={Math.round(selectedLayer.opacity * 100)}
            min={10}
            max={100}
            unit="%"
            onChange={(v) => onUpdateLayer(selectedLayer.id, { opacity: v / 100 })}
          />

          <Slider
            label="Rotation"
            value={selectedLayer.rotation}
            min={-180}
            max={180}
            unit="°"
            onChange={(v) => onUpdateLayer(selectedLayer.id, { rotation: v })}
          />

          <Button
            variant="danger"
            size="sm"
            className="w-full"
            onClick={() => onDeleteLayer(selectedLayer.id)}
            icon={<Trash2 className="h-3.5 w-3.5" />}
          >
            Remove Selected Layer
          </Button>
        </section>
      )}

      {/* Layer Stack */}
      {layers.length > 0 && (
        <section className="space-y-2 border-t border-hairline pt-4">
          <div className="flex items-center justify-between">
            <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
              Layers ({layers.length})
            </p>
            <button
              type="button"
              onClick={onClearAllLayers}
              className="cursor-pointer font-mono text-[10px] text-danger hover:underline"
            >
              Clear All
            </button>
          </div>
          <div className="space-y-1">
            {[...layers].reverse().map((layer) => {
              const active = selectedLayer?.id === layer.id;
              return (
                <div
                  key={layer.id}
                  onClick={() => onSelectLayer(layer.id)}
                  className={`group flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-xs transition-colors ${
                    active
                      ? 'border-accent bg-accent/12 text-ink'
                      : 'border-hairline bg-canvas/60 text-ink-secondary hover:text-ink'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2">
                    {layer.kind === 'video' ? (
                      <Film className="h-3.5 w-3.5 shrink-0 text-accent" />
                    ) : layer.kind === 'image' ? (
                      <ImageIcon className="h-3.5 w-3.5 shrink-0" />
                    ) : (
                      <Type className="h-3.5 w-3.5 shrink-0" />
                    )}
                    <span className="truncate">{layer.name}</span>
                  </div>
                  <div className="ml-2 flex shrink-0 items-center gap-1.5">
                    <span className="font-mono text-[9px] uppercase text-ink-muted">
                      {layer.kind}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDeleteLayer(layer.id);
                      }}
                      title={`Delete ${layer.name}`}
                      aria-label={`Delete ${layer.name}`}
                      className="cursor-pointer rounded p-1 text-ink-muted transition-colors hover:bg-danger/15 hover:text-danger"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}