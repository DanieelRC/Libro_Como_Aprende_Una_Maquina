import { describe, it, expect } from 'vitest';
import { A04_DATA, LogRegTrainer, thresholdEffect } from '../src/scenes/builders/a04';
import { confusion } from '../src/ml/logreg';
import { TrainingState, runToEnd } from '../src/scenes/training';

describe('A-04 LogRegTrainer', () => {
  it('la pérdida baja en cada paso y termina por debajo de 0.35', () => {
    const t = new LogRegTrainer(0.5);
    const losses = runToEnd(t);
    expect(losses.length).toBeGreaterThan(1);
    for (let i = 1; i < losses.length; i++) expect(losses[i]).toBeLessThanOrEqual(losses[i - 1]);
    expect(losses.at(-1)!).toBeLessThan(0.35);
  });

  it('el umbral no cambia el entrenamiento', () => {
    expect(runToEnd(new LogRegTrainer(0.3))).toEqual(runToEnd(new LogRegTrainer(0.7)));
  });

  it('reset vuelve a los pesos en cero', () => {
    const t = new LogRegTrainer(0.5);
    runToEnd(t);
    t.reset();
    expect(t.model).toEqual({ w1: 0, w2: 0, b: 0 });
    expect(t.steps).toBe(0);
    expect(t.done).toBe(false);
  });

  it('nunca produce NaN', () => {
    const t = new LogRegTrainer(0.5);
    const losses = runToEnd(t);
    expect(losses.every((x) => Number.isFinite(x))).toBe(true);
    expect([t.model.w1, t.model.w2, t.model.b].every((x) => Number.isFinite(x))).toBe(true);
  });
});

describe('A-04 umbral con TrainingState', () => {
  it('mover el umbral después de entrenar no borra lo aprendido', () => {
    const t = new LogRegTrainer(0.5);
    const s = new TrainingState(0.5, () => true); // movimiento reducido: entrena de golpe
    s.trainer = t;
    s.onParam = (v) => {
      t.threshold = v;
    };
    s.train();
    expect(s.state).toBe('done');
    const model = { ...t.model };
    const n = s.lossHistory.length;
    s.setParam(0.3);
    expect(t.threshold).toBe(0.3);
    expect(s.state).toBe('done');
    expect(s.lossHistory).toHaveLength(n);
    expect(t.model).toEqual(model);
  });
});

describe('A-04 thresholdEffect', () => {
  const t = new LogRegTrainer(0.5);
  runToEnd(t);
  const low = confusion(A04_DATA, t.model, 0.3);
  const high = confusion(A04_DATA, t.model, 0.7);

  it('menciona las falsas alarmas y los casos perdidos de confusion', () => {
    for (const [th, c] of [
      [0.3, low],
      [0.7, high],
    ] as const) {
      const s = thresholdEffect(th, c);
      expect(s).toMatch(new RegExp(`(^|\\D)${c.fp} falsas? alarmas?`));
      expect(s).toMatch(new RegExp(`(^|\\D)${c.fn} casos? perdidos?`));
    }
  });

  it('bajar el umbral da más (o igual) falsas alarmas y menos (o igual) casos perdidos', () => {
    expect(low.fp).toBeGreaterThanOrEqual(high.fp);
    expect(low.fn).toBeLessThanOrEqual(high.fn);
  });

  it('usa singular y plural', () => {
    expect(thresholdEffect(0.3, { tp: 1, tn: 1, fp: 1, fn: 0 })).toBe('1 falsa alarma, 0 casos perdidos');
    expect(thresholdEffect(0.3, { tp: 1, tn: 1, fp: 2, fn: 1 })).toBe('2 falsas alarmas, 1 caso perdido');
  });
});
