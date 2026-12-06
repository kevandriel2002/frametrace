// Names the two matrices being multiplied, then shows four terms and the total.
import { cellWorking } from '../core/math/working';
import { formatOperation } from '../core/pipeline/describe';
import type { ProductFactors } from '../core/pipeline/factors';
import { Terms } from './Terms';

export type CellRef = { row: number; col: number };

type Props = { factors: ProductFactors | null; cell: CellRef | null };

export function CellWorking({ factors, cell }: Props) {
  if (!cell) {
    return <p className="cell-working hint">Point at a cell of the product (or Tab to it) to see how it’s worked out.</p>;
  }
  if (!factors) {
    return <p className="cell-working hint">No step has run yet, so the product is still the identity matrix.</p>;
  }

  const { row, col } = cell;
  const step = `${formatOperation(factors.op)}${factors.progress < 1 ? ' (part-way)' : ''}`;
  const before = factors.position === 0 ? 'I (nothing before it)' : 'everything before it';
  const [leftName, rightName] = factors.stepOnLeft ? [step, before] : [before, step];

  return (
    <p className="cell-working" aria-live="polite">
      Row {row + 1}, column {col + 1} = row {row + 1} of <em>{leftName}</em> · column {col + 1} of{' '}
      <em>{rightName}</em>
      <br />= <Terms working={cellWorking(factors.left, factors.right, row, col)} />
    </p>
  );
}