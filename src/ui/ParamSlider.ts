// Control del parámetro de la escena (§11.1): <input type="range"> nativo con <label>,
// pista dibujada como una regla impresa y el valor escrito a mano en azul.
import type { SceneParamDef } from '../types';

let uid = 0;

/** Decimales que pide el paso (0.05 → 2, 1 → 0). */
export function stepDecimals(step: number): number {
  const s = String(step);
  const i = s.indexOf('.');
  return i < 0 ? 0 : s.length - i - 1;
}

export class ParamSlider {
  readonly el: HTMLDivElement;
  private input: HTMLInputElement;
  private out: HTMLOutputElement;

  /**
   * @param onInput cada movimiento (arrastre o flecha).
   * @param onCommit al soltar o tras cada flecha (evento `change`): momento de anunciar.
   */
  constructor(
    private def: SceneParamDef,
    value: number,
    private format: (v: number) => string,
    onInput: (v: number) => void,
    onCommit: (v: number) => void,
  ) {
    const id = `param-${def.id}-${++uid}`;
    this.el = document.createElement('div');
    this.el.className = 'param-slider';
    const label = document.createElement('label');
    label.htmlFor = id;
    label.textContent = def.label;
    const track = document.createElement('div');
    track.className = 'param-track';
    this.input = document.createElement('input');
    this.input.type = 'range';
    this.input.id = id;
    this.input.min = String(def.min);
    this.input.max = String(def.max);
    this.input.step = String(def.step);
    const ruler = document.createElement('div');
    ruler.className = 'param-ruler';
    ruler.setAttribute('aria-hidden', 'true');
    // Una marca por paso si caben; si no, diez divisiones.
    const steps = Math.round((def.max - def.min) / def.step);
    ruler.style.setProperty('--n', String(steps > 0 && steps <= 20 ? steps : 10));
    track.append(this.input, ruler);
    this.out = document.createElement('output');
    this.out.className = 'param-value';
    this.out.htmlFor.add(id);
    this.el.append(label, track, this.out);
    this.input.addEventListener('input', () => {
      const v = this.value;
      this.show(v);
      onInput(v);
    });
    this.input.addEventListener('change', () => onCommit(this.value));
    this.set(value);
  }

  get value(): number {
    return Number(this.input.value);
  }

  /** Mueve el control sin disparar `onInput` (p. ej. al elegir un preajuste). */
  set(v: number): void {
    this.input.value = String(v);
    this.show(this.value);
  }

  private show(v: number): void {
    const unit = this.def.unit ? ` ${this.def.unit}` : '';
    const text = `${this.format(v)}${unit}`;
    this.out.textContent = text;
    this.input.setAttribute('aria-valuetext', text);
  }
}

/** Formato por defecto: los decimales del paso. */
export function defaultFormat(def: SceneParamDef): (v: number) => string {
  const d = stepDecimals(def.step);
  return (v) => v.toFixed(d);
}
