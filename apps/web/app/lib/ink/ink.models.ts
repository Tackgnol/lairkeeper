export type InkRole = 'ink' | 'blood' | 'paper' | 'none';

export interface InkPath {
  d: string;
  stroke: InkRole;
  fill: InkRole;
  strokeWidth: number;
  strokeDasharray?: string;
}

export interface InkOptions {
  seed: number;
  stroke?: InkRole;
  fill?: InkRole;
  strokeWidth?: number;
  roughnessScale?: number;
  strokeLineDash?: number[];
}
