import { describe, it, expect } from 'vitest';
import { twoBlobs } from '../../src/ml/datasets';
import { logLoss, logregStep, confusion, type LogReg } from '../../src/ml/logreg';

describe('logreg', () => {
  const pts = twoBlobs(11, 30, 0.4, 0.25);
  it('200 pasos con lr = 1 dan exactitud >= 0.9 y la pérdida no sube', () => {
    let m: LogReg = { w1: 0, w2: 0, b: 0 };
    let prev = logLoss(pts, m);
    for (let i = 0; i < 200; i++) {
      m = logregStep(pts, m, 1.0);
      const l = logLoss(pts, m);
      expect(l).toBeLessThanOrEqual(prev + 1e-12);
      prev = l;
    }
    const c = confusion(pts, m, 0.5);
    expect((c.tp + c.tn) / pts.length).toBeGreaterThanOrEqual(0.9);
  });
  it('confusión suma n en umbrales extremos', () => {
    let m: LogReg = { w1: 0, w2: 0, b: 0 };
    for (let i = 0; i < 200; i++) m = logregStep(pts, m, 1.0);
    let prevFp = Infinity;
    for (const t of [0.1, 0.5, 0.9]) {
      const c = confusion(pts, m, t);
      expect(c.tp + c.tn + c.fp + c.fn).toBe(30);
      expect(c.fp).toBeLessThanOrEqual(prevFp);
      prevFp = c.fp;
    }
  });
});
