import { FileCode2, Film, Scissors, Trash2 } from 'lucide-react';
import { Dropzone } from '../../components/ui/Dropzone';
import { Slider } from '../../components/ui/Slider';
import { Button } from '../../components/ui/Button';
import { formatDuration } from '../../lib/utils';
import type { SilenceAnalysisResult } from '../../lib/media/audioEngine';

interface SilenceCutterInspectorProps {
  fileName: string | null;
  thresholdDb: number;
  minSilenceMs: number;
  paddingMs: number;
  autoSkipPreview: boolean;
  analysis: SilenceAnalysisResult | null;
  onUploadVideo: (file: File) => void;
  onClearVideo: () => void;
  onThresholdDbChange: (v: number) => void;
  onMinSilenceMsChange: (v: number) => void;
  onPaddingMsChange: (v: number) => void;
  onAutoSkipPreviewChange: (v: boolean) => void;
  onExportMp4: () => void;
  onExportXml: () => void;
}

export function SilenceCutterInspector({
  fileName,
  thresholdDb,
  minSilenceMs,
  paddingMs,
  autoSkipPreview,
  analysis,
  onUploadVideo,
  onClearVideo,
  onThresholdDbChange,
  onMinSilenceMsChange,
  onPaddingMsChange,
  onAutoSkipPreviewChange,
  onExportMp4,
  onExportXml,
}: SilenceCutterInspectorProps) {
  const savedPct =
    analysis && analysis.originalDuration > 0
      ? Math.round((analysis.savedSeconds / analysis.originalDuration) * 100)
      : 0;

  return (
    <>
      {/* Video Intake */}
      <section className="space-y-2.5">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Source Video
        </p>

        {fileName ? (
          <div className="flex items-center justify-between rounded-xl border border-hairline bg-canvas px-3 py-2">
            <div className="flex min-w-0 items-center gap-2">
              <Film className="h-3.5 w-3.5 shrink-0 text-accent" />
              <span className="truncate text-xs font-medium text-ink">{fileName}</span>
            </div>
            <button
              type="button"
              onClick={onClearVideo}
              className="ml-2 cursor-pointer rounded p-1 text-ink-muted hover:bg-danger/15 hover:text-danger"
              title="Remove video"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ) : (
          <Dropzone
            compact
            accept="video/*"
            title="Drop talking-head video"
            subtitle="MP4, MOV, WEBM · 100% local"
            onFiles={(files) => files[0] && onUploadVideo(files[0])}
          />
        )}
      </section>

      {/* Detection Parameters */}
      <section className="space-y-3 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Silence Detection
        </p>

        <Slider
          label="Volume Threshold"
          value={thresholdDb}
          min={-55}
          max={-15}
          step={1}
          unit=" dB"
          onChange={onThresholdDbChange}
        />

        <Slider
          label="Min Pause Length"
          value={minSilenceMs}
          min={150}
          max={1500}
          step={50}
          unit=" ms"
          onChange={onMinSilenceMsChange}
        />

        <Slider
          label="Cut Padding (Breath)"
          value={paddingMs}
          min={0}
          max={350}
          step={20}
          unit=" ms"
          onChange={onPaddingMsChange}
        />

        <label className="flex cursor-pointer items-center justify-between rounded-lg border border-hairline bg-canvas px-3 py-2">
          <span className="text-xs text-ink">Auto-Skip Dead Air in Preview</span>
          <input
            type="checkbox"
            checked={autoSkipPreview}
            onChange={(e) => onAutoSkipPreviewChange(e.target.checked)}
            className="accent-accent"
          />
        </label>
      </section>

      {/* Live Cut Summary */}
      {analysis && (
        <section className="space-y-2.5 border-t border-hairline pt-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
            Cut Telemetry
          </p>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-xl border border-hairline bg-canvas p-2.5">
              <p className="font-mono text-[9px] uppercase text-ink-muted">Original</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-ink">
                {formatDuration(analysis.originalDuration)}
              </p>
            </div>
            <div className="rounded-xl border border-hairline bg-canvas p-2.5">
              <p className="font-mono text-[9px] uppercase text-ink-muted">Trimmed</p>
              <p className="mt-0.5 font-mono text-sm font-semibold text-accent">
                {formatDuration(analysis.trimmedDuration)}
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-success/30 bg-success/10 px-3 py-2 font-mono text-[11px] text-success">
            <span>SAVED {analysis.savedSeconds.toFixed(1)}s ({savedPct}%)</span>
            <span>{analysis.silenceSegments.length} CUTS</span>
          </div>
        </section>
      )}

      {/* Export Actions */}
      <section className="space-y-2 border-t border-hairline pt-4">
        <p className="font-mono text-[10px] uppercase tracking-[0.12em] text-ink-muted">
          Export Options
        </p>

        <Button
          variant="primary"
          className="w-full"
          disabled={!analysis}
          onClick={onExportMp4}
          icon={<Scissors className="h-3.5 w-3.5" />}
        >
          Export Trimmed MP4
        </Button>

        <Button
          variant="secondary"
          className="w-full"
          disabled={!analysis}
          onClick={onExportXml}
          icon={<FileCode2 className="h-3.5 w-3.5" />}
        >
          Export Premiere / DaVinci XML
        </Button>
      </section>
    </>
  );
}