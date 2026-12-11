import { describe, it, expect } from 'vitest';
import { a01State } from '../src/scenes/builders/a01';

describe('A-01 a01State', () => {
  it('con 40 ejemplos el modelo aprendido acierta al menos tanto como la regla escrita', () => {
    const s = a01State(40);
    expect(s.accLearned).toBeGreaterThanOrEqual(s.accHand);
  });

  it('con un solo ejemplo da valores finitos', () => {
    const s = a01State(1);
    for (const v of [s.learned, s.hand, s.accLearned, s.accHand]) expect(Number.isFinite(v)).toBe(true);
  });

  it('es determinista', () => {
    for (const k of [1, 8, 23, 40]) expect(a01State(k)).toEqual(a01State(k));
  });
});
