import { useEffect, type ReactNode } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { STUDIO_TOOLS } from '../../types/studio';
import { useStudioStore } from '../../store/useStudioStore';
import { TopBar } from './TopBar';
import { StudioDock } from './StudioDock';
import { ExportModal } from '../ui/ExportModal';
import { ToastStack } from '../ui/ToastStack';

interface StudioShellProps {
  children: ReactNode;
}

export function StudioShell({ children }: StudioShellProps) {
  const { activeTool, setActiveTool, theme, toggleInspector } = useStudioStore();

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (isTyping || e.metaKey || e.ctrlKey || e.altKey) return;

      const matchedTool = STUDIO_TOOLS.find((t) => t.shortcut === e.key);
      if (matchedTool) {
        setActiveTool(matchedTool.id);
        return;
      }

      if (e.key === '[') {
        toggleInspector();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActiveTool, toggleInspector]);

  return (
    <div className="flex h-full w-full flex-col bg-canvas text-ink">
      <TopBar />

      <div className="studio-dot-grid relative flex min-h-0 flex-1 overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTool}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            className="flex h-full w-full min-w-0 flex-1 flex-col overflow-hidden md:flex-row"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>

      <StudioDock />
      <ExportModal />
      <ToastStack />
    </div>
  );
}