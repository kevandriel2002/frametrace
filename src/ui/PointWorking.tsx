import type { Matrix4 } from 'three';
import { useStore } from 'zustand';
import { formatNumber, formatPoint } from '../core/math/format';
import { pointWorking } from '../core/math/working';
import { MODEL_VERTICES } from '../core/models';
import { viewStore } from '../store/viewStore';
import { Terms } from './Terms';

const NAMES = ['x′', 'y′', 'z′', 'w′'] as const;

export function PointWorking({ matrix }: { matrix: Matrix4 }) {
  const model = useStore(viewStore, (s) => s.model);
  const selected = useStore(viewStore, (s) => s.selectedVertex);
  const selectVertex = useStore(viewStore, (s) => s.selectVertex);

  const vertices = MODEL_VERTICES[model];
  const point = selected === null ? undefined : vertices[selected];
  const rows = point ? pointWorking(matrix, point) : [];

  return (
    <section className="point-working" aria-label="Where a corner goes">
      <label className="point-picker">
        Corner{' '}
        <select
          value={selected ?? ''}
          onChange={(event) => selectVertex(event.target.value === '' ? null : Number(event.target.value))}
        >
          <option value="">None: click a corner in the view</option>
          {vertices.map((vertex, index) => (
            <option key={index} value={index}>
              p = {formatPoint(vertex)}
            </option>
          ))}
        </select>
      </label>

      {point ? (
        <div className="point-rows">
          <p>
            p′ = M · p, with p = ({point.map(formatNumber).join(', ')}, 1). Each line is one row of M times p. The
            view marks this corner in blue and labels it p′.
          </p>          
          {rows.map((row, i) => (
            <p key={NAMES[i]} className={i === 3 ? 'point-row point-w' : 'point-row'}>
              {NAMES[i]} = <Terms working={row} />
            </p>
          ))}
          <p>
            <strong>p′ = ({rows.slice(0, 3).map((row) => formatNumber(row.value)).join(', ')})</strong>
          </p>
        </div>
      ) : (
        <p className="hint">Click a corner in the 3D view, or choose one here, to see where M sends it.</p>
      )}
    </section>
  );
}