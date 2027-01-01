import { Download, Moon, PanelRight, Sun } from 'lucide-react';
import { STUDIO_TOOLS } from '../../types/studio';
import { useStudioStore } from '../../store/useStudioStore';
import { Button } from '../ui/Button';

export function TopBar() {
  const {
    activeTool,
    theme,
    toggleTheme,
    inspectorOpen,
    toggleInspector,
    telemetry,
    exportLabel,
    exportDisabled,
    exportAction,
  } = useStudioStore();

  const currentTool = STUDIO_TOOLS.find((t) => t.id === activeTool) ?? STUDIO_TOOLS[0];

  return (
    <header className="z-30 flex h-12 shrink-0 items-center justify-between border-b border-hairline bg-surface/90 px-4 backdrop-blur-md">
      {/* Left: Studio Mark + Active Tool */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-md bg-accent text-[11px] font-bold text-white">
            A
          </div>
          <span className="text-xs font-semibold tracking-[0.16em] uppercase text-ink">
            Atelier
          </span>
        </div>

        <span className="h-4 w-px bg-hairline" />

        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-ink">{currentTool.name}</span>
          <span className="hidden rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline-block">
            {currentTool.outputLabel}
          </span>
        </div>
      </div>

      {/* Center: Live Telemetry Readout */}
      <div className="hidden items-center gap-2 rounded-full border border-hairline bg-canvas/80 px-3 py-1 font-mono text-[11px] text-ink-secondary md:flex">
        {telemetry.resolution && <span>{telemetry.resolution}</span>}
        {telemetry.aspect && (
          <>
            <span className="text-hairline-strong">·</span>
            <span>{telemetry.aspect}</span>
          </>
        )}
        {telemetry.detail && (
          <>
            <span className="text-hairline-strong">·</span>
            <span className="text-accent">{telemetry.detail}</span>
          </>
        )}
      </div>

      {/* Right: Controls + Export */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Warm Paper' : 'Switch to Matte Obsidian'}
          aria-label="Toggle studio theme"
          icon={theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
        />

        <Button
          variant={inspectorOpen ? 'secondary' : 'ghost'}
          size="sm"
          onClick={toggleInspector}
          title="Toggle Inspector ([)"
          aria-label="Toggle Inspector"
          icon={<PanelRight className="h-3.5 w-3.5" />}
        />

        <Button
          variant="primary"
          size="sm"
          disabled={exportDisabled || !exportAction}
          onClick={() => exportAction?.()}
          icon={<Download className="h-3.5 w-3.5" />}
        >
          {exportLabel}
        </Button>
      </div>
    </header>
  );
}