import { describe, it, expect } from 'vitest';
import { labeled1D } from '../../src/ml/datasets';
import { fitThreshold, accuracy1D } from '../../src/ml/threshold';

describe('threshold', () => {
  it('labeled1D es determinista', () => {
    expect(labeled1D(5, 40, 0.55, 0)).toEqual(labeled1D(5, 40, 0.55, 0));
  });
  it('sin ruido el umbral aprendido separa todo', () => {
    const pts = labeled1D(5, 40, 0.55, 0);
    expect(accuracy1D(pts, fitThreshold(pts))).toBe(1);
  });
  it('una sola clase vista', () => {
    const a = [{ x: 0.3, label: 0 as const }];
    expect(Number.isFinite(fitThreshold(a))).toBe(true);
    expect(accuracy1D(a, fitThreshold(a))).toBe(1);
    const b = [{ x: 0.3, label: 1 as const }];
    expect(Number.isFinite(fitThreshold(b))).toBe(true);
    expect(accuracy1D(b, fitThreshold(b))).toBe(1);
    expect(fitThreshold([])).toBe(0.5);
  });
  it('con ruido supera al umbral fijo 0.4', () => {
    const train = labeled1D(5, 40, 0.55, 0.1);
    const test = labeled1D(99, 200, 0.55, 0.1);
    expect(accuracy1D(test, fitThreshold(train))).toBeGreaterThan(accuracy1D(test, 0.4));
  });
});
