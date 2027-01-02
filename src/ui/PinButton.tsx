import { useStore } from 'zustand';
import { togglePin } from '../store/pin';
import { viewStore } from '../store/viewStore';

export function PinButton() {
  const pinned = useStore(viewStore, (s) => s.pinned);

  return (
    <button
      type="button"
      className="pin-button"
      aria-pressed={pinned}
      onClick={togglePin}
      title={
        pinned
          ? 'Remove the pinned ghost (P)'
          : 'Keep a faint copy of this result, then change a step to compare (P)'
      }
    >
      Pin result
    </button>
  );
}