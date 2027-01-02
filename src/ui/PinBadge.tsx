// Badge to inform user of ghost 
import { useStore } from 'zustand';
import { togglePin } from '../store/pin';
import { viewStore } from '../store/viewStore';

export function PinBadge() {
  const pinned = useStore(viewStore, (s) => s.pinned);
  if (!pinned) return null;

  return (
    <span className="pin-badge">
      Wireframe ghost: your pinned result
      <button type="button" className="pin-badge-close" onClick={togglePin} aria-label="Unpin the result">
        ✕
      </button>
    </span>
  );
}