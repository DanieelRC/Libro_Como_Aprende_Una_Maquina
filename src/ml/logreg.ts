import type { Pt2 } from './datasets';

export interface LogReg { w1: number; w2: number; b: number }

export const sigmoid = (z: number): number => 1 / (1 + Math.exp(-z));

export function predictProb(m: LogReg, x1: number, x2: number): number {
  return sigmoid(m.w1 * x1 + m.w2 * x2 + m.b);
}

const EPS = 1e-7;

/** Entropía cruzada media; p recortada a [1e-7, 1-1e-7]. */
export function logLoss(pts: Pt2[], m: LogReg): number {
  if (pts.length === 0) return 0;
  let s = 0;
  for (const p of pts) {
    const q = Math.min(1 - EPS, Math.max(EPS, predictProb(m, p.x1, p.x2)));
    s -= p.label === 1 ? Math.log(q) : Math.log(1 - q);
  }
  return s / pts.length;
}

/** Un paso con el gradiente medio de logLoss. */
export function logregStep(pts: Pt2[], m: LogReg, lr: number): LogReg {
  let g1 = 0, g2 = 0, gb = 0;
  for (const p of pts) {
    const e = predictProb(m, p.x1, p.x2) - p.label;
    g1 += e * p.x1;
    g2 += e * p.x2;
    gb += e;
  }
  const n = Math.max(1, pts.length);
  return { w1: m.w1 - (lr * g1) / n, w2: m.w2 - (lr * g2) / n, b: m.b - (lr * gb) / n };
}

export function confusion(
  pts: Pt2[], m: LogReg, threshold: number,
): { tp: number; tn: number; fp: number; fn: number } {
  let tp = 0, tn = 0, fp = 0, fn = 0;
  for (const p of pts) {
    const pred = predictProb(m, p.x1, p.x2) >= threshold ? 1 : 0;
    if (pred === 1) { if (p.label === 1) tp++; else fp++; }
    else if (p.label === 1) fn++; else tn++;
  }
  return { tp, tn, fp, fn };
}
