import { inkRect } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';
import type { PipAccent } from './InkPip.models';

/** Build Rough.js fill and outline as separate shapes so toggling filled never shifts the outline. */
export function buildInkPip(seed: number, filled: boolean, accent: PipAccent): InkPath[] {
  const fillPaths = filled
    ? inkRect(3, 3, 12, 12, {
        seed: seed + 1,
        stroke: 'none',
        fill: accent,
        roughnessScale: 0.8,
      })
    : [];

  const outlinePaths = inkRect(2, 2, 14, 14, {
    seed,
    stroke: filled ? accent : 'ink',
    fill: 'none',
    strokeWidth: 1.6,
    roughnessScale: 0.8,
  });

  return [...fillPaths, ...outlinePaths];
}
