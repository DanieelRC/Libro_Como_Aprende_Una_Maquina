import type { Pt } from './datasets';

export interface Line { w: number; b: number }

/** Error cuadrático medio de la recta sobre los puntos. */
export function mse(pts: Pt[], l: Line): number {
  const n = pts.length;
  if (n === 0) return 0;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const e = l.w * pts[i].x + l.b - pts[i].y;
    s += e * e;
  }
  return s / n;
}

/** Un paso de descenso del gradiente sobre el ECM (gradiente con factor 2/n). */
export function linregStep(pts: Pt[], l: Line, lr: number): Line {
  const n = pts.length;
  if (n === 0) return { w: l.w, b: l.b };
  let gw = 0;
  let gb = 0;
  for (let i = 0; i < n; i++) {
    const e = l.w * pts[i].x + l.b - pts[i].y;
    gw += e * pts[i].x;
    gb += e;
  }
  const k = 2 / n;
  return { w: l.w - lr * k * gw, b: l.b - lr * k * gb };
}
