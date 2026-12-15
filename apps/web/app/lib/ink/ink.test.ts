// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { inkCircle, inkLine, inkLinearPath, inkPath, inkRect, seedFrom } from './ink';
import type { InkRole } from './ink.models';

describe('lib/ink helper (Step 3)', () => {
  it('seedFrom never returns 0 and is deterministic for the same key', () => {
    const keys = ['', '0', 'clock:War Room:8', 'button:primary', 'room:guard_post', 'a', 'b'];
    for (const key of keys) {
      const seed = seedFrom(key);
      expect(seed).toBeGreaterThan(0);
      expect(seed).toBeLessThanOrEqual(2147483647);
      expect(seedFrom(key)).toBe(seed);
    }
    expect(seedFrom('clock:A:4')).not.toBe(seedFrom('clock:B:4'));
  });

  it('returns only the requested ink roles across all shape helpers', () => {
    const allowedRoles = new Set<InkRole>(['blood', 'paper', 'none']);
    const seed = seedFrom('roles-check');
    const shapes = [
      inkLine(0, 0, 50, 0, { seed, stroke: 'blood' }),
      inkRect(2, 2, 40, 20, { seed, stroke: 'blood', fill: 'paper' }),
      inkCircle(32, 32, 48, { seed, stroke: 'blood', fill: 'paper' }),
      inkLinearPath(
        [
          [0, 0],
          [20, 10],
          [40, 0],
        ],
        { seed, stroke: 'blood' }
      ),
      inkPath('M 0 0 L 20 0 L 10 20 Z', { seed, stroke: 'none', fill: 'paper' }),
    ];

    for (const paths of shapes) {
      expect(paths.length).toBeGreaterThan(0);
      for (const path of paths) {
        expect(path.d.length).toBeGreaterThan(0);
        expect(allowedRoles.has(path.stroke)).toBe(true);
        expect(allowedRoles.has(path.fill)).toBe(true);
      }
    }
  });

  it('is deterministic for every shape helper given the same seed', () => {
    const seed = seedFrom('determinism-check');
    expect(inkLine(1, 4, 279, 4, { seed })).toEqual(inkLine(1, 4, 279, 4, { seed }));
    expect(inkRect(2, 2, 156, 42, { seed, strokeLineDash: [6, 4] })).toEqual(
      inkRect(2, 2, 156, 42, { seed, strokeLineDash: [6, 4] })
    );
    expect(inkCircle(64, 64, 112, { seed, strokeWidth: 5 })).toEqual(
      inkCircle(64, 64, 112, { seed, strokeWidth: 5 })
    );
    expect(
      inkLinearPath(
        [
          [0, 0],
          [10, 15],
          [30, 5],
        ],
        { seed }
      )
    ).toEqual(
      inkLinearPath(
        [
          [0, 0],
          [10, 15],
          [30, 5],
        ],
        { seed }
      )
    );
    expect(inkPath('M 0 0 L 30 0 L 15 25 Z', { seed, fill: 'blood', stroke: 'none' })).toEqual(
      inkPath('M 0 0 L 30 0 L 15 25 Z', { seed, fill: 'blood', stroke: 'none' })
    );
  });

  it('attaches strokeDasharray only on stroked paths when strokeLineDash is given', () => {
    const paths = inkRect(2, 2, 100, 40, {
      seed: 17,
      stroke: 'ink',
      fill: 'paper',
      strokeLineDash: [6, 4],
    });
    const fillPaths = paths.filter((p) => p.stroke === 'none');
    const strokePaths = paths.filter((p) => p.stroke !== 'none');
    expect(fillPaths.length).toBeGreaterThan(0);
    expect(strokePaths.length).toBeGreaterThan(0);
    for (const p of fillPaths) {
      expect(p.strokeDasharray).toBeUndefined();
    }
    for (const p of strokePaths) {
      expect(p.strokeDasharray).toBe('6 4');
    }
  });
});
