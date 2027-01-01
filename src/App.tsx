import { useStudioStore } from './store/useStudioStore';
import { StudioShell } from './components/layout/StudioShell';
import { CarouselTool } from './tools/carousel/CarouselTool';
import { RecorderTool } from './tools/recorder/RecorderTool';
import { AudiogramTool } from './tools/audiogram/AudiogramTool';
import { MagicResizeTool } from './tools/magic-resize/MagicResizeTool';
import { StoryFramesTool } from './tools/story-frames/StoryFramesTool';
import { SilenceCutterTool } from './tools/silence-cutter/SilenceCutterTool';
import { MockupTool } from './tools/mockup/MockupTool';

export function App() {
  const { activeTool } = useStudioStore();

  return (
    <StudioShell>
      {activeTool === 'carousel' && <CarouselTool />}
      {activeTool === 'recorder' && <RecorderTool />}
      {activeTool === 'audiogram' && <AudiogramTool />}
      {activeTool === 'magic-resize' && <MagicResizeTool />}
      {activeTool === 'story-frames' && <StoryFramesTool />}
      {activeTool === 'silence-cutter' && <SilenceCutterTool />}
      {activeTool === 'mockup' && <MockupTool />}
    </StudioShell>
  );
}

export default App;