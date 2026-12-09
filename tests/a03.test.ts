import { describe, it, expect } from 'vitest';
import { BowlTrainer, DIVERGED_MSG, rateEffect } from '../src/scenes/builders/a03';
import { DIVERGE_LIMIT } from '../src/ml/gd';
import { TrainingState, runToEnd } from '../src/scenes/training';

const finite = (xs: number[]) => xs.every((x) => Number.isFinite(x));

describe('A-03 BowlTrainer', () => {
  it('paso pequeño (0.02): baja despacio y no termina antes de maxSteps', () => {
    const t = new BowlTrainer(0.02);
    const losses = runToEnd(t);
    expect(losses).toHaveLength(80);
    expect(t.done).toBe(false);
    expect(losses.at(-1)!).toBeLessThan(losses[0]);
    expect(losses.at(-1)!).toBeGreaterThan(1e-3);
  });

  it('paso adecuado (0.3): converge en pocos pasos', () => {
    const t = new BowlTrainer(0.3);
    const losses = runToEnd(t);
    expect(t.done).toBe(true);
    expect(t.diverged).toBe(false);
    expect(losses.length).toBeLessThan(20);
    expect(losses.at(-1)!).toBeLessThan(1e-3);
    expect(t.outcome).toBeNull();
  });

  it('paso grande (0.95): se sale del valle, se detiene en el borde y lo anuncia', () => {
    const t = new BowlTrainer(0.95);
    const losses = runToEnd(t);
    expect(t.diverged).toBe(true);
    expect(t.done).toBe(true);
    expect(losses.at(-1)).toBe(DIVERGE_LIMIT);
    expect(t.outcome).toBe(DIVERGED_MSG);
    const n = t.steps;
    t.step();
    expect(t.steps).toBe(n); // ya no se mueve
  });

  it('nunca produce NaN, ni con la tasa máxima', () => {
    for (const lr of [0.01, 0.5, 0.84, 1, 1.1]) {
      const t = new BowlTrainer(lr);
      const losses = runToEnd(t);
      expect(finite(losses)).toBe(true);
      expect(finite(Array.from(t.path.subarray(0, (t.steps + 1) * 2)))).toBe(true);
    }
  });

  it('reset parte del inicio con la tasa actual (onChange)', () => {
    const t = new BowlTrainer(0.95);
    runToEnd(t);
    t.lr = 0.3;
    t.reset();
    expect([t.w1, t.w2, t.steps, t.diverged]).toEqual([-0.8, 0.9, 0, false]);
    runToEnd(t);
    expect(t.diverged).toBe(false);
  });

  it('movimiento reducido: Entrenar salta al estado final', () => {
    const t = new BowlTrainer(0.3);
    const s = new TrainingState(0.3, () => true);
    s.trainer = t;
    s.train();
    expect(s.state).toBe('done');
    expect(t.done).toBe(true);
    expect(s.lossHistory.length).toBe(t.steps);
  });

  it('describe el efecto de cada preajuste', () => {
    expect(rateEffect(0.02)).toMatch(/despacio/);
    expect(rateEffect(0.3)).toMatch(/sin pasarse/);
    expect(rateEffect(0.6)).toMatch(/rebota/);
    expect(rateEffect(0.95)).toMatch(/se aleja/);
  });
});
