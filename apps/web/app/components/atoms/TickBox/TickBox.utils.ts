import { inkRect } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

/** Build the Rough.js square frame for TickBox in a 22×22 viewBox. */
export function buildTickBoxFrame(seed: number, isSelected: boolean): InkPath[] {
  return inkRect(2, 2, 18, 18, {
    seed,
    stroke: isSelected ? 'blood' : 'ink',
    fill: 'none',
    strokeWidth: 1.8,
  });
}
