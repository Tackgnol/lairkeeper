// @vitest-environment node
import rough from 'roughjs';
import { describe, expect, it } from 'vitest';

describe('Rough.js Node SSR server check (Step 2)', () => {
  it('generates deterministic path data without a DOM and emits no pattern for solid fill', () => {
    expect(typeof document).toBe('undefined');
    expect(typeof window).toBe('undefined');

    const generator = rough.generator();
    const first = generator.rectangle(2, 2, 100, 40, {
      seed: 42,
      roughness: 0.6,
      bowing: 1,
      stroke: 'ink',
      fill: 'paper',
      fillStyle: 'solid',
    });
    const firstPaths = generator.toPaths(first);

    expect(firstPaths.length).toBeGreaterThan(0);
    for (const path of firstPaths) {
      expect(path.d.length).toBeGreaterThan(0);
      expect('pattern' in path).toBe(false);
    }

    const second = generator.rectangle(2, 2, 100, 40, {
      seed: 42,
      roughness: 0.6,
      bowing: 1,
      stroke: 'ink',
      fill: 'paper',
      fillStyle: 'solid',
    });
    const secondPaths = generator.toPaths(second);
    expect(secondPaths.map((p) => p.d)).toEqual(firstPaths.map((p) => p.d));

    const different = generator.rectangle(2, 2, 100, 40, {
      seed: 43,
      roughness: 0.6,
      bowing: 1,
      stroke: 'ink',
      fill: 'paper',
      fillStyle: 'solid',
    });
    const differentPaths = generator.toPaths(different);
    expect(differentPaths.map((p) => p.d)).not.toEqual(firstPaths.map((p) => p.d));
  });
});
