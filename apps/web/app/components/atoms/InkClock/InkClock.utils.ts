import { inkCircle, inkLine, inkPath } from '../../../lib/ink/ink';
import type { InkPath } from '../../../lib/ink/ink.models';

const CLOCK_CENTER = 64;
const CLOCK_RADIUS = 56;
const CLOCK_DIAMETER = CLOCK_RADIUS * 2;
const SPOKE_SEED_OFFSET = 20;
const RIM_SEED_OFFSET = 40;

/** Build Rough.js clock paths (wedges, spokes, rim) in a fixed 128×128 viewBox. */
export function buildInkClock(size: number, filled: number, seed: number): InkPath[] {
  const safeSize = Math.max(2, Math.min(12, Math.floor(size)));
  const step = (Math.PI * 2) / safeSize;
  const wedges: InkPath[] = [];
  const spokes: InkPath[] = [];

  for (let i = 0; i < safeSize; i += 1) {
    const a0 = -Math.PI / 2 + i * step;
    const a1 = a0 + step;
    const x0 = Number((CLOCK_CENTER + CLOCK_RADIUS * Math.cos(a0)).toFixed(2));
    const y0 = Number((CLOCK_CENTER + CLOCK_RADIUS * Math.sin(a0)).toFixed(2));
    const x1 = Number((CLOCK_CENTER + CLOCK_RADIUS * Math.cos(a1)).toFixed(2));
    const y1 = Number((CLOCK_CENTER + CLOCK_RADIUS * Math.sin(a1)).toFixed(2));
    const largeArc = step > Math.PI ? 1 : 0;
    const wedgeD = `M${CLOCK_CENTER} ${CLOCK_CENTER} L${x0} ${y0} A${CLOCK_RADIUS} ${CLOCK_RADIUS} 0 ${largeArc} 1 ${x1} ${y1} Z`;

    wedges.push(
      ...inkPath(wedgeD, {
        seed: seed + i,
        stroke: 'none',
        fill: i < filled ? 'blood' : 'paper',
        roughnessScale: 0.6,
      })
    );
    spokes.push(
      ...inkLine(CLOCK_CENTER, CLOCK_CENTER, x0, y0, {
        seed: seed + SPOKE_SEED_OFFSET + i,
        stroke: 'ink',
        strokeWidth: 3.2,
      })
    );
  }

  const rim = inkCircle(CLOCK_CENTER, CLOCK_CENTER, CLOCK_DIAMETER, {
    seed: seed + RIM_SEED_OFFSET,
    stroke: 'ink',
    strokeWidth: 5,
  });

  return [...wedges, ...spokes, ...rim];
}
