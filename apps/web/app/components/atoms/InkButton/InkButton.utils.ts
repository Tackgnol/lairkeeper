import { inkRect } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';
import type { ButtonFrameSize, InkButtonVariant } from './InkButton.models';

/** Return the SSR/default Rough.js frame dimensions for a button layout mode. */
export function defaultButtonFrameSize(fullWidth: boolean, square: boolean): ButtonFrameSize {
  if (square) {
    return { width: 36, height: 36 };
  }
  if (fullWidth) {
    return { width: 640, height: 46 };
  }
  return { width: 160, height: 46 };
}

/** Build the Rough.js button frame at the given dimensions for each InkButton variant. */
export function buildButtonFrame(
  seed: number,
  variant: InkButtonVariant,
  width = 160,
  height = 46
): InkPath[] {
  const innerW = Math.max(4, width - 4);
  const innerH = Math.max(4, height - 4);

  switch (variant) {
    case 'ghost':
    case 'link':
      return [];
    case 'primary':
      return inkRect(2, 2, innerW, innerH, {
        seed,
        stroke: 'blood',
        fill: 'blood',
        strokeWidth: 2,
      });
    case 'dashed':
      return inkRect(2, 2, innerW, innerH, {
        seed,
        stroke: 'ink',
        fill: 'none',
        strokeWidth: 1.8,
        strokeLineDash: [6, 4],
      });
    case 'done':
    case 'secondary':
      return inkRect(2, 2, innerW, innerH, {
        seed,
        stroke: 'ink',
        fill: 'none',
        strokeWidth: 1.8,
      });
  }
}
