import { inkLine } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

/** Build the hand-drawn vertical ink edge along the left side of the desktop Grimoire panel. */
export function buildGrimoirePanelEdge(seed: number, height: number): InkPath[] {
  return inkLine(2, 2, 2, Math.max(20, height - 2), {
    seed,
    stroke: 'ink',
    strokeWidth: 2,
  });
}
