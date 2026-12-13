// Renders timeline controls (Play/Pause, scrubber slider, etc.)
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { useStore } from 'zustand';
import { chapterAt, chapterFill, fractionAtPointer, inPlaybackOrder, listIndexAt, nextBoundary } from '../core/pipeline/chapters';
import { formatOperation } from '../core/pipeline/describe';
import { invertPipeline } from '../core/pipeline/inverse';
import { effectivePlayhead } from '../core/pipeline/playhead';
import { pipelineStore, toPipeline, type OperationKind } from '../store/pipelineStore';
import { SPEEDS, playbackStore } from '../store/playbackStore';
import { FrameToggle } from './FrameToggle';

const THUMB_SIZE = 14;
const TOOLTIP_HALF_WIDTH = 110;

const KIND_LABELS: Record<OperationKind, string> = {
  translate: 'Translate',
  rotate: 'Rotate',
  scale: 'Scale',
};

type Hover = { x: number; index: number };

export function TimelineBar() {
  const blocks = useStore(pipelineStore, (s) => s.blocks);
  const playhead = useStore(playbackStore, (s) => s.playhead);
  const playing = useStore(playbackStore, (s) => s.playing);
  const speed = useStore(playbackStore, (s) => s.speed);
  const direction = useStore(playbackStore, (s) => s.direction);
  const mode = useStore(playbackStore, (s) => s.mode);
  const canRewind = useStore(pipelineStore, (s) => invertPipeline(toPipeline(s.blocks)) !== null);
  const { play, rewind, pause, scrubTo, jumpToEnd, setSpeed } = playbackStore.getState();
  const [hover, setHover] = useState<Hover | null>(null);

  const stepCount = blocks.length;
  const t = effectivePlayhead(playhead, stepCount);
  const empty = stepCount === 0;
  const rewinding = playing && direction === -1;
  const playingForward = playing && direction === 1;

  const chapters = inPlaybackOrder(blocks, mode);
  const stepNumber = (position: number) => listIndexAt(position, stepCount, mode) + 1;

  const current = chapterAt(t, stepCount);
  const currentBlock = current === null ? undefined : chapters[current];
  const valueText =
    current !== null && currentBlock
      ? `Step ${stepNumber(current)} (${current + 1} of ${stepCount} in this reading), ${KIND_LABELS[currentBlock.op.kind]} ${formatOperation(currentBlock.op)}, ${Math.round(chapterFill(t, current) * 100)}% done`
      : 'No steps';
  const hoverBlock = hover ? chapters[hover.index] : undefined;

  const onTrackMove = (event: PointerEvent<HTMLDivElement>) => {
    if (empty) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const index = chapterAt(fractionAtPointer(x, rect.width, THUMB_SIZE) * stepCount, stepCount);
    if (index === null) return;
    const left = Math.min(Math.max(x, TOOLTIP_HALF_WIDTH), Math.max(rect.width - TOOLTIP_HALF_WIDTH, TOOLTIP_HALF_WIDTH));
    setHover({ x: left, index });
  };

  const onSliderKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key !== 'PageUp' && event.key !== 'PageDown') return;
    event.preventDefault();
    scrubTo(nextBoundary(t, stepCount, event.key === 'PageUp' ? 1 : -1));
  };

  return (
    <div className="timeline" data-tour="timeline">
      <button
        type="button"
        onClick={() => (rewinding ? pause() : rewind(stepCount))}
        disabled={empty || !canRewind || (t === 0 && !rewinding)}
        title={canRewind ? 'Rewind to the identity' : 'Unavailable: a scale of 0 cannot be undone'}
        className="timeline-play"
      >
        {rewinding ? 'Pause' : 'Rewind'}
      </button>
      <button
        type="button"
        onClick={() => (playingForward ? pause() : play(stepCount))}
        disabled={empty}
        className="timeline-play"
      >
        {playingForward ? 'Pause' : 'Play'}
      </button>

      <div className="timeline-track" onPointerMove={onTrackMove} onPointerLeave={() => setHover(null)}>
        <div className="timeline-chapters" aria-hidden="true">
          {chapters.map((block, index) => (
            <div
              key={block.id}
              className={[
                'timeline-chapter',
                `chapter-${block.op.kind}`,
                index === current ? 'is-current' : '',
                index === hover?.index ? 'is-hovered' : '',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              <div className="timeline-chapter-fill" style={{ width: `${chapterFill(t, index) * 100}%` }} />
            </div>
          ))}
        </div>

        <input
          type="range"
          className="timeline-slider"
          min={0}
          max={Math.max(stepCount, 1)}
          step={0.01}
          value={t}
          disabled={empty}
          onChange={(event) => scrubTo(event.target.valueAsNumber)}
          onKeyDown={onSliderKeyDown}
          aria-label="Timeline"
          aria-valuetext={valueText}
        />

        {hover && hoverBlock && (
          <div className="timeline-tooltip" style={{ left: hover.x }} aria-hidden="true">
            <span className="timeline-tooltip-step">Step {stepNumber(hover.index)}</span>            <span>{KIND_LABELS[hoverBlock.op.kind]}</span>
            <span className="timeline-tooltip-op">{formatOperation(hoverBlock.op)}</span>
          </div>
        )}
      </div>

      <span className="timeline-readout">
        {t.toFixed(2)} / {stepCount}
      </span>

      <span
        className="tooltip-wrap"
        title={playhead === null ? 'Already showing the full result' : 'Jump to the full result'}
      >
        <button type="button" onClick={jumpToEnd} disabled={playhead === null}>
          End
        </button>
      </span>
      <FrameToggle />
      <label className="timeline-speed">
        Speed
        <select
          value={speed}
          onChange={(event) => {
            const next = SPEEDS.find((s) => s === Number(event.target.value));
            if (next) setSpeed(next);
          }}
        >
          {SPEEDS.map((s) => (
            <option key={s} value={s}>
              {s}×
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}