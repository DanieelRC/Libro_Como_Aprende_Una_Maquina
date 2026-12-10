import type { Pt1 } from './datasets';

/** Fracción de puntos con (x > t) === label. */
export function accuracy1D(pts: Pt1[], t: number): number {
  if (pts.length === 0) return 1;
  let ok = 0;
  for (const p of pts) if ((p.x > t ? 1 : 0) === p.label) ok++;
  return ok / pts.length;
}

/**
 * Umbral que minimiza los errores de entrenamiento (barrido de puntos medios).
 * Una sola clase → 1 si todo es 0, 0 si todo es 1. Vacío → 0.5.
 */
export function fitThreshold(pts: Pt1[]): number {
  if (pts.length === 0) return 0.5;
  let ones = 0;
  for (const p of pts) ones += p.label;
  if (ones === 0) return 1;
  if (ones === pts.length) return 0;
  const xs = pts.slice().sort((a, b) => a.x - b.x);
  // Errores con t por debajo de todos: todos se predicen 1, fallan los de clase 0.
  let errors = pts.length - ones;
  let best = errors;
  let bestT = xs[0].x - 0.01;
  for (let i = 0; i < xs.length; i++) {
    // Mover t por encima de xs[i]: ese punto pasa a predecirse 0.
    errors += xs[i].label === 1 ? 1 : -1;
    const next = i + 1 < xs.length ? xs[i + 1].x : xs[i].x + 0.02;
    if (i + 1 < xs.length && next === xs[i].x) continue;
    if (errors < best) {
      best = errors;
      bestT = (xs[i].x + next) / 2;
    }
  }
  return bestT;
}
