import { describe, it, expect } from 'vitest';
import { rng, gauss } from '../../src/ml/rng';

describe('rng', () => {
  it('misma semilla, misma secuencia', () => {
    const a = rng(7);
    const b = rng(7);
    const sa = Array.from({ length: 5 }, () => a());
    const sb = Array.from({ length: 5 }, () => b());
    expect(sa).toEqual(sb);
    for (const v of sa) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThan(1);
    }
  });
  it('semillas distintas, secuencias distintas', () => {
    const a = rng(7);
    const b = rng(8);
    expect(Array.from({ length: 5 }, () => a())).not.toEqual(Array.from({ length: 5 }, () => b()));
  });
  it('la media de 10 000 gauss está en ±0.05', () => {
    const r = rng(7);
    let s = 0;
    for (let i = 0; i < 10000; i++) s += gauss(r);
    expect(Math.abs(s / 10000)).toBeLessThan(0.05);
  });
});
