// Locking UI
import { useStore } from 'zustand';
import { pipelineStore, type OperationKind } from '../store/pipelineStore';

const KINDS: { kind: OperationKind; label: string }[] = [
  { kind: 'translate', label: 'Translate' },
  { kind: 'rotate', label: 'Rotate' },
  { kind: 'scale', label: 'Scale' },
];

export function LockBar() {
  const locks = useStore(pipelineStore, (s) => s.locks);
  const { toggleLock } = pipelineStore.getState();

  return (
    <div className="lock-bar" role="group" aria-label="Lock steps" data-tour="locks">
      <span className="lock-bar-label">Lock</span>
      {KINDS.map(({ kind, label }) => (
        <button
          key={kind}
          type="button"
          className={`lock-toggle lock-${kind}`}
          aria-pressed={locks[kind]}
          title={locks[kind] ? `${label} steps are locked. Click to unlock.` : `Freeze every ${label.toLowerCase()} step`}
          onClick={() => toggleLock(kind)}
        >
          <span aria-hidden="true">{locks[kind] ? '🔒' : '🔓'}</span> {label}
        </button>
      ))}
    </div>
  );
}