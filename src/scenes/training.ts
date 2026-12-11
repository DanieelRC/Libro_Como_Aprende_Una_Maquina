// Parámetro y entrenamiento de una escena, sin WebGL: SceneBase delega aquí y las
// pruebas lo usan directamente (spec §6.3 a/b, §11.1).
import type { SceneMode } from '../types';

/** Algoritmo que la escena entrena paso a paso (descenso de gradiente, k-medias…). */
export interface Trainer {
  /** Vuelve al estado inicial (con el parámetro actual). */
  reset(): void;
  /** Da un paso y devuelve la pérdida resultante. */
  step(): number;
  readonly done: boolean;
  /** Cuadros de animación entre un paso y el siguiente. */
  readonly framesPerStep: number;
  readonly maxSteps: number;
  /** Frase que sustituye al anuncio final cuando el entrenamiento acaba de forma especial («la bola se salió del valle»). */
  readonly outcome?: string | null;
  /** El parámetro solo cambia la vista (el umbral de A-04): moverlo no reinicia el entrenamiento. */
  readonly viewParam?: boolean;
}

export type TrainState = 'idle' | 'running' | 'paused' | 'done';
export type TrainListener = (loss: number, step: number, state: TrainState) => void;

/** Modo cuyo `value` coincide con `v` (preajuste); `null` si ninguno coincide. */
export function modeForValue(modes: Pick<SceneMode, 'id' | 'value'>[], v: number, eps = 1e-6): string | null {
  for (const m of modes) if (m.value !== undefined && Math.abs(m.value - v) <= eps) return m.id;
  return null;
}

/** Entrena hasta `done` o `maxSteps` y devuelve las pérdidas de cada paso. */
export function runToEnd(t: Trainer): number[] {
  const out: number[] = [];
  while (!t.done && out.length < t.maxSteps) out.push(t.step());
  return out;
}

/** «Tasa 0.30: la bola baja sin pasarse. Error: 0.012» */
export function sceneAnnouncement(what: string, effect: string, loss?: number): string {
  const e = effect.trim().replace(/\.+$/, '');
  let s = e ? `${what}: ${e}.` : `${what}.`;
  if (loss !== undefined && Number.isFinite(loss)) s += ` Error: ${loss.toFixed(3)}`;
  return s;
}

export interface TrainerButtonView {
  pressed: boolean;
  /** `false` → `aria-disabled="true"`: sigue enfocable, pero el clic no hace nada. */
  applicable: boolean;
  label: string;
}

/**
 * Estado de los botones Entrenar / Pausar / Reiniciar. Nunca se usa `disabled`
 * (quitaría el foco al usuario de teclado). Pausar es un interruptor: en pausa
 * queda marcado y otro clic reanuda.
 */
export function trainerButtons(state: TrainState): Record<'train' | 'pause' | 'reset', TrainerButtonView> {
  return {
    train: { pressed: state === 'running', applicable: state !== 'running', label: state === 'paused' ? '▶ Seguir' : '▶ Entrenar' },
    pause: { pressed: state === 'paused', applicable: state === 'running' || state === 'paused', label: '❚❚ Pausar' },
    reset: { pressed: false, applicable: true, label: '↺ Reiniciar' },
  };
}

/** Limita los anuncios de aria-live: como mucho uno cada `ms`, salvo los forzados. */
export class AnnounceThrottle {
  private last = -Infinity;
  constructor(
    private ms = 2000,
    private now: () => number = () => performance.now(),
  ) {}
  /** `true` si toca anunciar ahora (y lo registra). */
  ready(force = false): boolean {
    const t = this.now();
    if (!force && t - this.last < this.ms) return false;
    this.last = t;
    return true;
  }
}

/** Máquina de estados idle → running ⇄ paused → done, y el valor del parámetro. */
export class TrainingState {
  trainer?: Trainer;
  state: TrainState = 'idle';
  readonly lossHistory: number[] = [];
  paramValue: number;
  /** Se llama al cambiar el parámetro, antes de reiniciar el entrenamiento. */
  onParam?: (v: number) => void;
  onTrain?: TrainListener;
  private frames = 0;

  constructor(
    paramValue = 0,
    private reduced: () => boolean = () => false,
  ) {
    this.paramValue = paramValue;
  }

  /**
   * Cambia el parámetro. Si estaba entrenando o en pausa, reinicia y, si estaba
   * entrenando, sigue entrenando. Si ya había terminado, vuelve a idle: la curva
   * anterior ya no corresponde al parámetro nuevo. Salvo si `trainer.viewParam`:
   * entonces solo aplica el valor y lo aprendido se conserva.
   */
  setParam(v: number): void {
    this.paramValue = v;
    this.onParam?.(v);
    if (this.trainer?.viewParam) return; // lo aprendido sigue valiendo
    const was = this.state;
    if (was === 'idle') return;
    this.resetTraining();
    if (was === 'running') this.train();
  }

  /** Empieza o reanuda. Desde idle o done parte de cero. */
  train(): void {
    const t = this.trainer;
    if (!t || this.state === 'running') return;
    if (this.state !== 'paused') {
      t.reset();
      this.lossHistory.length = 0;
      this.frames = 0;
    }
    if (this.reduced()) {
      this.lossHistory.push(...runToEnd(t));
      this.state = 'done';
      this.onTrain?.(this.lossHistory.at(-1) ?? NaN, this.lossHistory.length, 'done');
      return;
    }
    this.state = 'running';
  }

  pause(): void {
    if (this.state === 'running') this.state = 'paused';
  }

  /** Reiniciar: `trainer.reset()`, vacía la historia y deja idle. */
  resetTraining(): void {
    this.trainer?.reset();
    this.lossHistory.length = 0;
    this.frames = 0;
    this.state = 'idle';
  }

  /** Un cuadro: cada `framesPerStep` cuadros da un paso. */
  tick(): void {
    const t = this.trainer;
    if (!t || this.state !== 'running') return;
    if (++this.frames < Math.max(1, t.framesPerStep)) return;
    this.frames = 0;
    const loss = t.step();
    this.lossHistory.push(loss);
    if (t.done || this.lossHistory.length >= t.maxSteps) this.state = 'done';
    this.onTrain?.(loss, this.lossHistory.length, this.state);
  }
}
