import { inkCircle } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

/** Build the 26px hand-drawn blood ring for a Grimoire info mark. */
export function buildInfoMarkRing(seed: number): InkPath[] {
  return inkCircle(13, 13, 21, {
    seed,
    stroke: 'blood',
    fill: 'none',
    strokeWidth: 1.5,
  });
}
