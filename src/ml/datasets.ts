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

export interface Pt1 { x: number; label: 0 | 1 }
export interface Pt2 { x1: number; x2: number; label: 0 | 1 }

/** x en [0,1]; label = x > boundary, con probabilidad `flip` de invertirse. */
export function labeled1D(seed: number, n: number, boundary: number, flip: number): Pt1[] {
  const r = rng(seed);
  const pts: Pt1[] = [];
  for (let i = 0; i < n; i++) {
    const x = r();
    let label: 0 | 1 = x > boundary ? 1 : 0;
    if (r() < flip) label = label === 1 ? 0 : 1;
    pts.push({ x, label });
  }
  return pts;
}

const clamp1 = (v: number): number => Math.max(-1, Math.min(1, v));

/** Dos nubes gaussianas en [-1,1]²: clase 0 en (-c, -c·0.75), clase 1 en (c, c·0.75); n/2 cada una. */
export function twoBlobs(seed: number, n: number, c: number, spread: number): Pt2[] {
  const r = rng(seed);
  const pts: Pt2[] = [];
  const half = Math.floor(n / 2);
  for (let i = 0; i < n; i++) {
    const label: 0 | 1 = i < half ? 0 : 1;
    const s = label === 1 ? 1 : -1;
    pts.push({
      x1: clamp1(s * c + spread * gauss(r)),
      x2: clamp1(s * c * 0.75 + spread * gauss(r)),
      label,
    });
  }
  return pts;
}

/** Cuatro nubes en las esquinas (±0.55, ±0.55); clase 1 si los signos difieren (XOR). n/4 por nube. */
export function xorBlobs(seed: number, n: number, spread: number): Pt2[] {
  const r = rng(seed);
  const pts: Pt2[] = [];
  const per = Math.floor(n / 4);
  const corners: [number, number][] = [[-1, -1], [1, 1], [-1, 1], [1, -1]];
  for (const [sx, sy] of corners) {
    const label: 0 | 1 = sx * sy < 0 ? 1 : 0;
    for (let i = 0; i < per; i++) {
      pts.push({
        x1: clamp1(sx * 0.55 + spread * gauss(r)),
        x2: clamp1(sy * 0.55 + spread * gauss(r)),
        label,
      });
    }
  }
  return pts;
}
