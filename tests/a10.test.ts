import { describe, it, expect } from 'vitest';
import { MlpTrainer, decisionGrid, rateEffect10 } from '../src/scenes/builders/a10';
import { runToEnd } from '../src/scenes/training';

const finite = (t: MlpTrainer) =>
  [...t.model.W1, ...t.model.b1, ...t.model.W2, t.model.b2].every((x) => Number.isFinite(x));

describe('A-10 MlpTrainer', () => {
  it('con tasa 0.5 termina con pérdida < 0.2 y sin NaN', () => {
    const t = new MlpTrainer(0.5);
    const losses = runToEnd(t);
    expect(losses.length).toBeGreaterThan(1);
    expect(losses.every((x) => Number.isFinite(x))).toBe(true);
    expect(losses.at(-1)!).toBeLessThan(0.2);
    expect(finite(t)).toBe(true);
  });

  it('con tasa 2.0 no aparece ningún NaN en 400 pasos', () => {
    const t = new MlpTrainer(2.0);
    for (let i = 0; i < 400; i++) expect(Number.isFinite(t.step())).toBe(true);
    expect(finite(t)).toBe(true);
  });

  it('reset vuelve a los pesos iniciales', () => {
    const t = new MlpTrainer(0.5);
    const w0 = Array.from(t.model.W1);
    runToEnd(t);
    t.reset();
    expect(Array.from(t.model.W1)).toEqual(w0);
    expect(t.steps).toBe(0);
    expect(t.done).toBe(false);
  });
});

describe('A-10 decisionGrid', () => {
  it('reutiliza `out`, mide n² y da valores en [0,1]', () => {
    const t = new MlpTrainer(0.5);
    runToEnd(t);
    const out = new Float32Array(16 * 16);
    const g = decisionGrid(t.model, 16, out);
    expect(g).toBe(out);
    expect(g.length).toBe(256);
    for (const v of g) {
      expect(v).toBeGreaterThanOrEqual(0);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(decisionGrid(t.model, 8).length).toBe(64);
  });
});

describe('A-10 anuncio', () => {
  it('solo da el efecto', () => {
    expect(rateEffect10(0.5)).toBe('aprende de forma estable');
    expect(rateEffect10(2.0)).toBe('da pasos grandes; en este ejemplo todavía se calma');
    expect(rateEffect10(0.05)).toBe('aprende muy despacio; en 400 pasos no termina');
  });
});
