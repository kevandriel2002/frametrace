// dnd functionality
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
// Shows one step with its number, title and a delete button, followed by right inputs
import type { Axis, Operation } from '../core/pipeline/types';
import { pipelineStore, type Block } from '../store/pipelineStore';
import { NumberField } from './NumberField';
import { Vec3Fields } from './Vec3Fields';
import { useStore } from 'zustand';
import { effectivePlayhead, blockProgress } from '../core/pipeline/playhead';
import { playbackStore } from '../store/playbackStore';
import { PivotEditor } from './PivotEditor';
import { AngleDial } from './AngleDial';
import { piFraction, toDegrees, toRadians } from '../core/math/angles';
import { formatNumber } from '../core/math/format';
import { describeTurns } from '../core/pipeline/rotationGuide';
// Step Warnings
import { withAxis } from '../core/math/guardrails';
import { StepWarnings } from './StepWarnings';

const TITLES: Record<Operation['kind'], string> = {
  translate: 'Translate',
  rotate: 'Rotate',
  scale: 'Scale',
};

const AXES: readonly Axis[] = ['x', 'y', 'z'];

type Props = {
  block: Block;
// Shows order steps run in
  index: number;
  count: number;
};

export function BlockCard({ block, index, count }: Props) {
  const { removeBlock, moveBlock } = pipelineStore.getState();
  const locked = useStore(pipelineStore, (s) => s.locks[block.op.kind]);
  // dnd functionality
  const progress = useStore(playbackStore, (s) =>
    blockProgress(effectivePlayhead(s.playhead, count), index, count, s.mode),
  );

  // dnd functionality
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } =
    useSortable({ id: block.id }); // Registers card with dnd-kit

  const status = progress >= 1 ? 'done' : progress <= 0 ? 'pending' : 'active';

  // dnd functionality
  const className = [
    'block',
    `block-${block.op.kind}`,
    `is-${status}`,
    isDragging ? 'is-dragging' : '',
    locked ? 'is-locked' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const step = index + 1;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={className}
    >
      <div className="block-header">
        <button
          type="button"
          ref={setActivatorNodeRef}
          className="drag-handle"
          aria-label={`Reorder step ${step}`}
          {...attributes} // Adds accessibility attributes
          {...listeners}
        >
          ⠿
        </button>
        <span className="block-index">{step}</span>
        <span className="block-title">{TITLES[block.op.kind]}</span>
        {locked && (
          <span className="lock-badge" title="Locked. Unlock it in the Lock bar above.">
            🔒
          </span>
        )}
        <button
          type="button"
          className="icon-button"
          onClick={() => moveBlock(block.id, index - 1)}
          disabled={index === 0}
          aria-label={`Move step ${step} up`}
        >
          ↑
        </button>
        <button
          type="button"
          className="icon-button"
          onClick={() => moveBlock(block.id, index + 1)}
          disabled={index === count - 1}
          aria-label={`Move step ${step} down`}
        >
          ↓
        </button>
        <button
          type="button"
          className="icon-button icon-button-danger"
          onClick={() => removeBlock(block.id)}
          disabled={locked}
          aria-label={`Delete step ${step}`}
        >
          ✕
        </button>
      </div>
      {status === 'active' && (
        <div className="block-progress" style={{ width: `${progress * 100}%` }} />
      )}
      <fieldset className="block-fields" disabled={locked} aria-label={`Step ${step} values`}>
        <BlockEditor block={block} locked={locked} />
      </fieldset>
    </li>
  );
}


function BlockEditor({ block, locked }: { block: Block; locked: boolean }) {  const { id, op } = block;
  const { beginEdit, editBlock, endEdit, replaceBlock } = pipelineStore.getState();

  switch (op.kind) {
    case 'translate':
      return (
        <Vec3Fields
          value={op.offset}
          step={0.5}
          onChange={(offset) => editBlock(id, { ...op, offset })}
          onEditStart={beginEdit}
          onEditEnd={endEdit}
        />
      );
    case 'scale':
      return (
        <>
          <Vec3Fields
            value={op.factors}
            step={0.1}
            onChange={(factors) => editBlock(id, { ...op, factors })}
            onEditStart={beginEdit}
            onEditEnd={endEdit}
          />
          <StepWarnings
            op={op}
            onFix={(axis, value) => replaceBlock(id, { ...op, factors: withAxis(op.factors, axis, value) })}
          />
          <PivotEditor id={id} op={op} />
        </>
      );
    case 'rotate': {
      const pi = piFraction(op.angleDeg);
      const turns = describeTurns(op.angleDeg);
      return (
        <>
          <div className="rotate-editor">
            <AngleDial
              value={op.angleDeg}
              disabled={locked}
              onEditStart={beginEdit}
              onChange={(angleDeg) => editBlock(id, { ...op, angleDeg })}
              onEditEnd={endEdit}
              onStep={(angleDeg) => replaceBlock(id, { ...op, angleDeg })}
            />
            <div className="rotate-fields">
              <select
                aria-label="Rotation axis"
                value={op.axis}
                onChange={(event) => {
                  const axis = AXES.find((a) => a === event.target.value);
                  if (axis) replaceBlock(id, { ...op, axis });
                }}
              >
                {AXES.map((axis) => (
                  <option key={axis} value={axis}>
                    {axis.toUpperCase()} axis
                  </option>
                ))}
              </select>
              <NumberField
                label="deg"
                step={15}
                value={op.angleDeg}
                format={formatNumber}
                onChange={(angleDeg) => editBlock(id, { ...op, angleDeg })}
                onEditStart={beginEdit}
                onEditEnd={endEdit}
              />
              <NumberField
                label="rad"
                step={0.05}
                value={toRadians(op.angleDeg)}
                format={formatNumber}
                onChange={(radians) => editBlock(id, { ...op, angleDeg: toDegrees(radians) })}
                onEditStart={beginEdit}
                onEditEnd={endEdit}
              />
            </div>
          </div>
          <p className="rotate-hint">
            {pi !== null && `${formatNumber(op.angleDeg)}° = ${pi} rad. `}
            {turns !== null && `That’s ${turns}; the ring shows one turn. `}
            Positive turns counter-clockwise, seen from the tip of the {op.axis.toUpperCase()} axis.
          </p>
          <PivotEditor id={id} op={op} />
        </>
      );
    }
  }
}