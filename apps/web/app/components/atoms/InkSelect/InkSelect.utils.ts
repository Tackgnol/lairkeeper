import { inkLine } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

/** Build the Rough.js bottom underline for InkSelect in a 280×8 stretched viewBox. */
export function buildSelectRule(seed: number): InkPath[] {
  return inkLine(1, 4, 279, 4, {
    seed,
    stroke: 'ink',
    strokeWidth: 2.2,
  });
}
