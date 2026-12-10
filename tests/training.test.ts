import { describe, it, expect } from 'vitest';
import { AnnounceThrottle, TrainingState, modeForValue, runToEnd, sceneAnnouncement, trainerButtons, type Trainer } from '../src/scenes/training';

/** Trainer falso: la pérdida baja 10 % por paso; nunca llega a `done` antes de maxSteps. */
function fakeTrainer(): Trainer & { resets: number } {
  let loss = 1;
  let n = 0;
  return {
    resets: 0,
    framesPerStep: 2,
    maxSteps: 30,
    get done() {
      return loss < 1e-6;
    },
    reset() {
      loss = 1;
      n = 0;
      this.resets++;
    },
    step() {
      n++;
      loss *= 0.9;
      return loss;
    },
  };
}

describe('training', () => {
  it('modeForValue encuentra el preajuste o null', () => {
    const modes = [{ id: 's', value: 0.05 }, { id: 'g', value: 0.3 }];
    expect(modeForValue(modes, 0.3)).toBe('g');
    expect(modeForValue(modes, 0.31)).toBeNull();
  });

  it('runToEnd completa sin pasar de maxSteps', () => {
    const t = fakeTrainer();
    const losses = runToEnd(t);
    expect(losses.length).toBeGreaterThan(0);
    expect(losses.length).toBeLessThanOrEqual(30);
    for (let i = 1; i < losses.length; i++) expect(losses[i]).toBeLessThan(losses[i - 1]);
  });

  it('sceneAnnouncement arma la frase', () => {
    expect(sceneAnnouncement('Tasa 0.30', 'la bola baja', 0.0123)).toBe('Tasa 0.30: la bola baja. Error: 0.012');
    expect(sceneAnnouncement('Tasa 0.30', 'la bola baja')).toBe('Tasa 0.30: la bola baja.');
  });

  it('cambiar el parámetro reinicia', () => {
    const s = new TrainingState(0.1);
    s.trainer = fakeTrainer();
    s.train();
    for (let i = 0; i < 6; i++) s.tick(); // framesPerStep 2 → 3 pasos
    expect(s.lossHistory.length).toBe(3);
    s.setParam(0.3);
    expect(s.paramValue).toBe(0.3);
    expect(s.lossHistory.length).toBe(0);
    expect(s.state).toBe('running');
  });

  it('en pausa, cambiar el parámetro reinicia y queda en idle', () => {
    const s = new TrainingState(0);
    s.trainer = fakeTrainer();
    s.train();
    s.tick();
    s.tick();
    s.pause();
    expect(s.state).toBe('paused');
    s.setParam(1);
    expect(s.lossHistory.length).toBe(0);
    expect(s.state).toBe('idle');
  });

  it('update por cuadros: un paso cada framesPerStep, onTrain y done al llegar a maxSteps', () => {
    const s = new TrainingState(0);
    s.trainer = fakeTrainer();
    const calls: [number, number, string][] = [];
    s.onTrain = (loss, step, state) => calls.push([loss, step, state]);
    s.train();
    s.tick();
    expect(s.lossHistory.length).toBe(0);
    s.tick();
    expect(s.lossHistory.length).toBe(1);
    expect(calls[0]).toEqual([0.9, 1, 'running']);
    for (let i = 0; i < 200; i++) s.tick();
    expect(s.lossHistory.length).toBe(30);
    expect(s.state).toBe('done');
    expect(calls.at(-1)![2]).toBe('done');
  });

  it('pausar detiene los pasos; reiniciar vacía y deja idle', () => {
    const s = new TrainingState(0);
    const t = fakeTrainer();
    s.trainer = t;
    s.train();
    s.tick();
    s.tick();
    s.pause();
    s.tick();
    s.tick();
    expect(s.lossHistory.length).toBe(1);
    const resets = t.resets;
    s.resetTraining();
    expect(t.resets).toBe(resets + 1);
    expect(s.lossHistory.length).toBe(0);
    expect(s.state).toBe('idle');
  });

  it('con movimiento reducido train() salta al estado final', () => {
    const s = new TrainingState(0, () => true);
    s.trainer = fakeTrainer();
    let last: string | null = null;
    s.onTrain = (_l, _n, st) => (last = st);
    s.train();
    expect(s.state).toBe('done');
    expect(s.lossHistory.length).toBe(30);
    expect(last).toBe('done');
  });

  it('tras done, cambiar el parámetro vuelve a idle y vacía la curva', () => {
    const s = new TrainingState(0, () => true);
    s.trainer = fakeTrainer();
    s.train();
    s.setParam(2);
    expect(s.state).toBe('idle');
    expect(s.lossHistory.length).toBe(0);
  });

  it('sin trainer, train() no hace nada', () => {
    const s = new TrainingState(0);
    s.train();
    expect(s.state).toBe('idle');
  });

  it('trainerButtons: Pausar es interruptor y solo se marca como no aplicable, nunca disabled', () => {
    const run = trainerButtons('running');
    expect(run.train).toMatchObject({ pressed: true, applicable: false });
    expect(run.pause).toMatchObject({ pressed: false, applicable: true });
    const paused = trainerButtons('paused');
    expect(paused.pause).toMatchObject({ pressed: true, applicable: true });
    expect(paused.train).toMatchObject({ pressed: false, applicable: true, label: '▶ Seguir' });
    for (const st of ['idle', 'done'] as const) {
      const b = trainerButtons(st);
      expect(b.pause.applicable).toBe(false);
      expect(b.train.applicable).toBe(true);
      expect(b.reset.applicable).toBe(true);
    }
  });

  it('AnnounceThrottle: como mucho uno cada 2 s, salvo forzado', () => {
    let now = 0;
    const th = new AnnounceThrottle(2000, () => now);
    expect(th.ready()).toBe(true);
    now = 1000;
    expect(th.ready()).toBe(false);
    expect(th.ready(true)).toBe(true);
    now = 2500;
    expect(th.ready()).toBe(false);
    now = 3000;
    expect(th.ready()).toBe(true);
  });
});
