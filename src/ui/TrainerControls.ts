// Entrenar / Pausar / Reiniciar y la mini gráfica de pérdida (§6.3 b, §11.1).
// Ejes en tinta, curva en rojo (solo trazo) y el punto actual en azul.
import { FONT_SERIF, PALETTE } from '../config';
import type { SceneBase } from '../scenes/SceneBase';
import { AnnounceThrottle, sceneAnnouncement, trainerButtons, type TrainerButtonView, type TrainState } from '../scenes/training';

const W = 220;
const H = 90;

export class TrainerControls {
  readonly el: HTMLDivElement;
  private trainBtn: HTMLButtonElement;
  private pauseBtn: HTMLButtonElement;
  private resetBtn: HTMLButtonElement;
  private canvas: HTMLCanvasElement;
  private dpr = 1;

  /**
   * @param announce escribe en la región aria-live.
   * @param throttle compartido con el control del parámetro: los anuncios de paso
   *   salen como mucho cada 2 s; los forzados (parámetro, fin) siempre.
   */
  constructor(
    private scene: SceneBase,
    private announce: (msg: string) => void,
    private throttle = new AnnounceThrottle(2000),
  ) {
    this.el = document.createElement('div');
    this.el.className = 'trainer-controls';
    const buttons = document.createElement('div');
    buttons.className = 'trainer-buttons';
    buttons.setAttribute('role', 'group');
    buttons.setAttribute('aria-label', 'Entrenamiento');
    this.trainBtn = this.button('train', () => scene.train());
    // Interruptor: en pausa, otro clic reanuda.
    this.pauseBtn = this.button('pause', () => (scene.trainState === 'paused' ? scene.train() : scene.pause()));
    this.resetBtn = this.button('reset', () => {
      scene.resetTraining();
      this.announce('Entrenamiento reiniciado.');
    });
    buttons.append(this.trainBtn, this.pauseBtn, this.resetBtn);
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'loss-chart';
    this.canvas.setAttribute('role', 'img');
    this.canvas.style.width = `${W}px`;
    this.canvas.style.height = `${H}px`;
    this.el.append(buttons, this.canvas);
    scene.onTrain = (loss, step, state) => this.onStep(loss, step, state);
    this.refresh();
  }

  /** Nunca `disabled`: si la acción no aplica, `aria-disabled` y el clic no hace nada (el foco se queda). */
  private button(key: 'train' | 'pause' | 'reset', onClick: () => void): HTMLButtonElement {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.addEventListener('click', () => {
      if (!trainerButtons(this.scene.trainState)[key].applicable) return;
      onClick();
      this.refresh();
    });
    return b;
  }

  private paint(b: HTMLButtonElement, v: TrainerButtonView): void {
    if (b.textContent !== v.label) b.textContent = v.label;
    b.setAttribute('aria-pressed', String(v.pressed));
    b.setAttribute('aria-disabled', String(!v.applicable));
  }

  private onStep(loss: number, step: number, state: TrainState): void {
    this.refresh();
    const done = state === 'done';
    if (!this.throttle.ready(done)) return;
    const outcome = done ? this.scene.trainer?.outcome : null;
    this.announce(
      outcome
        ? sceneAnnouncement(outcome, '')
        : done
          ? sceneAnnouncement('Entrenamiento terminado', `${step} pasos`, loss)
          : sceneAnnouncement(`Paso ${step}`, 'entrenando', loss),
    );
  }

  /** Vuelve a pintar botones y gráfica con el estado de la escena. */
  refresh(): void {
    const v = trainerButtons(this.scene.trainState);
    this.paint(this.trainBtn, v.train);
    this.paint(this.pauseBtn, v.pause);
    this.paint(this.resetBtn, v.reset);
    this.draw();
  }

  /** Deja de escuchar a la escena (al cerrar el panel). */
  dispose(): void {
    if (this.scene.onTrain) this.scene.onTrain = undefined;
  }

  private draw(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (dpr !== this.dpr || this.canvas.width !== Math.round(W * dpr)) {
      this.dpr = dpr;
      this.canvas.width = Math.round(W * dpr);
      this.canvas.height = Math.round(H * dpr);
    }
    const g = this.canvas.getContext('2d');
    const hist = this.scene.lossHistory;
    const last = hist.at(-1);
    this.canvas.setAttribute(
      'aria-label',
      last === undefined
        ? 'Gráfica de la pérdida: aún sin entrenar'
        : `Gráfica de la pérdida: paso ${hist.length}, error ${last.toFixed(3)}`,
    );
    if (!g) return;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    const L = 30;
    const R = W - 8;
    const T = 8;
    const B = H - 18;
    // Ejes en tinta
    g.strokeStyle = PALETTE.ink;
    g.lineWidth = 1.25;
    g.beginPath();
    g.moveTo(L, T);
    g.lineTo(L, B);
    g.lineTo(R, B);
    g.stroke();
    g.fillStyle = PALETTE.inkSoft;
    g.font = `13px ${FONT_SERIF}`;
    g.textBaseline = 'middle';
    g.fillText('error', 0, T + 4);
    g.textBaseline = 'alphabetic';
    g.textAlign = 'right';
    g.fillText('pasos', R, H - 3);
    g.textAlign = 'left';
    if (!hist.length) return;
    const maxSteps = Math.max(this.scene.trainer?.maxSteps ?? hist.length, hist.length, 1);
    let top = 0;
    for (const v of hist) if (Number.isFinite(v) && v > top) top = v;
    if (top <= 0) top = 1;
    const x = (i: number) => L + ((i + 1) / maxSteps) * (R - L);
    const y = (v: number) => B - (Math.min(Math.max(Number.isFinite(v) ? v : top, 0), top) / top) * (B - T);
    // Curva en rojo (solo trazo)
    g.strokeStyle = PALETTE.red;
    g.lineWidth = 2;
    g.lineJoin = 'round';
    g.beginPath();
    hist.forEach((v, i) => (i ? g.lineTo(x(i), y(v)) : g.moveTo(x(i), y(v))));
    g.stroke();
    // Punto actual en azul
    const i = hist.length - 1;
    g.fillStyle = PALETTE.blue;
    g.beginPath();
    g.arc(x(i), y(hist[i]), 3.5, 0, Math.PI * 2);
    g.fill();
  }
}
