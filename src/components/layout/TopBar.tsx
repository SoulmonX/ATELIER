import { Download, Moon, PanelRight, SlidersHorizontal, Sun } from 'lucide-react';
import { STUDIO_TOOLS } from '../../types/studio';
import { useStudioStore } from '../../store/useStudioStore';
import { AtelierLogo } from '../ui/AtelierLogo';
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
    goHome,
  } = useStudioStore();

  const currentTool = STUDIO_TOOLS.find((t) => t.id === activeTool) ?? STUDIO_TOOLS[0];

  return (
    <header
      style={{ paddingTop: 'env(safe-area-inset-top, 0px)' }}
      className="z-30 shrink-0 border-b border-hairline bg-surface/95 backdrop-blur-md"
    >
      <div className="flex h-12 items-center justify-between gap-2 px-3 sm:px-4">
        {/* Left: Studio Mark (click to return home) + Active Tool */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={goHome}
            title="Back to Atelier Home"
            className="group flex shrink-0 cursor-pointer items-center gap-2 rounded-lg py-1 pr-1 transition-opacity hover:opacity-85"
          >
            <AtelierLogo size={26} className="shrink-0 shadow-sm" />
            <span className="text-xs font-semibold tracking-[0.16em] uppercase text-ink">
              Atelier
            </span>
          </button>

          <span className="h-4 w-px shrink-0 bg-hairline" />

          <div className="flex min-w-0 items-center gap-2">
            <span className="truncate text-xs font-medium text-ink">
              <span className="sm:hidden">{currentTool.shortName}</span>
              <span className="hidden sm:inline">{currentTool.name}</span>
            </span>
            <span className="hidden shrink-0 rounded border border-hairline bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-muted sm:inline-block">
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
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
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
            icon={
              <>
                <SlidersHorizontal className="h-3.5 w-3.5 md:hidden" />
                <PanelRight className="hidden h-3.5 w-3.5 md:block" />
              </>
            }
          />

          <Button
            variant="primary"
            size="sm"
            disabled={exportDisabled || !exportAction}
            onClick={() => exportAction?.()}
            className="whitespace-nowrap"
            icon={<Download className="h-3.5 w-3.5" />}
          >
            <span className="sm:hidden">Export</span>
            <span className="hidden sm:inline">{exportLabel}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}