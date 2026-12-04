// returns calculation written as found in worked problems
import { Fragment } from 'react';
import { formatNumber } from '../core/math/format';
import { EPSILON } from '../core/math/matrix';
import type { Working } from '../core/math/working';

export function Terms({ working }: { working: Working }) {
  return (
    <>
      {working.terms.map((term, k) => (
        <Fragment key={k}>
          {k > 0 && ' + '}
          <span className={Math.abs(term.left * term.right) < EPSILON ? 'term term-zero' : 'term'}>
            ({formatNumber(term.left)})({formatNumber(term.right)})
          </span>
        </Fragment>
      ))}
      {' = '}
      <strong>{formatNumber(working.value)}</strong>
    </>
  );
}