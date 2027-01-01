import { Sparkles, Trash2, Check, Loader2 } from 'lucide-react';
import { STUDIO_WALLPAPERS, type WallpaperPreset } from '../../lib/canvas/wallpapers';
import { Dropzone } from '../../components/ui/Dropzone';
import { Slider } from '../../components/ui/Slider';
import { Button } from '../../components/ui/Button';
import {
  SOCIAL_RATIO_SPECS,
  type BackdropMode,
  type BgModelQuality,
  type ExportImageFormat,
  type SocialRatioId,
} from './bgRemovalService';

interface MagicResizeInspectorProps {
  fileName: string | null;
  hasCutout: boolean;
  useCutout: boolean;
  isRemovingBg: boolean;
  removalStage: string;
  removalProgress: number;
  modelQuality: BgModelQuality;
  backdropMode: BackdropMode;
  solidColor: string;
  wallpaper: WallpaperPreset;
  subjectScalePct: number;
  offsetXPct: number;
  offsetYPct: number;
  dropShadow: boolean;
  selectedRatios: SocialRatioId[];
  exportFormat: ExportImageFormat;
  onUploadFile: (file: File) => void;
  onClearImage: () => void;
  onModelQualityChange: (m: BgModelQuality) => void;
  onRunBgRemoval: () => void;
  onUseCutoutChange: (v: boolean) => void;
  onBackdropModeChange: (m: BackdropMode) => void;
  onSolidColorChange: (hex: string) => void;
  onWallpaperChange: (wp: WallpaperPreset) => void;
  onSubjectScaleChange: (v: number) => void;
  onOffsetXChange: (v: number) => void;
  onOffsetYChange: (v: number) => void;
  onDropShadowChange: (v: boolean) => void;
  onToggleRatio: (id: SocialRatioId) => void;
  onExportFormatChange: (fmt: ExportImageFormat) => void;
}

const SOLID_COLORS = ['#FFFFFF', '#0B0B0C', '#F5F4F0', '#FF4D00', '#1E293B', '#E8E0D5'];

export function MagicResizeInspector({
  fileName,
  hasCutout,
  useCutout,
  isRemovingBg,
  removalStage,
  removalProgress,
  modelQuality,
  backdropMode,
  solidColor,
  wallpaper,
  subjectScalePct,
  offsetXPct,
  offsetYPct,
  dropShadow,
  selectedRatios,
  exportFormat,
  onUploadFile,
  onClearImage,
  onModelQualityChange,
  onRunBgRemoval,
  onUseCutoutChange,
  onBackdropModeChange,
  onSolidColorChange,
  onWallpaperChange,
  onSubjectScaleChange,
  onOffsetXChange,
  onOffsetYChange,
  onDropShadowChange,
  onToggleRatio,
  onExportFormatChange,
}: MagicResizeInspectorProps) {
  return (
    <>
      {/* Source Image & AI BG Removal */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Source Image &amp; Local AI
        </p>

        {fileName ? (
          <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
            <span className="truncate text-xs font-medium text-ink">{fileName}</span>
            <button
              type="button"
              onClick={onClearImage}
              disabled={isRemovingBg}
              className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger disabled:opacity-40"
              title="Remove image"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <Dropzone
            compact
            accept="image/*"
            title="Drop portrait or product photo"
            subtitle="JPG, PNG, WEBP · 100% local"
            onFiles={(files) => files[0] && onUploadFile(files[0])}
          />
        )}

        {fileName && (
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                disabled={isRemovingBg}
                onClick={() => onModelQualityChange('isnet_quint8')}
                className={`cursor-pointer rounded-lg border py-1.5 font-mono text-[10px] transition-colors ${
                  modelQuality === 'isnet_quint8'
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary'
                }`}
              >
                Fast (~40MB)
              </button>
              <button
                type="button"
                disabled={isRemovingBg}
                onClick={() => onModelQualityChange('isnet_fp16')}
                className={`cursor-pointer rounded-lg border py-1.5 font-mono text-[10px] transition-colors ${
                  modelQuality === 'isnet_fp16'
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary'
                }`}
              >
                HD (~80MB)
              </button>
            </div>

            <Button
              variant="primary"
              className="w-full"
              disabled={isRemovingBg}
              onClick={onRunBgRemoval}
              icon={
                isRemovingBg ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )
              }
            >
              {isRemovingBg
                ? 'Removing Background…'
                : hasCutout
                  ? 'Re-run AI Background Removal'
                  : 'Remove Background Locally'}
            </Button>

            {isRemovingBg && (
              <div className="space-y-1.5 rounded-xl border border-hairline bg-canvas p-2.5">
                <div className="flex items-center justify-between font-mono text-[10px]">
                  <span className="truncate text-ink-secondary">{removalStage}</span>
                  <span className="ml-2 text-accent">{removalProgress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-elevated">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-150"
                    style={{ width: `${removalProgress}%` }}
                  />
                </div>
              </div>
            )}

            {hasCutout && !isRemovingBg && (
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-hairline bg-canvas p-1">
                <button
                  type="button"
                  onClick={() => onUseCutoutChange(true)}
                  className={`cursor-pointer rounded-md py-1 text-[11px] font-medium ${
                    useCutout ? 'bg-accent text-white' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Cutout PNG
                </button>
                <button
                  type="button"
                  onClick={() => onUseCutoutChange(false)}
                  className={`cursor-pointer rounded-md py-1 text-[11px] font-medium ${
                    !useCutout ? 'bg-accent text-white' : 'text-ink-secondary hover:text-ink'
                  }`}
                >
                  Original
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Backdrop Replacement */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Backdrop Fill
        </p>

        <div className="grid grid-cols-3 gap-1">
          {(['transparent', 'solid', 'wallpaper'] as BackdropMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => onBackdropModeChange(mode)}
              className={`cursor-pointer rounded-lg border py-1.5 text-[11px] font-medium capitalize transition-colors ${
                backdropMode === mode
                  ? 'border-accent bg-accent/15 text-accent'
                  : 'border-hairline bg-canvas text-ink-secondary hover:text-ink'
              }`}
            >
              {mode}
            </button>
          ))}
        </div>

        {backdropMode === 'solid' && (
          <div className="flex items-center gap-1.5">
            {SOLID_COLORS.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => onSolidColorChange(hex)}
                className={`h-6 w-6 cursor-pointer rounded-md border ${
                  solidColor === hex
                    ? 'border-accent ring-2 ring-accent/40'
                    : 'border-hairline-strong'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="color"
              value={solidColor}
              onChange={(e) => onSolidColorChange(e.target.value)}
              className="h-6 w-7 cursor-pointer rounded border border-hairline bg-transparent"
            />
          </div>
        )}

        {backdropMode === 'wallpaper' && (
          <div className="grid grid-cols-4 gap-1.5">
            {STUDIO_WALLPAPERS.map((wp) => (
              <button
                key={wp.id}
                type="button"
                onClick={() => onWallpaperChange(wp)}
                title={wp.name}
                className={`h-7 cursor-pointer rounded-md border transition-transform hover:scale-105 ${
                  wallpaper.id === wp.id
                    ? 'border-accent ring-2 ring-accent/40'
                    : 'border-hairline'
                }`}
                style={{ background: wp.previewCss }}
              />
            ))}
          </div>
        )}
      </section>

      {/* Subject Framing */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Smart Framing
        </p>

        <Slider
          label="Subject Scale"
          value={subjectScalePct}
          min={40}
          max={160}
          unit="%"
          onChange={onSubjectScaleChange}
        />

        <Slider
          label="Horizontal Offset"
          value={offsetXPct}
          min={-40}
          max={40}
          unit="%"
          onChange={onOffsetXChange}
        />

        <Slider
          label="Vertical Offset"
          value={offsetYPct}
          min={-40}
          max={40}
          unit="%"
          onChange={onOffsetYChange}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">Studio Drop Shadow</span>
          <input
            type="checkbox"
            checked={dropShadow}
            onChange={(e) => onDropShadowChange(e.target.checked)}
            className="accent-accent"
          />
        </label>
      </section>

      {/* Export Ratios & Format */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Export Pack Ratios
        </p>

        <div className="space-y-1.5">
          {SOCIAL_RATIO_SPECS.map((spec) => {
            const checked = selectedRatios.includes(spec.id);
            return (
              <button
                key={spec.id}
                type="button"
                onClick={() => onToggleRatio(spec.id)}
                className={`flex w-full cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-left transition-colors ${
                  checked
                    ? 'border-accent bg-accent/12 text-ink'
                    : 'border-hairline bg-canvas text-ink-secondary'
                }`}
              >
                <div>
                  <span className="font-mono text-xs font-semibold">{spec.label}</span>
                  <span className="ml-2 text-[11px] text-ink-secondary">{spec.platform}</span>
                </div>
                <div
                  className={`flex h-4 w-4 items-center justify-center rounded border ${
                    checked ? 'border-accent bg-accent text-white' : 'border-hairline-strong'
                  }`}
                >
                  {checked && <Check className="h-3 w-3" />}
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {(['png', 'jpg'] as ExportImageFormat[]).map((fmt) => {
            const disabled = fmt === 'jpg' && backdropMode === 'transparent';
            return (
              <button
                key={fmt}
                type="button"
                disabled={disabled}
                onClick={() => onExportFormatChange(fmt)}
                className={`cursor-pointer rounded-lg border py-1.5 font-mono text-xs uppercase transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${
                  (backdropMode === 'transparent' ? 'png' : exportFormat) === fmt
                    ? 'border-accent bg-accent/15 text-accent'
                    : 'border-hairline bg-canvas text-ink-secondary'
                }`}
              >
                .{fmt}
              </button>
            );
          })}
        </div>
      </section>
    </>
  );
}