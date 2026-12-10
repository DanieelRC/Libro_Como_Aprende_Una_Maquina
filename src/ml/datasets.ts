import { rng, gauss } from './rng';

export interface Pt { x: number; y: number }

/** n puntos y = slope·x + intercept + ruido gaussiano, con x en [0,1]. Determinista por semilla. */
export function noisyLine(seed: number, n: number, slope: number, intercept: number, noise: number): Pt[] {
  const r = rng(seed);
  const pts: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const x = r();
    pts.push({ x, y: slope * x + intercept + noise * gauss(r) });
  }
  return pts;
}
