import { Film, Image as ImageIcon, Trash2 } from 'lucide-react';
import { Dropzone } from '../../components/ui/Dropzone';
import { Slider } from '../../components/ui/Slider';
import {
  STORY_FILTERS,
  STORY_PALETTES,
  STORY_TEMPLATES,
  type StoryFilterId,
  type StoryMediaSlot,
  type StoryPaletteId,
  type StoryTemplateId,
} from './frameTemplates';

export type StoryQualityId = '1080p30' | '1080p60' | '4k30';

export const STORY_QUALITIES: Array<{
  id: StoryQualityId;
  label: string;
  spec: string;
  fps: number;
  bitrate: number;
  scale: 1 | 2;
}> = [
  { id: '1080p30', label: '1080p Standard', spec: '30fps · 10 Mbps · Fast', fps: 30, bitrate: 10_000_000, scale: 1 },
  { id: '1080p60', label: '1080p · 60fps', spec: '60fps · 16 Mbps · Silky', fps: 60, bitrate: 16_000_000, scale: 1 },
  { id: '4k30', label: '4K UHD Max (2×)', spec: '30fps · 30 Mbps · Retina PNG & MP4', fps: 30, bitrate: 30_000_000, scale: 2 },
];

interface StoryFramesInspectorProps {
  templateId: StoryTemplateId;
  paletteId: StoryPaletteId;
  filterId: StoryFilterId;
  textScalePct: number;
  slot1: StoryMediaSlot | null;
  slot2: StoryMediaSlot | null;
  headline: string;
  caption: string;
  dateStamp: string;
  showDateStamp: boolean;
  enableMotion: boolean;
  enableGrain: boolean;
  durationSec: number;
  onTemplateChange: (id: StoryTemplateId) => void;
  onPaletteChange: (id: StoryPaletteId) => void;
  onFilterChange: (id: StoryFilterId) => void;
  onTextScaleChange: (pct: number) => void;
  onSlotFile: (slotNum: 1 | 2, file: File) => void;
  onClearSlot: (slotNum: 1 | 2) => void;
  onHeadlineChange: (v: string) => void;
  onCaptionChange: (v: string) => void;
  onDateStampChange: (v: string) => void;
  onShowDateStampChange: (v: boolean) => void;
  onEnableMotionChange: (v: boolean) => void;
  onEnableGrainChange: (v: boolean) => void;
  onDurationChange: (sec: number) => void;
}

export function StoryFramesInspector({
  templateId,
  paletteId,
  filterId,
  textScalePct,
  slot1,
  slot2,
  headline,
  caption,
  dateStamp,
  showDateStamp,
  enableMotion,
  enableGrain,
  durationSec,
  onTemplateChange,
  onPaletteChange,
  onFilterChange,
  onTextScaleChange,
  onSlotFile,
  onClearSlot,
  onHeadlineChange,
  onCaptionChange,
  onDateStampChange,
  onShowDateStampChange,
  onEnableMotionChange,
  onEnableGrainChange,
  onDurationChange,
}: StoryFramesInspectorProps) {
  const activeTemplate =
    STORY_TEMPLATES.find((t) => t.id === templateId) ?? STORY_TEMPLATES[0];

  return (
    <>
      {/* Template Picker */}
      <section className="space-y-2">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Story Template
        </p>
        <div className="space-y-1.5">
          {STORY_TEMPLATES.map((tpl) => {
            const active = tpl.id === templateId;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => onTemplateChange(tpl.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left transition-colors ${
                  active
                    ? 'border-accent bg-accent/15'
                    : 'border-hairline bg-canvas hover:border-hairline-strong'
                }`}
              >
                <div>
                  <p className={`text-xs font-medium ${active ? 'text-accent' : 'text-ink'}`}>
                    {tpl.name}
                  </p>
                  <p className="font-mono text-[10px] text-ink-muted">{tpl.subtitle}</p>
                </div>
                {active && <span className="h-2 w-2 rounded-full bg-accent" />}
              </button>
            );
          })}
        </div>
      </section>

      {/* Media Slots */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Media Slots
        </p>

        {slot1 ? (
          <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              {slot1.kind === 'video' ? (
                <Film className="h-3.5 w-3.5 shrink-0 text-accent" />
              ) : (
                <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
              )}
              <span className="truncate text-xs text-ink">{slot1.name}</span>
            </div>
            <button
              type="button"
              onClick={() => onClearSlot(1)}
              className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
              title="Remove slot 1"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <Dropzone
            compact
            accept="image/*,video/*"
            title={activeTemplate.supportsTwoSlots ? 'Slot 1 · Photo or Video' : 'Drop Photo or Video'}
            subtitle="JPG, PNG, MP4, MOV"
            onFiles={(files) => files[0] && onSlotFile(1, files[0])}
          />
        )}

        {activeTemplate.supportsTwoSlots && (
          <>
            {slot2 ? (
              <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  {slot2.kind === 'video' ? (
                    <Film className="h-3.5 w-3.5 shrink-0 text-accent" />
                  ) : (
                    <ImageIcon className="h-3.5 w-3.5 shrink-0 text-accent" />
                  )}
                  <span className="truncate text-xs text-ink">{slot2.name}</span>
                </div>
                <button
                  type="button"
                  onClick={() => onClearSlot(2)}
                  className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
                  title="Remove slot 2"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <Dropzone
                compact
                accept="image/*,video/*"
                title="Slot 2 (Optional) · Photo or Video"
                subtitle="Adds a second stacked frame"
                onFiles={(files) => files[0] && onSlotFile(2, files[0])}
              />
            )}
          </>
        )}
      </section>

      {/* Color & Film Filters */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Film &amp; Color Filter
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {STORY_FILTERS.map((flt) => {
            const active = flt.id === filterId;
            return (
              <button
                key={flt.id}
                type="button"
                onClick={() => onFilterChange(flt.id)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-left text-xs font-medium transition-colors ${
                  active
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
                }`}
              >
                {flt.name}
              </button>
            );
          })}
        </div>
      </section>

      {/* Editorial Copy & Text Size */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Typography &amp; Stamp
        </p>
        <input
          type="text"
          value={headline}
          onChange={(e) => onHeadlineChange(e.target.value)}
          placeholder="Headline / Film Stock"
          className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
        />
        <input
          type="text"
          value={caption}
          onChange={(e) => onCaptionChange(e.target.value)}
          placeholder="Caption"
          className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent"
        />
        <input
          type="text"
          value={dateStamp}
          onChange={(e) => onDateStampChange(e.target.value)}
          placeholder="Date Stamp (e.g. 01 · 01 · 27)"
          className="w-full rounded-lg border border-hairline bg-canvas px-2.5 py-1.5 font-mono text-xs text-ink outline-none focus:border-accent"
        />

        <div className="pt-1">
          <Slider
            label="Text Size"
            value={textScalePct}
            min={60}
            max={150}
            step={5}
            unit="%"
            onChange={onTextScaleChange}
          />
        </div>
      </section>

      {/* Matte Palette */}
      {templateId !== 'film-35mm' && (
        <section className="space-y-2.5 border-t border-hairline pt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Paper &amp; Matte Palette
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {STORY_PALETTES.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onPaletteChange(p.id)}
                className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs transition-colors ${
                  paletteId === p.id
                    ? 'border-accent bg-accent/15 text-ink'
                    : 'border-hairline bg-canvas text-ink-secondary'
                }`}
              >
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-full border border-hairline-strong"
                  style={{ backgroundColor: p.bg }}
                />
                <span className="truncate">{p.name}</span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Motion & Texture */}
      <section className="space-y-2.5 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Motion &amp; Texture
        </p>

        <Slider
          label="Story Export Length"
          value={durationSec}
          min={3}
          max={15}
          unit="s"
          onChange={onDurationChange}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">Entrance &amp; Ken Burns</span>
          <input
            type="checkbox"
            checked={enableMotion}
            onChange={(e) => onEnableMotionChange(e.target.checked)}
            className="accent-accent"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">35mm Film Grain</span>
          <input
            type="checkbox"
            checked={enableGrain}
            onChange={(e) => onEnableGrainChange(e.target.checked)}
            className="accent-accent"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">Date Stamp</span>
          <input
            type="checkbox"
            checked={showDateStamp}
            onChange={(e) => onShowDateStampChange(e.target.checked)}
            className="accent-accent"
          />
        </label>
      </section>
    </>
  );
}