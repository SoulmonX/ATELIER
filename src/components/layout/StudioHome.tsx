import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, Coffee, Compass, Moon, Sun } from 'lucide-react';
import { useStudioStore } from '../../store/useStudioStore';
import { AtelierLogo } from '../ui/AtelierLogo';
import { Button } from '../ui/Button';
import { StudioTourModal } from '../ui/StudioTourModal';

const BUY_ME_A_COFFEE_URL = 'https://buymeacoffee.com/hardiksolanki';

export function StudioHome() {
  const { activeTool, theme, toggleTheme, openTool } = useStudioStore();
  const [tourOpen, setTourOpen] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.22 }}
      style={{
        paddingTop: 'env(safe-area-inset-top, 0px)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      className="relative flex min-h-[100dvh] flex-col items-center justify-center overflow-hidden bg-canvas px-6 text-ink"
    >
      {/* Subtle ambient studio glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 opacity-45"
        style={{
          background:
            'radial-gradient(50% 45% at 50% 42%, rgba(255, 77, 0, 0.14) 0%, rgba(255, 77, 0, 0) 100%)',
        }}
      />

      {/* Quiet theme toggle in top-right corner */}
      <div
        style={{ top: 'calc(1rem + env(safe-area-inset-top, 0px))' }}
        className="fixed right-4 z-20 sm:right-6"
      >
        <Button
          variant="ghost"
          size="sm"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to Warm Paper' : 'Switch to Matte Obsidian'}
          aria-label="Toggle studio theme"
          icon={theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        />
      </div>

      {/* Minimal Centerpiece */}
      <motion.main
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: 'easeOut' }}
        className="relative z-10 flex flex-col items-center text-center"
      >
        <AtelierLogo
          size={64}
          className="drop-shadow-[0_14px_34px_rgba(255,77,0,0.38)]"
        />

        <h1 className="mt-6 font-serif text-5xl tracking-tight text-ink sm:text-7xl">
          Atelier
        </h1>

        <p className="mt-3 font-mono text-xs tracking-[0.14em] uppercase text-ink-secondary sm:text-sm">
          Private browser-local creative studio
        </p>

        <Button
          variant="primary"
          size="md"
          onClick={() => openTool(activeTool)}
          className="mt-9 gap-2 px-6 py-2.5 text-sm shadow-[0_10px_30px_rgba(255,77,0,0.28)]"
        >
          Open Studio
          <ArrowRight className="h-4 w-4" />
        </Button>

        <div className="mt-4 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setTourOpen(true)}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11px] tracking-[0.08em] uppercase text-ink-secondary transition-colors hover:text-ink"
          >
            <Compass className="h-3.5 w-3.5 text-accent" />
            Quick Tour
          </button>

          <span className="text-ink-muted/40">·</span>

          <a
            href={BUY_ME_A_COFFEE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 font-mono text-[11px] tracking-[0.08em] uppercase text-ink-secondary transition-colors hover:text-accent"
          >
            <Coffee className="h-3.5 w-3.5 text-accent" />
            Support
          </a>
        </div>
      </motion.main>

      <StudioTourModal
        open={tourOpen}
        onClose={() => setTourOpen(false)}
        onStartStudio={(toolId) => {
          setTourOpen(false);
          openTool(toolId ?? activeTool);
        }}
      />
    </motion.div>
  );
}