import { useEffect } from 'react';
import { AnimatePresence } from 'motion/react';
import { useStudioStore } from './store/useStudioStore';
import { StudioHome } from './components/layout/StudioHome';
import { StudioShell } from './components/layout/StudioShell';
import { CarouselTool } from './tools/carousel/CarouselTool';
import { RecorderTool } from './tools/recorder/RecorderTool';
import { AudiogramTool } from './tools/audiogram/AudiogramTool';
import { MagicResizeTool } from './tools/magic-resize/MagicResizeTool';
import { StoryFramesTool } from './tools/story-frames/StoryFramesTool';
import { SilenceCutterTool } from './tools/silence-cutter/SilenceCutterTool';
import { MockupTool } from './tools/mockup/MockupTool';
import { LyricCaptionsTool } from './tools/lyric-captions/LyricCaptionsTool';

export function App() {
  const { view, activeTool, theme } = useStudioStore();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    root.setAttribute('data-theme', theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0B0B0C' : '#F5F4F0');
    }
  }, [theme]);

  return (
    <AnimatePresence mode="wait">
      {view === 'home' ? (
        <StudioHome key="studio-home" />
      ) : (
        <StudioShell key="studio-workspace">
          {activeTool === 'carousel' && <CarouselTool />}
          {activeTool === 'recorder' && <RecorderTool />}
          {activeTool === 'audiogram' && <AudiogramTool />}
          {activeTool === 'magic-resize' && <MagicResizeTool />}
          {activeTool === 'story-frames' && <StoryFramesTool />}
          {activeTool === 'silence-cutter' && <SilenceCutterTool />}
          {activeTool === 'mockup' && <MockupTool />}
          {activeTool === 'lyric-captions' && <LyricCaptionsTool />}
        </StudioShell>
      )}
    </AnimatePresence>
  );
}

export default App;