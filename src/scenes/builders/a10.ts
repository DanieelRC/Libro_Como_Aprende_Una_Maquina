// A-10 — Retropropagación: la red 2-3-1 de A-09 aprende a separar cuatro nubes (XOR).
// Cada paso es una pasada adelante (partículas azules), una atrás (partículas naranja, de la
// salida a la entrada) y un ajuste de los 13 pesos (los tubos laten al cambiar de grosor).
// A la derecha, una placa pinta la probabilidad de la red en todo el plano y la frontera p = 0.5.
// Los modos son vistas: filtran qué flujo se anima; Entrenar siempre hace las tres fases.
import * as THREE from 'three';
import { FONT_HAND, PALETTE } from '../../config';
import { xorBlobs, type Pt2 } from '../../ml/datasets';
import { A10_INIT_SEED, MLP_HIDDEN, mlpForward, mlpInit, mlpLoss, mlpStep, type Forward, type Mlp } from '../../ml/mlp';
import { SceneBase } from '../SceneBase';
import type { Trainer } from '../training';
import { NET_LAYOUT, buildNetView, neuronPos, type NetView } from '../parts/network';

/** 24 ejemplos en cuatro nubes; azul si x₁ y x₂ tienen signos distintos. */
export const A10_DATA: readonly Pt2[] = xorBlobs(7, 24, 0.12);
const MAX_STEPS = 400;
const DONE_LOSS = 0.05;
const EPS = 1e-7;
/** Número de pesos de la red 2-3-1: 6 + 3 sesgos ocultos + 3 + 1 sesgo de salida. */
const N_TUBES = 3 * MLP_HIDDEN;

/** Copia `src` en `dst` sin asignar memoria. */
function copyMlp(dst: Mlp, src: Mlp): void {
  dst.W1.set(src.W1);
  dst.b1.set(src.b1);
  dst.W2.set(src.W2);
  dst.b2 = src.b2;
}

/**
 * Descenso del gradiente por lotes con retropropagación explícita. Todo en sitio: un paso no
 * asigna memoria (corre cada dos cuadros).
 */
export class MlpTrainer implements Trainer {
  readonly framesPerStep = 2;
  readonly maxSteps = MAX_STEPS;
  readonly model: Mlp = mlpInit(A10_INIT_SEED);
  /** Gradiente medio del último cálculo (misma forma que el modelo): la «culpa» de cada peso. */
  readonly grad: Mlp = mlpInit(0, 0);
  /** |cambio| de cada tubo en el último paso (orden de NetView.tubes). */
  readonly change = new Float64Array(N_TUBES);
  loss = 0;
  steps = 0;
  /** Cambia con cada paso o reinicio. */
  rev = 0;
  private readonly init: Mlp = mlpInit(A10_INIT_SEED);
  private readonly f: Forward = mlpForward(this.init, 0, 0);

  constructor(
    public lr: number,
    readonly data: readonly Pt2[] = A10_DATA,
  ) {
    this.reset();
  }

  reset(): void {
    copyMlp(this.model, this.init);
    this.change.fill(0);
    this.steps = 0;
    this.loss = this.backward();
    this.rev++;
  }

  /** Pasada adelante y atrás por todos los datos: deja el gradiente en `grad` y devuelve la pérdida. */
  private backward(): number {
    const m = this.model;
    const g = this.grad;
    const f = this.f;
    g.W1.fill(0);
    g.b1.fill(0);
    g.W2.fill(0);
    g.b2 = 0;
    let loss = 0;
    for (const p of this.data) {
      mlpForward(m, p.x1, p.x2, f);
      const q = Math.min(1 - EPS, Math.max(EPS, f.out));
      loss -= p.label === 1 ? Math.log(q) : Math.log(1 - q);
      // Error en la salida y su reparto hacia atrás (regla de la cadena).
      const d2 = f.out - p.label;
      g.b2 += d2;
      for (let j = 0; j < MLP_HIDDEN; j++) {
        g.W2[j] += d2 * f.a1[j];
        const d1 = d2 * m.W2[j] * (1 - f.a1[j] * f.a1[j]);
        g.b1[j] += d1;
        g.W1[2 * j] += d1 * p.x1;
        g.W1[2 * j + 1] += d1 * p.x2;
      }
    }
    const n = Math.max(1, this.data.length);
    for (let i = 0; i < g.W1.length; i++) g.W1[i] /= n;
    for (let j = 0; j < MLP_HIDDEN; j++) {
      g.b1[j] /= n;
      g.W2[j] /= n;
    }
    g.b2 /= n;
    return loss / n;
  }

  step(): number {
    if (this.done || this.steps >= this.maxSteps) return this.loss;
    const m = this.model;
    const g = this.grad;
    const lr = this.lr;
    // Ajuste de todos los pesos a la vez con el gradiente de la pasada anterior.
    for (let i = 0; i < m.W1.length; i++) {
      m.W1[i] -= lr * g.W1[i];
      this.change[i] = Math.abs(lr * g.W1[i]);
    }
    for (let j = 0; j < MLP_HIDDEN; j++) {
      m.b1[j] -= lr * g.b1[j];
      m.W2[j] -= lr * g.W2[j];
      this.change[2 * MLP_HIDDEN + j] = Math.abs(lr * g.W2[j]);
    }
    m.b2 -= lr * g.b2;
    this.loss = this.backward();
    this.steps++;
    this.rev++;
    return this.loss;
  }

  get done(): boolean {
    return this.loss < DONE_LOSS;
  }
}

const GRID_F: Forward = mlpForward(mlpInit(0, 0), 0, 0);

/**
 * Probabilidad de la red en una rejilla n×n sobre [−1, 1]², en el centro de cada celda.
 * Índice = fila·n + columna; la fila crece con x₂ y la columna con x₁. Reutiliza `out`.
 */
export function decisionGrid(m: Mlp, n: number, out?: Float32Array): Float32Array {
  const g = out && out.length === n * n ? out : new Float32Array(n * n);
  for (let r = 0; r < n; r++) {
    const x2 = -1 + (2 * (r + 0.5)) / n;
    for (let c = 0; c < n; c++) {
      const x1 = -1 + (2 * (c + 0.5)) / n;
      g[r * n + c] = mlpForward(m, x1, x2, GRID_F).out;
    }
  }
  return g;
}

/**
 * Efecto de la tasa para aria-live (la barra antepone «Tasa de aprendizaje 0.50»). Se calcula
 * entrenando de verdad con esa tasa (unos 10 000 cálculos; solo al mover el control).
 */
export function rateEffect10(lr: number): string {
  let m = mlpInit(A10_INIT_SEED);
  const data = A10_DATA as Pt2[];
  let prev = mlpLoss(m, data);
  let jumps = 0;
  let steps = 0;
  for (; steps < MAX_STEPS && prev >= DONE_LOSS; steps++) {
    m = mlpStep(m, data, lr);
    const l = mlpLoss(m, data);
    if (!Number.isFinite(l) || l > prev + 1e-4) jumps++;
    prev = l;
  }
  if (jumps > 0) return 'los pesos saltan; puede no calmarse';
  if (prev >= DONE_LOSS) return `aprende muy despacio; en ${MAX_STEPS} pasos no termina`;
  if (lr >= 1.5) return 'da pasos grandes; en este ejemplo todavía se calma';
  return 'aprende de forma estable';
}

// ---------- diorama ----------
const BASE_W = 1.32;
const BASE_D = 0.34;
const BASE_H = 0.035;
const BOARD_Z = -0.07;
const BOARD_H = 0.56;
const NET_X = -0.3;
const NET_Y = BASE_H + BOARD_H / 2;
const NET_Z = 0.02;
/** Placa de la frontera, a la derecha de la red, apoyada en el tablero. */
const PLATE = 0.44;
const PLATE_X = 0.36;
const PLATE_D = 0.008;
const PLATE_Z = BOARD_Z + PLATE_D / 2 + 0.002;
const PLATE_FRONT = PLATE_Z + PLATE_D / 2;
const DOT_R = 0.011;
const GRID_N = 48;
const GRID_EVERY = 5;
const FIT_SCALE = 0.62;
const SHIFT_BACK = 0.1;
/** Gradiente con el que una flecha naranja llega a su tamaño máximo. */
const G_REF = 0.12;
/** Cambio de peso con el que un tubo late al máximo. */
const D_REF = 0.03;

const CALLOUT_DIR: Record<string, { x: number; y: number }> = {
  datos: { x: 1, y: 0.5 },
  red: { x: -0.6, y: -1 },
  error: { x: 0.35, y: 1 },
  gradientes: { x: -0.2, y: -1 },
  frontera: { x: 0.5, y: -1 },
};

const PLATE_VS = /* glsl */ `
  varying vec2 vUv;
  #include <clipping_planes_pars_vertex>
  void main() {
    vUv = uv;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
// Azul donde la red dice «clase azul», gris donde dice «gris»; más intenso cuanto más segura.
// La curva p = 0.5 se dibuja en tinta con un grosor constante en pantalla.
const PLATE_FS = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uPaper, uBlue, uGray, uInk;
  uniform float uOpacity;
  varying vec2 vUv;
  #include <clipping_planes_pars_fragment>
  void main() {
    #include <clipping_planes_fragment>
    float p = texture2D(uMap, vUv).r;
    float s = abs(p - 0.5) * 2.0;
    vec3 c = mix(uPaper, p >= 0.5 ? uBlue : uGray, 0.15 + 0.55 * s);
    float w = max(fwidth(p), 1e-4);
    float line = (1.0 - smoothstep(w * 0.9, w * 1.9, abs(p - 0.5))) * step(1e-5, fwidth(p));
    c = mix(c, uInk, line);
    gl_FragColor = vec4(c, uOpacity);
    #include <colorspace_fragment>
  }`;

interface Label {
  canvas: HTMLCanvasElement;
  tex: THREE.CanvasTexture;
  sprite: THREE.Sprite;
  text: string;
  value: string;
}

export class A10 extends SceneBase {
  private mt!: MlpTrainer;
  private net!: NetView;
  private gridBuf = new Float32Array(GRID_N * GRID_N);
  private texData = new Uint8Array(GRID_N * GRID_N);
  private tex!: THREE.DataTexture;
  private cones: THREE.Mesh[] = [];
  private errRing!: THREE.Group;
  private errLabel!: Label;
  private seenRev = -1;
  private gridSteps = -1;
  private pulseT = 0;
  private pulsing = false;
  private drawnLoss = '';
  private disposed = false;

  build(): void {
    const k = this.kit;
    this.fitScale = FIT_SCALE;
    this.model.position.z = -SHIFT_BACK;
    this.mt = new MlpTrainer(this.paramValue);
    this.trainer = this.mt;
    this.paramHooks = {
      format: (v) => v.toFixed(2),
      announce: (v) => rateEffect10(v),
      onChange: (v) => {
        this.mt.lr = v;
      },
    };

    // Diorama: base blanca con lados rayados y un tablero de fondo, como A-09.
    this.model.add(k.contactShadow(BASE_W, BASE_D));
    this.addDecor(k.base(BASE_W, BASE_D, BASE_H));
    const board = new THREE.Mesh(k.disposer.track(new THREE.BoxGeometry(BASE_W - 0.06, BOARD_H, 0.018)), [
      k.hatch,
      k.hatch,
      k.toon('#ffffff'),
      k.hatch,
      k.toon('#ffffff'),
      k.hatch,
    ]);
    board.position.set(0, BASE_H + BOARD_H / 2, BOARD_Z - 0.009);
    board.userData.base = true;
    this.addDecor(board);

    // Red compartida (parts/network.ts): mismas medidas que A-09.
    this.net = buildNetView(k, k.disposer);
    const g = this.net.group;
    g.position.set(NET_X, NET_Y, NET_Z);
    this.model.add(g);
    this.flows.points.position.copy(g.position).add(this.model.position);
    this.net.setWeights(this.mt.model);
    const n = this.net.neurons;
    const R = NET_LAYOUT.neuronR;
    const v = (layer: 0 | 1 | 2, i: number, dx = 0, dy = 0, dz = 0) => neuronPos(layer, i).add(new THREE.Vector3(dx, dy, dz));
    const netPart = (id: string, objs: THREE.Object3D[], anchor: THREE.Vector3) => {
      const body = new THREE.Group();
      for (const o of objs) body.add(o);
      const h = this.addPart(id, body, anchor);
      g.add(h.wrapper);
      return h;
    };

    // 1 Datos: 24 esferas sobre la placa (azul clase 1, gris tinta clase 0).
    const datos = new THREE.Group();
    const sGeo = k.disposer.track(new THREE.SphereGeometry(DOT_R, 18, 12));
    const blue = k.toon(PALETTE.blue);
    const gray = k.toon(PALETTE.inkSoft);
    for (const p of this.mt.data) {
      const m = new THREE.Mesh(sGeo, p.label === 1 ? blue : gray);
      m.position.set(PLATE_X + (p.x1 * PLATE) / 2, NET_Y + (p.x2 * PLATE) / 2, PLATE_FRONT + DOT_R * 0.9);
      datos.add(m);
    }
    this.addPart('datos', datos, new THREE.Vector3(PLATE_X + PLATE * 0.36, NET_Y - PLATE * 0.28, PLATE_FRONT + DOT_R));

    // 2 Red: neuronas y tubos.
    netPart('red', [...n.flat(), ...this.net.tubes], v(1, 2, 0, -R * 1.2));

    // 3 Error en la salida: un aro naranja alrededor de la salida, tanto mayor cuanto mayor la pérdida.
    this.errRing = new THREE.Group();
    const ring = new THREE.Mesh(
      k.disposer.track(new THREE.TorusGeometry(R * 1.45, 0.0045, 6, 48)),
      k.disposer.track(new THREE.MeshBasicMaterial({ color: PALETTE.red })),
    );
    ring.userData.noInk = true;
    this.errRing.add(ring);
    this.errRing.position.copy(neuronPos(2, 0));
    this.errLabel = this.label('error', v(2, 0, 0, R * 2.6 + 0.04, 0.01));
    netPart('error', [this.errRing, this.errLabel.sprite], v(2, 0, 0, -R * 1.6));

    // 4 Gradientes: una flecha naranja por tubo que apunta hacia la entrada; su tamaño es la culpa del peso.
    const coneGeo = k.disposer.track(new THREE.ConeGeometry(0.013, 0.034, 12));
    const coneMat = k.disposer.track(k.toon(PALETTE.red).clone());
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const curves = this.net.curves();
    for (const c of curves) {
      const m = new THREE.Mesh(coneGeo, coneMat);
      c.getPoint(0.5, m.position);
      m.position.z += 0.006;
      c.getTangent(0.5, dir).negate();
      m.quaternion.setFromUnitVectors(up, dir);
      this.cones.push(m);
    }
    netPart('gradientes', this.cones, curves[2 * MLP_HIDDEN].getPoint(0.5).add(new THREE.Vector3(0, 0, 0.01)));

    // 5 Frontera de decisión: placa con la probabilidad de la red en cada punto (DataTexture 48×48).
    this.tex = k.disposer.track(new THREE.DataTexture(this.texData, GRID_N, GRID_N, THREE.RedFormat, THREE.UnsignedByteType));
    this.tex.magFilter = THREE.LinearFilter;
    this.tex.minFilter = THREE.LinearFilter;
    this.tex.generateMipmaps = false;
    this.tex.needsUpdate = true;
    const plateMat = k.disposer.track(
      new THREE.ShaderMaterial({
        clipping: true,
        uniforms: {
          uMap: { value: this.tex },
          uPaper: { value: new THREE.Color('#ffffff') },
          uBlue: { value: new THREE.Color(PALETTE.blue) },
          uGray: { value: new THREE.Color(PALETTE.inkSoft) },
          uInk: { value: new THREE.Color(PALETTE.ink) },
          uOpacity: { value: 1 },
        },
        vertexShader: PLATE_VS,
        fragmentShader: PLATE_FS,
      }),
    );
    const white = k.toon('#ffffff');
    const plate = new THREE.Mesh(k.disposer.track(new THREE.BoxGeometry(PLATE, PLATE, PLATE_D)), [white, white, white, white, plateMat, white]);
    plate.position.set(PLATE_X, NET_Y, PLATE_Z);
    const frontera = new THREE.Group();
    frontera.add(plate);
    this.addPart('frontera', frontera, new THREE.Vector3(PLATE_X - PLATE * 0.3, NET_Y + PLATE / 2, PLATE_FRONT));
    // Rótulos de los ejes de la placa.
    this.axisLabel('x₁', PLATE_X + PLATE / 2 - 0.03, NET_Y - PLATE / 2 - 0.03);
    this.axisLabel('x₂', PLATE_X - PLATE / 2 - 0.035, NET_Y + PLATE / 2 - 0.03);

    // Flujos: azules hacia adelante (entrada → salida) y naranja hacia atrás (salida → entrada),
    // sobre curvas invertidas construidas una sola vez.
    curves.forEach((curve, i) => {
      this.flows.add({ id: `f${i}`, curve, color: PALETTE.blue, phases: [0, 0.25, 0.5, 0.75], speed: 0.55, size: 0.015 });
      const pts = curve.points.map((p) => p.clone().setZ(p.z + 0.004)).reverse();
      const back = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      this.flows.add({ id: `b${i}`, curve: back, color: PALETTE.red, phases: [0.12, 0.45, 0.78], speed: 0.45, size: 0.016 });
    });

    this.sync(true);
  }

  // ---------- por cuadro ----------
  protected animate(dt: number): void {
    this.sync(false);
    this.pulse(dt);
  }

  /** Lleva tubos, flechas, aro y placa al estado del entrenador. */
  private sync(force: boolean): void {
    const t = this.mt;
    if (!force && t.rev === this.seenRev) return;
    const jumped = t.rev !== this.seenRev + 1;
    this.seenRev = t.rev;
    this.net.setWeights(t.model);
    this.pulsing = t.steps > 0 && !jumped;
    // Flechas naranja: tamaño ∝ |gradiente| de su peso.
    for (let i = 0; i < this.cones.length; i++) {
      const gw = i < 2 * MLP_HIDDEN ? t.grad.W1[i] : t.grad.W2[i - 2 * MLP_HIDDEN];
      this.cones[i].scale.setScalar(0.3 + 0.7 * Math.min(1, Math.abs(gw) / G_REF));
    }
    // Aro del error y su rótulo.
    this.errRing.scale.setScalar(0.8 + 0.9 * Math.min(1, t.loss));
    const lt = t.loss.toFixed(2);
    if (lt !== this.drawnLoss) {
      this.drawnLoss = lt;
      this.errLabel.value = lt;
      this.drawLabel(this.errLabel);
    }
    // Placa: cada 5 pasos, al reiniciar, al terminar y si se saltó (movimiento reducido).
    const end = t.done || t.steps >= t.maxSteps || this.trainState !== 'running';
    if (force || jumped || t.steps === 0 || end || t.steps - this.gridSteps >= GRID_EVERY) this.writeGrid();
  }

  private writeGrid(): void {
    decisionGrid(this.mt.model, GRID_N, this.gridBuf);
    const d = this.texData;
    for (let i = 0; i < d.length; i++) d[i] = Math.round(this.gridBuf[i] * 255);
    this.tex.needsUpdate = true;
    this.gridSteps = this.mt.steps;
  }

  /** «Actualizar»: los tubos laten en proporción a cuánto cambió su peso en el último paso. */
  private pulse(dt: number): void {
    const on = this.pulsing && this.trainState === 'running' && (this.mode === 'actualizar' || this.mode === 'todo');
    if (!on) {
      if (this.pulseT !== 0) {
        this.pulseT = 0;
        this.net.setWeights(this.mt.model);
      }
      return;
    }
    this.pulseT += dt;
    this.net.setWeights(this.mt.model);
    const tubes = this.net.tubes;
    const ch = this.mt.change;
    for (let i = 0; i < tubes.length; i++) {
      const k = Math.min(1, ch[i] / D_REF);
      const f = 1 + 0.9 * k * (0.5 + 0.5 * Math.sin(this.pulseT * 12 - i * 0.8));
      tubes[i].scale.x *= f;
      tubes[i].scale.z *= f;
    }
  }

  protected override extraFlows(): void {
    const fwd = this.mode === 'adelante' || this.mode === 'todo';
    const back = this.mode === 'atras' || this.mode === 'todo';
    const red = this.isPresent('red');
    const grads = this.isPresent('gradientes');
    const g = this.mt.grad;
    for (let i = 0; i < N_TUBES; i++) {
      this.flows.setActive(`f${i}`, fwd && red ? 1 : 0);
      const gw = i < 2 * MLP_HIDDEN ? g.W1[i] : g.W2[i - 2 * MLP_HIDDEN];
      this.flows.setActive(`b${i}`, back && red && grads ? 0.25 + 0.75 * Math.min(1, Math.abs(gw) / G_REF) : 0);
    }
  }

  // ---------- rótulos ----------
  private label(text: string, pos: THREE.Vector3): Label {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 128;
    const tex = this.kit.disposer.track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = this.kit.disposer.track(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.22, 0.088, 1);
    sprite.position.copy(pos);
    sprite.raycast = () => {};
    const l: Label = { canvas, tex, sprite, text, value: '' };
    void document.fonts?.load(`64px ${FONT_HAND}`).then(() => {
      if (!this.disposed) this.drawLabel(l);
    });
    return l;
  }

  /** «error = 0.42»: la palabra en tinta y el valor en el naranja de texto. */
  private drawLabel(l: Label): void {
    const g = l.canvas.getContext('2d');
    if (!g) return;
    const W = l.canvas.width;
    g.clearRect(0, 0, W, l.canvas.height);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = `56px ${FONT_HAND}`;
    const a = `${l.text} = `;
    const wa = g.measureText(a).width;
    const wb = g.measureText(l.value).width;
    let x = (W - wa - wb) / 2;
    g.fillStyle = PALETTE.ink;
    g.fillText(a, x, 64);
    x += wa;
    g.fillStyle = PALETTE.redText;
    g.fillText(l.value, x, 64);
    l.tex.needsUpdate = true;
  }

  private axisLabel(text: string, x: number, y: number): void {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const tex = this.kit.disposer.track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    const sprite = new THREE.Sprite(this.kit.disposer.track(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false })));
    sprite.scale.set(0.06, 0.06, 1);
    sprite.position.set(x, y, PLATE_FRONT + 0.01);
    sprite.raycast = () => {};
    this.model.add(sprite);
    const draw = () => {
      const g = canvas.getContext('2d');
      if (!g) return;
      g.clearRect(0, 0, 128, 128);
      g.textAlign = 'center';
      g.textBaseline = 'middle';
      g.fillStyle = PALETTE.ink;
      g.font = `72px ${FONT_HAND}`;
      g.fillText(text, 64, 64);
      tex.needsUpdate = true;
    };
    draw();
    void document.fonts?.load(`72px ${FONT_HAND}`).then(() => {
      if (!this.disposed) draw();
    });
  }

  override calloutDir(id: string): { x: number; y: number } | null {
    return CALLOUT_DIR[id] ?? null;
  }

  override dispose(): void {
    this.disposed = true;
    super.dispose();
  }
}
