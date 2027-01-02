import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  Download,
  Feather,
  Film,
  GalleryHorizontalEnd,
  Keyboard,
  Laptop,
  Lock,
  MonitorPlay,
  Scissors,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import type { ToolId } from '../../types/studio';
import { AtelierLogo } from './AtelierLogo';
import { Button } from './Button';

interface StudioTourModalProps {
  open: boolean;
  onClose: () => void;
  onStartStudio: (toolId?: ToolId) => void;
}

const TOUR_TOOLS: Array<{
  id: ToolId;
  name: string;
  desc: string;
  icon: LucideIcon;
}> = [
  { id: 'carousel', name: 'Seamless Carousel', desc: 'Swipeable IG multi-slide canvas', icon: GalleryHorizontalEnd },
  { id: 'recorder', name: 'Zoom Recorder', desc: 'Screen capture + smooth zoom targets', icon: MonitorPlay },
  { id: 'audiogram', name: 'Audiogram', desc: 'Reactive waveforms for audio clips', icon: AudioLines },
  { id: 'magic-resize', name: 'Magic Resize', desc: 'Local AI cutout + multi-aspect export', icon: Sparkles },
  { id: 'story-frames', name: 'Story Frames', desc: 'Polaroid, 35mm film & color filters', icon: Film },
  { id: 'silence-cutter', name: 'Silence Cutter', desc: 'Auto-remove dead air from video/audio', icon: Scissors },
  { id: 'mockup', name: 'Device Mockups', desc: '3D iPhone & MacBook animations', icon: Laptop },
  { id: 'lyric-captions', name: 'Lyric Subtitles', desc: 'Calligraphy lyrics on video or photo', icon: Feather },
];

const TOTAL_STEPS = 4;

export function StudioTourModal({ open, onClose, onStartStudio }: StudioTourModalProps) {
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!open) {
      setStep(0);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowRight') {
        setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setStep((prev) => Math.max(0, prev - 1));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onClick={onClose}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[86dvh] w-full max-w-lg flex-col overflow-hidden rounded-3xl border border-hairline-strong bg-surface shadow-[0_28px_80px_rgba(0,0,0,0.6)]"
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-hairline px-5 py-3.5">
              <div className="flex items-center gap-2.5">
                <AtelierLogo size={22} />
                <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-ink-secondary">
                  Quick Tour · {step + 1} / {TOTAL_STEPS}
                </span>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer rounded-lg p-1.5 text-ink-muted transition-colors hover:bg-elevated hover:text-ink"
                aria-label="Close tour"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Step Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 14 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -14 }}
                  transition={{ duration: 0.16 }}
                >
                  {step === 0 && (
                    <div className="space-y-4">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                          Welcome to Atelier
                        </span>
                        <h2 className="mt-1 font-serif text-3xl text-ink">
                          Your private creative studio
                        </h2>
                        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
                          Atelier brings 8 creator tools into one fast workspace — built for
                          Instagram Reels, Carousels, Stories, and YouTube.
                        </p>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                            <Lock className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-ink">100% Browser-Local</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              Your photos, videos, and audio never leave your device. No sign-ups,
                              no cloud queues, and zero watermarks.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                            <Download className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-ink">Up to 4K Export</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              Export crisp MP4s, PNGs, WAVs, or ZIP bundles directly to your laptop
                              or straight to your iPhone Photos app.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 1 && (
                    <div className="space-y-3.5">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                          8 Tools · One Dock
                        </span>
                        <h2 className="mt-1 font-serif text-3xl text-ink">
                          Pick a tool to start
                        </h2>
                        <p className="mt-1 text-xs text-ink-secondary">
                          Switch anytime from the bottom dock — or tap any card below to jump
                          straight in.
                        </p>
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        {TOUR_TOOLS.map((tool) => {
                          const Icon = tool.icon;
                          return (
                            <button
                              key={tool.id}
                              type="button"
                              onClick={() => onStartStudio(tool.id)}
                              className="group flex cursor-pointer items-center gap-2.5 rounded-xl border border-hairline bg-canvas p-2.5 text-left transition-colors hover:border-accent hover:bg-accent/10"
                            >
                              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-elevated text-accent">
                                <Icon className="h-4 w-4" />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-ink group-hover:text-accent">
                                  {tool.name}
                                </p>
                                <p className="truncate text-[10px] text-ink-muted">{tool.desc}</p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {step === 2 && (
                    <div className="space-y-4">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                          Workspace Layout
                        </span>
                        <h2 className="mt-1 font-serif text-3xl text-ink">
                          Simple 3-part studio
                        </h2>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[11px] font-bold text-white">
                            1
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-ink">Top Bar &amp; Export</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              Tap the Atelier logo to return home, toggle Dark/Light mode, open the
                              Controls panel, or hit the orange Export button when ready.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[11px] font-bold text-white">
                            2
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-ink">Live Preview Stage</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              Drop your media in the center stage. Click or tap the canvas to
                              play/pause, set zoom targets, or watch every edit update live.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent font-mono text-[11px] font-bold text-white">
                            3
                          </span>
                          <div>
                            <p className="text-xs font-semibold text-ink">Controls Panel &amp; Dock</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              Fine-tune fonts, filters, quality, and timing in the Controls panel,
                              and switch between all 8 tools from the bottom dock.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {step === 3 && (
                    <div className="space-y-4">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-accent">
                          Pro Tips
                        </span>
                        <h2 className="mt-1 font-serif text-3xl text-ink">
                          Works great on iPhone &amp; laptop
                        </h2>
                      </div>

                      <div className="space-y-2.5">
                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                            <Smartphone className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-ink">iPhone Live Split-Screen</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              Opening Controls on mobile splits the screen so your preview stays
                              visible above your sliders. Tap the top handle to expand or collapse.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                            <SlidersHorizontal className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-ink">Paste Photos &amp; Sync Lyrics</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              In Lyric Subtitles, switch to Photo + Music, press Ctrl+V to paste
                              any photo, and tap Space (or Stamp Line) to sync lyrics to the beat.
                            </p>
                          </div>
                        </div>

                        <div className="flex items-start gap-3 rounded-2xl border border-hairline bg-canvas p-3">
                          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-accent/15 text-accent">
                            <Keyboard className="h-4 w-4" />
                          </div>
                          <div>
                            <p className="text-xs font-semibold text-ink">Desktop Shortcuts</p>
                            <p className="mt-0.5 text-[11px] leading-relaxed text-ink-secondary">
                              Press keys <span className="font-mono text-ink">1–8</span> to jump
                              between tools and <span className="font-mono text-ink">[</span> to
                              toggle the Controls sidebar.
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Footer with step dots & navigation */}
            <div className="flex shrink-0 items-center justify-between border-t border-hairline px-5 py-3.5">
              {/* Progress Dots */}
              <div className="flex items-center gap-1.5">
                {Array.from({ length: TOTAL_STEPS }).map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setStep(idx)}
                    aria-label={`Go to step ${idx + 1}`}
                    className={`h-1.5 cursor-pointer rounded-full transition-all ${
                      idx === step ? 'w-5 bg-accent' : 'w-1.5 bg-hairline-strong hover:bg-ink-muted'
                    }`}
                  />
                ))}
              </div>

              {/* Navigation Buttons */}
              <div className="flex items-center gap-2">
                {step > 0 ? (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setStep((prev) => Math.max(0, prev - 1))}
                    icon={<ArrowLeft className="h-3.5 w-3.5" />}
                  >
                    Back
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={onClose}>
                    Skip
                  </Button>
                )}

                {step < TOTAL_STEPS - 1 ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setStep((prev) => Math.min(TOTAL_STEPS - 1, prev + 1))}
                  >
                    Next
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => onStartStudio()}
                  >
                    Start Creating
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}