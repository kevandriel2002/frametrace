// Render guardrail warnings
import { stepWarnings } from '../core/math/guardrails';
import type { Axis, Operation } from '../core/pipeline/types';

type Props = {
  op: Operation;
  onFix: (axis: Axis, value: number) => void;
};

export function StepWarnings({ op, onFix }: Props) {
  const warnings = stepWarnings(op);
  if (warnings.length === 0) return null;

  return (
    <ul className="step-warnings">
      {warnings.map(({ kind, severity, axis, suggestion, message }) => (
        <li
          key={`${kind}-${axis ?? 'all'}`}
          className={`step-warning is-${severity}`}
          role={severity === 'warning' ? 'alert' : undefined}
        >
          <span aria-hidden="true">{severity === 'warning' ? '⚠' : 'ⓘ'}</span>
          <span>{message}</span>
          {axis && suggestion !== null && (
            <button type="button" onClick={() => onFix(axis, suggestion)}>
              Set {axis.toUpperCase()} to {suggestion}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}