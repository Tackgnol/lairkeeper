import { useId } from 'react';
import rough from 'roughjs';
import type { Options as RoughOptions } from 'roughjs/bin/core';
import type { InkOptions, InkPath, InkRole } from './ink.models';

export const INK_ROUGHNESS = 0.6;
export const INK_BOWING = 1;

const DEFAULT_STROKE_WIDTH = 1.5;
const FNV_OFFSET_BASIS = 0x811c9dc5;
const FNV_PRIME = 0x01000193;
const MAX_ROUGH_SEED = 2147483646;

const generator = rough.generator();

/** Stable 31-bit seed from a string (FNV-1a); never 0, because Rough.js treats 0 as random. */
export function seedFrom(key: string): number {
  let hash = FNV_OFFSET_BASIS;
  for (let i = 0; i < key.length; i += 1) {
    hash ^= key.charCodeAt(i);
    hash = Math.imul(hash, FNV_PRIME) >>> 0;
  }
  return (hash % MAX_ROUGH_SEED) + 1;
}

/** Seed for one element: from seedKey when given, otherwise from React's SSR-stable useId(). */
export function useInkSeed(seedKey?: string): number {
  const id = useId();
  return seedFrom(seedKey ?? id);
}

function toInkRole(raw: string | undefined): InkRole {
  if (raw === 'ink' || raw === 'blood' || raw === 'paper') {
    return raw;
  }
  return 'none';
}

function buildRoughOptions(options: InkOptions): RoughOptions {
  const fill = options.fill && options.fill !== 'none' ? options.fill : undefined;
  return {
    seed: options.seed,
    roughness: INK_ROUGHNESS * (options.roughnessScale ?? 1),
    bowing: INK_BOWING,
    stroke: options.stroke ?? 'ink',
    fill,
    fillStyle: 'solid',
    strokeWidth: options.strokeWidth ?? DEFAULT_STROKE_WIDTH,
    strokeLineDash: options.strokeLineDash,
  };
}

function toInkPaths(
  drawable: ReturnType<typeof generator.line>,
  strokeLineDash?: number[]
): InkPath[] {
  const dasharray = strokeLineDash?.length ? strokeLineDash.join(' ') : undefined;
  return generator.toPaths(drawable).map((info) => {
    const stroke = toInkRole(info.stroke);
    const fill = toInkRole(info.fill);
    const path: InkPath = {
      d: info.d,
      stroke,
      fill,
      strokeWidth: info.strokeWidth,
    };
    if (dasharray && stroke !== 'none') {
      path.strokeDasharray = dasharray;
    }
    return path;
  });
}

/** Hand-drawn line segment in role colours. */
export function inkLine(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: InkOptions
): InkPath[] {
  return toInkPaths(
    generator.line(x1, y1, x2, y2, buildRoughOptions(options)),
    options.strokeLineDash
  );
}

/** Hand-drawn rectangle in role colours. */
export function inkRect(
  x: number,
  y: number,
  width: number,
  height: number,
  options: InkOptions
): InkPath[] {
  return toInkPaths(
    generator.rectangle(x, y, width, height, buildRoughOptions(options)),
    options.strokeLineDash
  );
}

/** Hand-drawn circle in role colours. */
export function inkCircle(
  cx: number,
  cy: number,
  diameter: number,
  options: InkOptions
): InkPath[] {
  return toInkPaths(
    generator.circle(cx, cy, diameter, buildRoughOptions(options)),
    options.strokeLineDash
  );
}

/** Hand-drawn open polyline through [x, y] points in role colours. */
export function inkLinearPath(
  points: [number, number][],
  options: InkOptions
): InkPath[] {
  return toInkPaths(
    generator.linearPath(points, buildRoughOptions(options)),
    options.strokeLineDash
  );
}

/** Hand-drawn SVG path string in role colours. */
export function inkPath(d: string, options: InkOptions): InkPath[] {
  return toInkPaths(generator.path(d, buildRoughOptions(options)), options.strokeLineDash);
}

/** Hand-drawn smooth curve through [x, y] points in role colours. */
export function inkCurve(points: [number, number][], options: InkOptions): InkPath[] {
  return toInkPaths(generator.curve(points, buildRoughOptions(options)), options.strokeLineDash);
}

/** Hand-drawn closed polygon through [x, y] vertices in role colours. */
export function inkPolygon(points: [number, number][], options: InkOptions): InkPath[] {
  return toInkPaths(generator.polygon(points, buildRoughOptions(options)), options.strokeLineDash);
}
