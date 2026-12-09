import { describe, it, expect } from 'vitest';
import { BOWL_A03, DIVERGE_LIMIT, bowlLoss, bowlStep } from '../../src/ml/gd';

describe('gd', () => {
  it('con lr = 0.3 converge en menos de 80 pasos', () => {
    let w1 = -0.8, w2 = 0.9, loss = bowlLoss(BOWL_A03, w1, w2), n = 0;
    while (loss >= 1e-3 && n < 80) {
      ({ w1, w2, loss } = bowlStep(BOWL_A03, w1, w2, 0.3));
      n++;
    }
    expect(n).toBeLessThan(80);
    expect(loss).toBeLessThan(1e-3);
  });
  it('detiene la divergencia sin NaN', () => {
    let w1 = -0.8, w2 = 0.9, seen = false;
    for (let i = 0; i < 100; i++) {
      const r = bowlStep(BOWL_A03, w1, w2, 0.95);
      for (const v of [r.w1, r.w2, r.loss]) {
        expect(Number.isFinite(v)).toBe(true);
      }
      if (r.diverged) {
        expect(r.loss).toBeGreaterThanOrEqual(DIVERGE_LIMIT);
        seen = true;
        break;
      }
      w1 = r.w1; w2 = r.w2;
    }
    expect(seen).toBe(true);
  });
  it('un lr enorme tampoco produce NaN ni Infinity', () => {
    const r = bowlStep(BOWL_A03, -0.8, 0.9, 1e200);
    expect(Number.isFinite(r.w1) && Number.isFinite(r.w2) && Number.isFinite(r.loss)).toBe(true);
    expect(r.diverged).toBe(true);
  });
  it('con lr = 0.02 es lento: pérdida > 0.01 tras 80 pasos', () => {
    let w1 = -0.8, w2 = 0.9, loss = 0;
    for (let i = 0; i < 80; i++) ({ w1, w2, loss } = bowlStep(BOWL_A03, w1, w2, 0.02));
    expect(loss).toBeGreaterThan(0.01);
  });
});
