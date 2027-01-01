import { motion } from 'motion/react';
import {
  GalleryHorizontalEnd,
  MonitorPlay,
  AudioLines,
  Sparkles,
  Film,
  Scissors,
  Laptop,
  type LucideIcon,
} from 'lucide-react';
import { STUDIO_TOOLS, type ToolId } from '../../types/studio';
import { useStudioStore } from '../../store/useStudioStore';
import { cn } from '../../lib/utils';

const TOOL_ICONS: Record<ToolId, LucideIcon> = {
  carousel: GalleryHorizontalEnd,
  recorder: MonitorPlay,
  audiogram: AudioLines,
  'magic-resize': Sparkles,
  'story-frames': Film,
  'silence-cutter': Scissors,
  mockup: Laptop,
};

export function StudioDock() {
  const { activeTool, setActiveTool } = useStudioStore();

  return (
    <nav
      aria-label="Studio Tools"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-4"
    >
      <div className="studio-glass pointer-events-auto flex items-center gap-1 rounded-2xl border border-hairline p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.32)]">
        {STUDIO_TOOLS.map((tool) => {
          const Icon = TOOL_ICONS[tool.id];
          const isActive = activeTool === tool.id;

          return (
            <button
              key={tool.id}
              type="button"
              onClick={() => setActiveTool(tool.id)}
              title={`${tool.name} (${tool.shortcut})`}
              className={cn(
                'relative flex cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium transition-colors select-none',
                isActive ? 'text-white' : 'text-ink-secondary hover:text-ink',
              )}
            >
              {isActive && (
                <motion.div
                  layoutId="studio-dock-active"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-accent shadow-sm"
                />
              )}

              <Icon className="relative z-10 h-4 w-4 shrink-0" />
              <span className="relative z-10 hidden sm:inline">{tool.shortName}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}