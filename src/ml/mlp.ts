import { rng } from './rng';
import { sigmoid } from './logreg';
import type { Pt2 } from './datasets';

/** Red 2-3-1: tanh en la oculta, sigmoide en la salida. */
export interface Mlp { W1: Float64Array; b1: Float64Array; W2: Float64Array; b2: number }
export interface Forward { z1: Float64Array; a1: Float64Array; z2: number; out: number }

export const MLP_HIDDEN = 3;
const EPS = 1e-7;

/** Pesos ~ U(-scale, scale). */
export function mlpInit(seed: number, scale = 1): Mlp {
  const r = rng(seed);
  const u = () => (r() * 2 - 1) * scale;
  const W1 = new Float64Array(MLP_HIDDEN * 2);
  const b1 = new Float64Array(MLP_HIDDEN);
  const W2 = new Float64Array(MLP_HIDDEN);
  for (let i = 0; i < W1.length; i++) W1[i] = u();
  for (let i = 0; i < MLP_HIDDEN; i++) b1[i] = u();
  for (let i = 0; i < MLP_HIDDEN; i++) W2[i] = u();
  return { W1, b1, W2, b2: u() };
}

/** Propagación hacia adelante. Si se pasa `out`, se reutiliza (sin asignar memoria). */
export function mlpForward(m: Mlp, x1: number, x2: number, out?: Forward): Forward {
  const f = out ?? {
    z1: new Float64Array(MLP_HIDDEN), a1: new Float64Array(MLP_HIDDEN), z2: 0, out: 0,
  };
  let z2 = m.b2;
  for (let j = 0; j < MLP_HIDDEN; j++) {
    const z = m.W1[2 * j] * x1 + m.W1[2 * j + 1] * x2 + m.b1[j];
    const a = Math.tanh(z);
    f.z1[j] = z;
    f.a1[j] = a;
    z2 += m.W2[j] * a;
  }
  f.z2 = z2;
  f.out = sigmoid(z2);
  return f;
}

/** Entropía cruzada media, recortada como logLoss. */
export function mlpLoss(m: Mlp, pts: Pt2[]): number {
  if (pts.length === 0) return 0;
  const f = mlpForward(m, 0, 0);
  let s = 0;
  for (const p of pts) {
    mlpForward(m, p.x1, p.x2, f);
    const q = Math.min(1 - EPS, Math.max(EPS, f.out));
    s -= p.label === 1 ? Math.log(q) : Math.log(1 - q);
  }
  return s / pts.length;
}

/** Gradiente medio con la misma forma que Mlp (regla de la cadena explícita). */
export function mlpGrad(m: Mlp, pts: Pt2[]): Mlp {
  const g: Mlp = {
    W1: new Float64Array(MLP_HIDDEN * 2),
    b1: new Float64Array(MLP_HIDDEN),
    W2: new Float64Array(MLP_HIDDEN),
    b2: 0,
  };
  const f = mlpForward(m, 0, 0);
  for (const p of pts) {
    mlpForward(m, p.x1, p.x2, f);
    const d2 = f.out - p.label;
    g.b2 += d2;
    for (let j = 0; j < MLP_HIDDEN; j++) {
      g.W2[j] += d2 * f.a1[j];
      const d1 = d2 * m.W2[j] * (1 - f.a1[j] * f.a1[j]);
      g.b1[j] += d1;
      g.W1[2 * j] += d1 * p.x1;
      g.W1[2 * j + 1] += d1 * p.x2;
    }
  }
  const n = Math.max(1, pts.length);
  for (let i = 0; i < g.W1.length; i++) g.W1[i] /= n;
  for (let j = 0; j < MLP_HIDDEN; j++) { g.b1[j] /= n; g.W2[j] /= n; }
  g.b2 /= n;
  return g;
}

/** m − lr·grad, como objeto nuevo. */
export function mlpStep(m: Mlp, pts: Pt2[], lr: number): Mlp {
  const g = mlpGrad(m, pts);
  const W1 = new Float64Array(m.W1.length);
  const b1 = new Float64Array(MLP_HIDDEN);
  const W2 = new Float64Array(MLP_HIDDEN);
  for (let i = 0; i < W1.length; i++) W1[i] = m.W1[i] - lr * g.W1[i];
  for (let j = 0; j < MLP_HIDDEN; j++) {
    b1[j] = m.b1[j] - lr * g.b1[j];
    W2[j] = m.W2[j] - lr * g.W2[j];
  }
  return { W1, b1, W2, b2: m.b2 - lr * g.b2 };
}

/** Pesos fijos legibles para A-09: magnitudes entre 0.3 y 2.0, con negativos y uno grande. */
export const A09_NET: Mlp = {
  W1: new Float64Array([1.6, -0.8, -0.5, 1.2, 0.9, 0.4]),
  b1: new Float64Array([0.3, -0.4, 0.5]),
  W2: new Float64Array([2.0, -1.2, 0.7]),
  b2: -0.3,
};

/** Semilla de mlpInit con la que la prueba de convergencia pasa. */
export const A10_INIT_SEED = 3;
