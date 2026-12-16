import { inkLine } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

/** Build the hand-drawn horizontal rule above a quoted rule passage. */
export function buildRuleQuoteDivider(seed: number): InkPath[] {
  return inkLine(2, 4, 358, 4, {
    seed,
    stroke: 'ink',
    strokeWidth: 1.5,
  });
}
