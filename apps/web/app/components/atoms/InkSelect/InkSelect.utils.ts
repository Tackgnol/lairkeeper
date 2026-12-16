import { inkLine, inkRect } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

const POPOVER_INSET = 2;

/** Build the Rough.js bottom underline for InkSelect in a 280×8 stretched viewBox. */
export function buildSelectRule(seed: number): InkPath[] {
  return inkLine(1, 4, 279, 4, {
    seed,
    stroke: 'ink',
    strokeWidth: 2.2,
  });
}

/** Build the Rough.js hand-drawn frame around an open InkSelect popover at its measured size. */
export function buildSelectPopoverFrame(seed: number, width: number, height: number): InkPath[] {
  const innerW = Math.max(1, width - POPOVER_INSET * 2);
  const innerH = Math.max(1, height - POPOVER_INSET * 2);
  return inkRect(POPOVER_INSET, POPOVER_INSET, innerW, innerH, {
    seed,
    stroke: 'ink',
    fill: 'none',
    strokeWidth: 2,
  });
}
