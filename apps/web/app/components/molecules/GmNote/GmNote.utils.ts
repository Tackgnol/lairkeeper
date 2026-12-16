import { inkRect } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

/** Build the dashed hand-drawn blood frame around a GM-only rulebook note. */
export function buildGmNoteFrame(seed: number, width: number, height: number): InkPath[] {
  const pad = 2;
  return inkRect(pad, pad, Math.max(8, width - pad * 2), Math.max(8, height - pad * 2), {
    seed,
    stroke: 'blood',
    fill: 'none',
    strokeWidth: 1.5,
    strokeLineDash: [7, 5],
  });
}
