import { motion } from 'motion/react';
import {
  GalleryHorizontalEnd,
  MonitorPlay,
  AudioLines,
  Sparkles,
  Film,
  Scissors,
  Laptop,
  Feather,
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
  'lyric-captions': Feather,
};

export function StudioDock() {
  const { activeTool, setActiveTool } = useStudioStore();

  return (
    <nav
      aria-label="Studio Tools"
      className="pointer-events-none fixed inset-x-0 bottom-4 z-30 flex justify-center px-3"
    >
      <div className="studio-glass pointer-events-auto flex max-w-full items-center gap-0.5 overflow-x-auto rounded-2xl border border-hairline p-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.32)] sm:gap-1">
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
                'relative flex shrink-0 cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2 text-xs font-medium transition-colors select-none sm:px-3',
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