/** Semantic size scales for visual primitives so components never scatter raw pixel literals. */

export const ICON_SIZE = {
  sm: 16,
  md: 18,
  lg: 20,
} as const;
export type IconSize = keyof typeof ICON_SIZE;

export const TOKEN_SIZE = {
  xs: 16,
  sm: 24,
  md: 32,
  lg: 40,
  xl: 52,
  '2xl': 64,
} as const;
export type TokenSize = keyof typeof TOKEN_SIZE;

export const PORTRAIT_SIZE = {
  '2xs': { width: 22, height: 26 },
  xs: { width: 32, height: 32 },
  sm: { width: 56, height: 64 },
  md: { width: 72, height: 80 },
  lg: { width: 124, height: 124 },
  xl: { width: 176, height: 176 },
} as const;
export type PortraitSize = keyof typeof PORTRAIT_SIZE;

export const CLOCK_SIZE = {
  sm: 44,
  md: 54,
  lg: 60,
  xl: 104,
  '2xl': 112,
} as const;
export type ClockSize = keyof typeof CLOCK_SIZE;

export const HEART_SIZE = {
  xs: 26,
  sm: 32,
  md: 36,
  lg: 46,
} as const;
export type HeartSize = keyof typeof HEART_SIZE;

export const PIP_SIZE = {
  sm: 16,
  md: 18,
  lg: 24,
} as const;
export type PipSize = keyof typeof PIP_SIZE;

export const DIE_SIZE = {
  sm: 24,
  md: 54,
} as const;
export type DieSize = keyof typeof DIE_SIZE;

export const KEPT_DIE_SCALE = 1.42;

export const QR_CODE_SIZE = 96;
