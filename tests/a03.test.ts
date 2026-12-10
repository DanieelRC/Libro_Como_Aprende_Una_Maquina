import { describe, it, expect } from 'vitest';
import { A03_W1, A03_W2, BowlTrainer, DIVERGED_MSG, rateEffect } from '../src/scenes/builders/a03';
import { BOWL_A03, DIVERGE_LIMIT, bowlLoss } from '../src/ml/gd';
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

  it('paso grande (0.9): salta de ladera en ladera cada vez más arriba y se sale por el borde', () => {
    const t = new BowlTrainer(0.9);
    const losses = runToEnd(t);
    expect(t.diverged).toBe(true);
    expect(t.done).toBe(true);
    expect(t.outcome).toBe(DIVERGED_MSG);
    expect(losses.length).toBeGreaterThanOrEqual(4); // ≥ 3 saltos visibles y la salida
    for (let i = 1; i < losses.length; i++) expect(losses[i]).toBeGreaterThan(losses[i - 1]);
    // El último punto queda en el borde de la ventana, con la pérdida real de ese punto.
    const onEdge = [A03_W1[0], A03_W1[1]].some((b) => Math.abs(t.w1 - b) < 1e-9) || [A03_W2[0], A03_W2[1]].some((b) => Math.abs(t.w2 - b) < 1e-9);
    expect(onEdge).toBe(true);
    expect(losses.at(-1)).toBeCloseTo(bowlLoss(BOWL_A03, t.w1, t.w2), 12);
    expect(losses.at(-1)!).toBeLessThan(DIVERGE_LIMIT);
    const n = t.steps;
    t.step();
    expect(t.steps).toBe(n); // ya no se mueve
  });

  it('los pasos que no salen de la ventana se quedan dentro (0.75–0.83 no diverge)', () => {
    for (const lr of [0.75, 0.8, 0.83]) {
      const t = new BowlTrainer(lr);
      runToEnd(t);
      expect(t.diverged).toBe(false);
      for (let i = 0; i <= t.steps; i++) {
        expect(t.path[i * 2]).toBeGreaterThanOrEqual(A03_W1[0]);
        expect(t.path[i * 2]).toBeLessThanOrEqual(A03_W1[1]);
        expect(t.path[i * 2 + 1]).toBeGreaterThanOrEqual(A03_W2[0]);
        expect(t.path[i * 2 + 1]).toBeLessThanOrEqual(A03_W2[1]);
      }
    }
  });

  it('nunca produce NaN, ni con la tasa máxima', () => {
    for (let i = 1; i <= 110; i++) {
      const lr = i / 100; // todo el rango del control, 0.01 … 1.1
      const t = new BowlTrainer(lr);
      const losses = runToEnd(t);
      expect(finite(losses)).toBe(true);
      expect(finite(Array.from(t.path.subarray(0, (t.steps + 1) * 2)))).toBe(true);
    }
  });

  it('reset parte del inicio con la tasa actual (onChange)', () => {
    const t = new BowlTrainer(0.9);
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
    expect(rateEffect(0.9)).toMatch(/se aleja/);
  });

  it('solo dice «llega al fondo» si el entrenamiento llega de verdad en 80 pasos', () => {
    for (const lr of [0.45, 0.6, 0.76, 0.8, 0.82, 0.83]) {
      const t = new BowlTrainer(lr);
      while (!t.done && t.steps < t.maxSteps) t.step();
      const text = rateEffect(lr);
      if (/llega al fondo/.test(text)) expect(t.loss, `tasa ${lr}`).toBeLessThan(1e-3);
      else expect(text, `tasa ${lr}`).toMatch(/tarda mucho/);
    }
    expect(rateEffect(0.6)).toMatch(/pero llega al fondo/);
    expect(rateEffect(0.83)).toMatch(/tarda mucho/);
  });
});
