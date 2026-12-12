import { useRef } from 'react';

export function HelpButton() {
  const dialog = useRef<HTMLDialogElement>(null);

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        Help
      </button>
      <dialog ref={dialog} className="help-dialog" aria-labelledby="help-title">
        <h2 id="help-title">Using FrameTrace</h2>
        <dl>
          <dt>Object</dt>
          <dd>Choose what to transform. The cube, line and plane can show their corner coordinates.</dd>
          <dt>Pipeline</dt>
          <dd>Add translate, rotate and scale steps. Open “About” on a rotate or scale step to choose its pivot. Drag ⠿ or use ↑ ↓ to change their order. Rotate steps have a dial: drag it (hold Shift for 1° steps) or type degrees or radians. Scale steps warn about values of 0, very small or very large values, and explain negative values. A badge in the view shows when the result is mirrored or flattened, and the F on the house and cube reads backwards in a mirror.</dd>          
          <dt>Concepts</dt>
          <dd>Choose a concept to load a ready-made example: T·R vs R·T, mirror vs half-turn, or rotating about the origin vs the object’s centre. Switch between its two versions; the other version appears as a faint wireframe ghost so you can compare them. Loading a concept replaces your steps, and Undo brings them back.</dd>
          <dt>Lock</dt>
          <dd>Lock translate, rotate or scale steps so they can’t be changed, added or deleted while you experiment with the others. Locked steps can still be moved, and Undo still works on everything.</dd>
          <dt>View</dt>
          <dd>Drag to orbit, scroll to zoom, right-drag to pan. Frame flies the camera to the object; Reset goes back to the starting view; Front, Right and Top turn around the point you're looking at. If the object leaves the screen, an arrow on the edge points to it and shows how far away it is. Click the arrow to frame it.</dd>
          <dt>Reading</dt>
          <dd>World / Local in the timeline bar. World runs the steps top to bottom about the world axes; Local runs them bottom to top about the object’s own axes. Both end in the same place.</dd>
          <dt>Timeline</dt>
          <dd>Play, scrub or rewind through the steps. Rewind replays backwards; it does not change your pipeline.</dd>
          <dt>Inspector</dt>
          <dd>The current step's matrix and the product so far. Hover a cell to see what it controls. Point at a cell of the product to see its row × column working. Click a corner of the object (or choose one under Corner) to see p′ = M · p worked out.</dd>
          <dt>Code</dt>
          <dd>
            Shows code that builds the same matrix as your pipeline. It follows the reading you've chosen:
            world uses premultiply, local uses multiply. Copy it into your own Three.js project.
          </dd>
        </dl>
        <h3>Keyboard</h3>
        <ul>
          <li>Ctrl+Z: undo · Ctrl+Y or Ctrl+Shift+Z: redo</li>
          <li>F: frame the object · Home: reset the view</li>
          <li>Reorder a step: Tab to ⠿, Space to pick up, arrow keys to move, Space to drop</li>
          <li>Esc: close this dialog or the tutorial</li>
        </ul>
        <form method="dialog">
          <button type="submit">Close</button>
        </form>
      </dialog>
    </>
  );
}