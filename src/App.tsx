import logo from './assets/logo.svg'
import { useEffect } from 'react';
// Displays PipelinePanel(user controls) and ViewportCanvas(geometric implementation)
import { PipelinePanel } from './ui/PipelinePanel';
import { ViewportCanvas } from './ui/ViewportCanvas';
import { useUndoShortcuts } from './ui/useUndoShortcuts';
import { useViewShortcuts } from './ui/useViewShortcuts';
import { TimelineBar } from './ui/TimelineBar';
import { usePlaybackClock } from './ui/usePlaybackClock';
import { followPipelineEdits } from './store/links';
import { pipelineStore } from './store/pipelineStore';
import { playbackStore } from './store/playbackStore';
import { BottomDock } from './ui/BottomDock';
import { CodeDrawer } from './ui/CodeDrawer';
import { startTutorialController } from './tutorial/controller';
import { hasSeenTutorial } from './tutorial/seen';
import { TutorialOverlay } from './tutorial/TutorialOverlay';
import { tutorialStore } from './tutorial/tutorialStore';
import { HelpButton } from './ui/HelpButton';
import { FrameBadge } from './ui/FrameBadge';
import { TutorialButton } from './tutorial/TutorialButton';
import { ViewButtons } from './ui/ViewButtons';
import { ShapeBadge } from './ui/ShapeBadge';
import { PinBadge } from './ui/PinBadge';
import { Splitter } from './ui/Splitter';
import { FileButtons } from './ui/FileButtons';

function App() {
  useUndoShortcuts();
  useViewShortcuts();
  usePlaybackClock();
  useEffect(() => followPipelineEdits(pipelineStore, playbackStore), []);
  useEffect(() => startTutorialController(), []);
  useEffect(() => {
    if (!hasSeenTutorial()) tutorialStore.getState().start();
  }, []);
  return (
    <div className="app">
      <header className='app-header'>
        <TutorialButton />
        <HelpButton />
        <CodeDrawer />
        <img src={logo} alt='' className='app-logo' />
        <span className='app-title'>FrameTrace</span>
        <FileButtons />
      </header>
      <PipelinePanel />
      <Splitter
        sizeKey="panelWidth"
        orientation="vertical"
        growth={1}
        label="Resize the pipeline panel"
        className="splitter-panel"
      />
      <main className="app-viewport" data-tour="viewport">
        <ViewportCanvas />
        <div className='viewport-badges'>
          <FrameBadge />
          <ShapeBadge />
          <PinBadge />
        </div>
        <ViewButtons />
      </main>
      <TimelineBar />
      <BottomDock />
      <TutorialOverlay />
    </div>
  );
}

export default App;