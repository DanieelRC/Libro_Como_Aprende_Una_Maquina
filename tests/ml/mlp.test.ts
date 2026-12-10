import { describe, it, expect } from 'vitest';
import { xorBlobs } from '../../src/ml/datasets';
import { mlpInit, mlpForward, mlpLoss, mlpGrad, mlpStep, A10_INIT_SEED, type Mlp } from '../../src/ml/mlp';

const pts = xorBlobs(7, 24, 0.12);
const acc = (m: Mlp) =>
  pts.filter((p) => (mlpForward(m, p.x1, p.x2).out > 0.5 ? 1 : 0) === p.label).length / pts.length;

describe('mlp', () => {
  it('gradiente analítico = numérico', () => {
    const m = mlpInit(3);
    const g = mlpGrad(m, pts);
    const h = 1e-5;
    const rel = (num: number, ana: number) =>
      Math.abs(num - ana) / Math.max(1e-8, Math.abs(num) + Math.abs(ana));
    const check = (arr: Float64Array, ga: Float64Array) => {
      for (let i = 0; i < arr.length; i++) {
        const o = arr[i];
        arr[i] = o + h; const lp = mlpLoss(m, pts);
        arr[i] = o - h; const lm = mlpLoss(m, pts);
        arr[i] = o;
        expect(rel((lp - lm) / (2 * h), ga[i])).toBeLessThan(1e-4);
      }
    };
    check(m.W1, g.W1); check(m.b1, g.b1); check(m.W2, g.W2);
    const o = m.b2;
    m.b2 = o + h; const lp = mlpLoss(m, pts);
    m.b2 = o - h; const lm = mlpLoss(m, pts);
    m.b2 = o;
    expect(rel((lp - lm) / (2 * h), g.b2)).toBeLessThan(1e-4);
  });
  it('lr 0.5 y <= 400 pasos alcanza exactitud >= 0.9', () => {
    let m = mlpInit(A10_INIT_SEED);
    for (let i = 0; i < 400; i++) m = mlpStep(m, pts, 0.5);
    expect(acc(m)).toBeGreaterThanOrEqual(0.9);
  });
  it('lr 2.0 nunca produce NaN', () => {
    let m = mlpInit(A10_INIT_SEED);
    for (let i = 0; i < 400; i++) {
      m = mlpStep(m, pts, 2.0);
      expect(Number.isFinite(mlpLoss(m, pts))).toBe(true);
    }
    for (const a of [m.W1, m.b1, m.W2]) for (const v of a) expect(Number.isFinite(v)).toBe(true);
    expect(Number.isFinite(m.b2)).toBe(true);
  });
  it('mlpForward reutiliza out', () => {
    const m = mlpInit(3);
    const out = mlpForward(m, 0.1, 0.2);
    expect(mlpForward(m, 0.3, -0.4, out)).toBe(out);
  });
});
