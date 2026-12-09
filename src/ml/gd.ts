/** Superficie E(w1,w2) = a(w1−c1)² + b(w2−c2)². */
export interface Bowl { a: number; b: number; c1: number; c2: number }

export const BOWL_A03: Bowl = { a: 0.5, b: 1.2, c1: 0.6, c2: -0.4 };

/** Pérdida a partir de la cual se considera que el punto se salió. */
export const DIVERGE_LIMIT = 50;

export function bowlLoss(s: Bowl, w1: number, w2: number): number {
  const d1 = w1 - s.c1;
  const d2 = w2 - s.c2;
  return s.a * d1 * d1 + s.b * d2 * d2;
}

/**
 * Un paso de descenso del gradiente. Si la pérdida nueva supera DIVERGE_LIMIT,
 * recorta el punto al segmento previo→nuevo donde la pérdida vale exactamente
 * DIVERGE_LIMIT y marca diverged. Nunca devuelve NaN ni Infinity.
 */
export function bowlStep(
  s: Bowl, w1: number, w2: number, lr: number,
): { w1: number; w2: number; loss: number; diverged: boolean } {
  const loss0 = bowlLoss(s, w1, w2);
  const n1 = w1 - lr * 2 * s.a * (w1 - s.c1);
  const n2 = w2 - lr * 2 * s.b * (w2 - s.c2);
  const loss1 = bowlLoss(s, n1, n2);

  if (Number.isFinite(loss1) && loss1 <= DIVERGE_LIMIT) {
    return { w1: n1, w2: n2, loss: loss1, diverged: false };
  }
  if (!Number.isFinite(loss0) || loss0 >= DIVERGE_LIMIT) {
    return { w1, w2, loss: DIVERGE_LIMIT, diverged: true };
  }
  // Punto previo dentro del límite, nuevo fuera: resolver A t² + B t + C = 0, t en (0,1].
  const u1 = w1 - s.c1;
  const u2 = w2 - s.c2;
  const d1 = n1 - w1;
  const d2 = n2 - w2;
  const A = s.a * d1 * d1 + s.b * d2 * d2;
  const B = 2 * (s.a * u1 * d1 + s.b * u2 * d2);
  const C = loss0 - DIVERGE_LIMIT; // < 0
  let t = (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A);
  if (!Number.isFinite(t)) t = 0; // desbordamiento por lr absurdo: quedarse en el punto previo
  t = Math.min(1, Math.max(0, t));
  const c1 = w1 + t * d1;
  const c2 = w2 + t * d2;
  if (!Number.isFinite(c1) || !Number.isFinite(c2)) {
    return { w1, w2, loss: DIVERGE_LIMIT, diverged: true };
  }
  return { w1: c1, w2: c2, loss: DIVERGE_LIMIT, diverged: true };
}
