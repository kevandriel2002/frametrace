import { useRef, type MouseEvent } from 'react';
import { useStore } from 'zustand';
import { FONT_OPTIONS } from '../core/display';
import { displayStore } from '../store/displayStore';

type Section = { term: string; summary: string; points: string[] };

const SECTIONS: Section[] = [
  {
    term: 'Object',
    summary: 'Pick the shape to transform',
    points: [
      'Choose the house, cube, line or plane. Your steps stay the same when you switch.',
      'The cube, line and plane can show their corner coordinates (One corner / All corners).',
    ],
  },
  {
    term: 'Pipeline',
    summary: 'Add, edit and reorder steps',
    points: [
      'Add translate, rotate and scale steps with the + buttons.',
      'Drag ⠿ or use ↑ ↓ to change the order.',
      'Rotate steps have a dial: drag it (hold Shift for 1° steps), or type degrees or radians.',
      'Open “About” on a rotate or scale step to choose its pivot.',
      'Scale steps warn about 0, very small or very large values, and explain negative ones.',
    ],
  },
  {
    term: 'Concepts',
    summary: 'Ready-made examples to compare',
    points: [
      'Load T·R vs R·T, mirror vs half-turn, or rotating about the origin vs the object’s centre.',
      'Switch between the two versions; the other one appears as a faint wireframe ghost.',
      'Loading a concept replaces your steps. Undo brings them back.',
    ],
  },
  {
    term: 'Lock',
    summary: 'Freeze steps while you experiment',
    points: [
      'Lock translate, rotate or scale steps so they can’t be changed, added or deleted.',
      'Locked steps can still be moved, and Undo still works on everything.',
    ],
  },
  {
    term: 'View',
    summary: 'Move the camera and find the object',
    points: [
      'Drag to orbit, scroll to zoom, right-drag to pan.',
      'Frame flies to the object; Reset goes back to the starting view; Front, Right and Top turn around the point you’re looking at.',
      'If the object leaves the screen, an arrow on the edge points to it. Click the arrow to frame it.',
      'A badge in the view shows when the result is mirrored or flattened. The F on the house and cube reads backwards in a mirror.',
      'Pin result (P) keeps a faint wireframe of where the object ends up now. Change a step, and compare the new result with the pinned one.',
    ],
  },
  {
    term: 'Reading',
    summary: 'World or Local order',
    points: [
      'World runs the steps top to bottom, about the world axes.',
      'Local runs them bottom to top, about the object’s own axes.',
      'Both are the same matrix, so they end in the same place.',
    ],
  },
  {
    term: 'Timeline',
    summary: 'Play, scrub and rewind',
    points: [
      'Each coloured segment is one step, in the colour of its card. Point at a segment to see which step it is.',
      'In Local the segments run in reverse, because the steps play bottom to top.',
      'Rewind plays backwards; it doesn’t change your pipeline.',
    ],
  },
  {
    term: 'Inspector',
    summary: 'The matrices, cell by cell',
    points: [
      'Shows the current step’s matrix and the product so far.',
      'Hover a cell to see what it controls. Point at a cell of the product to see its row × column working.',
      'Click a corner of the object (or choose one under Corner) to see p′ = M · p worked out.',
    ],
  },
  {
    term: 'Code',
    summary: 'The same matrix as Three.js or GLM code',
    points: [
      'Builds the same matrix as your pipeline, coloured like a code editor.',
      'It follows your reading: World uses premultiply, Local uses multiply.',
      'Copy it into your own project.',
    ],
  },
  {
    term: 'Save & open',
    summary: 'Keep a pipeline in a file',
    points: [
      'Save downloads your steps, the object and the reading as a small .json file.',
      'Open loads a saved file. It replaces your steps, and Undo brings them back.',
      'The file is plain text, so you can keep it, share it or attach it to a bug report.',
    ],
  },
  {
    term: 'Layout',
    summary: 'Resize the panels',
    points: [
      'Drag the lines between the panel, the view, the inspector and the code drawer.',
      'Double-click a line to put it back. Sizes and font are remembered in this browser.',
    ],
  },
];

const SHORTCUTS: { keys: string[]; action: string }[] = [
  { keys: ['Ctrl', 'Z'], action: 'Undo' },
  { keys: ['Ctrl', 'Y'], action: 'Redo (or Ctrl + Shift + Z)' },
  { keys: ['F'], action: 'Frame the object' },
  { keys: ['Home'], action: 'Reset the view' },
  { keys: ['P'], action: 'Pin the result as a ghost, or unpin it' },
  { keys: ['←', '→'], action: 'Scrub the timeline (when it has focus)' },
  { keys: ['Page Up', 'Page Down'], action: 'Jump a whole step on the timeline' },
  { keys: ['Space'], action: 'Pick up or drop a step (Tab to ⠿ first, then arrow keys to move)' },
  { keys: ['←', '→', '↑', '↓'], action: 'Resize (Tab to a dividing line first; Shift for bigger steps)' },
  { keys: ['Esc'], action: 'Close this dialog or the tutorial' },
];

export function HelpButton() {
  const dialog = useRef<HTMLDialogElement>(null);
  const font = useStore(displayStore, (s) => s.font);
  const { setFont, resetLayout } = displayStore.getState();

  const closeOnBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) event.currentTarget.close();
  };

  return (
    <>
      <button type="button" onClick={() => dialog.current?.showModal()}>
        Help
      </button>
      <dialog ref={dialog} className="help-dialog" aria-labelledby="help-title" onClick={closeOnBackdrop}>
        <header className="help-header">
          <h2 id="help-title">Using FrameTrace</h2>
          <form method="dialog">
            <button type="submit" className="help-close" aria-label="Close help">
              ✕
            </button>
          </form>
        </header>

        <div className="help-body">
          {SECTIONS.map(({ term, summary, points }) => (
            <details key={term} name="help-section" className="help-section">
              <summary>
                <span className="help-term">{term}</span>
                <span className="help-summary">{summary}</span>
              </summary>
              <ul className="help-points">
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            </details>
          ))}

          <details name="help-section" className="help-section">
            <summary>
              <span className="help-term">Keyboard</span>
              <span className="help-summary">Shortcuts</span>
            </summary>
            <table className="help-keys">
              <tbody>
                {SHORTCUTS.map(({ keys, action }) => (
                  <tr key={action}>
                    <th scope="row">
                      {keys.map((key) => (
                        <kbd key={key}>{key}</kbd>
                      ))}
                    </th>
                    <td>{action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>

          <details name="help-section" className="help-section">
            <summary>
              <span className="help-term">Display</span>
              <span className="help-summary">Font and panel sizes</span>
            </summary>
            <div className="help-display">
              <label className="help-setting">
                Text font
                <select
                  value={font}
                  onChange={(event) => {
                    const next = FONT_OPTIONS.find((option) => option.id === event.target.value);
                    if (next) setFont(next.id);
                  }}
                >
                  {FONT_OPTIONS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <button type="button" onClick={resetLayout}>
                Reset panel sizes
              </button>
            </div>
          </details>
        </div>
      </dialog>
    </>
  );
}