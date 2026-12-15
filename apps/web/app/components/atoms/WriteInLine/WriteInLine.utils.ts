import { inkLine } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';
import type { WriteInSizeVariant } from './WriteInLine.models';

/** Build the Rough.js underline for WriteInLine in a 280×8 stretched viewBox. */
export function buildWriteInRule(seed: number, sizeVariant: WriteInSizeVariant): InkPath[] {
  return inkLine(1, 4, 279, 4, {
    seed,
    stroke: 'ink',
    strokeWidth: sizeVariant === 'body' ? 1.6 : 2.2,
  });
}
