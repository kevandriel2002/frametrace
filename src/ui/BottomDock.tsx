// Collapsible bottom dock for matrix inspector
import { useState } from 'react';
import { InspectorPanel } from './InspectorPanel';
import { Splitter } from './Splitter';

export function BottomDock() {
  const [open, setOpen] = useState(true);

  return (
    <section className="dock" aria-label="Inspector" data-tour="inspector">
      {open && (
        <Splitter
          sizeKey="dockHeight"
          orientation="horizontal"
          growth={-1}
          label="Resize the inspector"
          className="splitter-dock"
        />
      )}
      <div className="dock-header">
        <span className="dock-tab">Inspector</span>
        <button
          type="button"
          className="dock-toggle"
          aria-expanded={open}
          aria-controls="dock-body"
          onClick={() => setOpen((wasOpen) => !wasOpen)}
        >
          {open ? 'Hide' : 'Show'}
        </button>
      </div>
      {open && (
        <div id="dock-body" className="dock-body">
          <InspectorPanel />
        </div>
      )}
    </section>
  );
}