// Reurns state of the shape as a card
import { useStore } from 'zustand';
import { shapeState } from '../core/math/guardrails';
import { composeAt, effectivePlayhead } from '../core/pipeline/playhead';
import { pipelineStore, toPipeline } from '../store/pipelineStore';
import { playbackStore } from '../store/playbackStore';

const TEXT = {
  mirrored: '⇋ Mirrored: the determinant is negative, so this is a mirror image',
  flat: '▭ Flattened: a scale of 0 has squashed a dimension',
} as const;

export function ShapeBadge() {
  const blocks = useStore(pipelineStore, (s) => s.blocks);
  const playhead = useStore(playbackStore, (s) => s.playhead);
  const mode = useStore(playbackStore, (s) => s.mode);

  const pipeline = toPipeline(blocks);
  const state = shapeState(composeAt(pipeline, effectivePlayhead(playhead, pipeline.length), mode));

  return (
    <div className="shape-status" role="status">
      {state !== 'normal' && <span className={`shape-badge is-${state}`}>{TEXT[state]}</span>}
    </div>
  );
}