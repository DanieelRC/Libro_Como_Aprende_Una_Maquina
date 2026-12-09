import { describe, it, expect } from 'vitest';
import { noisyLine } from '../../src/ml/datasets';
import { mse, linregStep, type Line } from '../../src/ml/linreg';

describe('linreg', () => {
  it('noisyLine es idéntico con la misma semilla', () => {
    expect(noisyLine(7, 24, 0.6, 0.2, 0.1)).toEqual(noisyLine(7, 24, 0.6, 0.2, 0.1));
  });
  it('x queda en [0,1]', () => {
    for (const p of noisyLine(3, 50, 1, 0, 0.1)) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(1);
    }
  });
  it('converge a la recta verdadera sin ruido y el ECM nunca sube', () => {
    const pts = noisyLine(7, 24, 0.6, 0.2, 0);
    let l: Line = { w: 0, b: 0 };
    let prev = mse(pts, l);
    for (let i = 0; i < 300; i++) {
      l = linregStep(pts, l, 0.5);
      const m = mse(pts, l);
      expect(m).toBeLessThanOrEqual(prev + 1e-12);
      prev = m;
    }
    expect(Math.abs(l.w - 0.6)).toBeLessThan(0.01);
    expect(Math.abs(l.b - 0.2)).toBeLessThan(0.01);
  });
});
