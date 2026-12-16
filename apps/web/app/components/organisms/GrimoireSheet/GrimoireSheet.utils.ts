import { inkLine } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

/** Build the hand-drawn horizontal ink edge across the top of the phone Grimoire bottom sheet. */
export function buildGrimoireSheetEdge(seed: number, width: number): InkPath[] {
  return inkLine(2, 3, Math.max(20, width - 2), 3, {
    seed,
    stroke: 'ink',
    strokeWidth: 2,
  });
}
