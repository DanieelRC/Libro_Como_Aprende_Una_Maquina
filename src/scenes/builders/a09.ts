// A-09 — La neurona y la red: una red 2-3-1 con pesos fijos. Al mover x₁, las neuronas se
// encienden según su activación y las partículas recorren los tubos de izquierda a derecha.
// Los modos son vistas: «Una neurona» deja en fantasma todo menos las entradas, la neurona
// oculta de arriba y sus dos pesos.
import * as THREE from 'three';
import gsap from 'gsap';
import { FONT_HAND, PALETTE, prefersReducedMotion } from '../../config';
import { A09_NET, MLP_HIDDEN, mlpForward, type Forward, type Mlp } from '../../ml/mlp';
import { SceneBase } from '../SceneBase';
import { NET_LAYOUT, buildNetView, neuronPos, type NetView } from '../parts/network';

/** x₂ queda fijo: solo se mueve x₁. */
export const A09_X2 = 0.3;

/** A09_NET sin sesgo: b1 y b2 valen 0 y los pesos son los mismos. Se crea una sola vez. */
const A09_NET_NO_BIAS: Mlp = { W1: A09_NET.W1, b1: new Float64Array(MLP_HIDDEN), W2: A09_NET.W2, b2: 0 };

/** La red de la escena, con o sin sesgo. */
export function a09Net(noBias: boolean): Mlp {
  return noBias ? A09_NET_NO_BIAS : A09_NET;
}

/**
 * Efecto para aria-live: «la salida es 0.88». La barra ya antepone el control y su valor
 * («Valor de la entrada x₁ 0.50»), como en A-02 y A-03.
 */
export function a09Announce(out: number): string {
  return `la salida es ${out.toFixed(2)}`;
}

// ---------- diorama ----------
const BASE_W = 0.9;
const BASE_D = 0.34;
const BASE_H = 0.035;
const BOARD_Z = -0.07;
const BOARD_H = 0.56;
/** Altura del centro de la red sobre la mesa. */
const NET_Y = BASE_H + BOARD_H / 2;
/** La red flota un poco por delante del tablero. */
const NET_Z = 0.02;
// Más chica que A-02: así la página queda a la vista y el pie, la escala temporal y la
// instrucción impresos debajo de la figura asoman junto al panel de controles.
const FIT_SCALE = 0.5;
/** Corrimiento hacia el fondo de la página (como A-03) para despejar el pie de figura. */
const SHIFT_BACK = 0.1;
/** Neurona oculta que se muestra sola en el modo «Una neurona». */
const FOCUS = 0;
/** Tubos de la neurona FOCUS (fila de W1). */
const FOCUS_TUBES = [2 * FOCUS, 2 * FOCUS + 1];
const GHOST_OPACITY = 0.13;
const RING_R = NET_LAYOUT.neuronR * 1.32;

const CALLOUT_DIR: Record<string, { x: number; y: number }> = {
  entradas: { x: -1, y: 0.15 },
  pesos: { x: -0.25, y: 1 },
  neurona: { x: 0.25, y: -1 },
  'capa-oculta': { x: 0.35, y: 1 },
  salida: { x: 1, y: 0.35 },
  sesgo: { x: 1, y: -0.55 },
};

interface Label {
  canvas: HTMLCanvasElement;
  tex: THREE.CanvasTexture;
  sprite: THREE.Sprite;
  text: string;
  sub: string;
  value: string;
  align: CanvasTextAlign;
}

export class A09 extends SceneBase {
  private net!: NetView;
  private x1 = 0.5;
  private fwd: Forward = mlpForward(A09_NET, 0.5, A09_X2);
  private rings: THREE.Mesh[] = [];
  private glyphs: THREE.Line[] = [];
  private labels: Label[] = [];
  private outLabel!: Label;
  private x1Label!: Label;
  /** Objetos que se atenúan en el modo «Una neurona», con su opacidad actual. */
  private ghostable: THREE.Object3D[] = [];
  private ghostState = { t: 0 };
  private disposed = false;

  build(): void {
    const k = this.kit;
    this.fitScale = FIT_SCALE;
    this.model.position.z = -SHIFT_BACK;
    this.x1 = this.paramValue;
    this.paramHooks = {
      format: (v) => v.toFixed(2),
      announce: (v) => a09Announce(mlpForward(this.netNow(), v, A09_X2, this.fwd).out),
      onChange: (v) => {
        this.x1 = v;
        this.refresh();
      },
    };

    // Diorama: base blanca con lados rayados y un tablero de fondo, como A-02.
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

    // Red compartida (parts/network.ts): neuronas y tubos, construidos una sola vez.
    this.net = buildNetView(k, k.disposer);
    const g = this.net.group;
    g.position.set(0, NET_Y, NET_Z);
    this.model.add(g);
    // Las partículas viven en `root`: se colocan en el mismo sitio que la red.
    this.flows.points.position.copy(g.position).add(this.model.position);
    this.net.setWeights(A09_NET);

    const n = this.net.neurons;
    const R = NET_LAYOUT.neuronR;
    const v = (layer: 0 | 1 | 2, i: number, dx = 0, dy = 0, dz = 0) => neuronPos(layer, i).add(new THREE.Vector3(dx, dy, dz));

    // Sesgo: un aro alrededor de cada neurona oculta y de la salida; grosor ∝ |b|, color por signo.
    // Los sesgos de A-09 son fijos: cada aro se construye una vez con su grosor.
    const biasOf = (j: number) => (j < MLP_HIDDEN ? A09_NET.b1[j] : A09_NET.b2);
    const hosts = [n[1][0], n[1][1], n[1][2], n[2][0]];
    hosts.forEach((host, j) => {
      const b = biasOf(j);
      const tube = 0.0035 + 0.0055 * Math.min(Math.abs(b) / 0.5, 1);
      const mat = k.disposer.track(k.toon(b >= 0 ? PALETTE.blue : PALETTE.inkSoft).clone());
      const ring = new THREE.Mesh(k.disposer.track(new THREE.TorusGeometry(RING_R, tube, 4, 44)), mat);
      ring.position.copy(host.position);
      ring.rotation.x = Math.PI / 2 - 0.35; // casi horizontal, inclinado hacia el lector
      this.rings.push(ring);
    });

    // Activación: una curva en S en tinta delante de cada neurona oculta y de la salida.
    const sGeo = k.disposer.track(new THREE.BufferGeometry());
    const sPts: number[] = [];
    for (let i = 0; i <= 24; i++) {
      const u = -1 + (2 * i) / 24;
      sPts.push(u * R * 0.62, Math.tanh(u * 2.6) * R * 0.42, 0);
    }
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sPts, 3));
    const sMat = k.disposer.track(new THREE.LineBasicMaterial({ color: PALETTE.ink, transparent: true }));
    for (const host of hosts) {
      // Un poco por encima del ecuador, para que el aro del sesgo no la tape.
      const s = new THREE.Line(sGeo, sMat);
      s.position.set(0, R * 0.36, R * 1.0);
      s.raycast = () => {};
      s.userData.noInk = true;
      host.add(s);
      this.glyphs.push(s);
    }

    // Piezas. Cada cuerpo queda dentro del grupo de la red (mismas coordenadas que network.ts).
    const part = (id: string, objs: THREE.Object3D[], anchor: THREE.Vector3) => {
      const body = new THREE.Group();
      for (const o of objs) body.add(o);
      const h = this.addPart(id, body, anchor);
      g.add(h.wrapper);
      return h;
    };
    // 1 Entradas
    part('entradas', [n[0][0], n[0][1]], v(0, 0, -R * 1.1, 0));
    // 2 Pesos: la llamada en el tubo x₂ → oculta de abajo (lejos de la neurona de arriba).
    const mid = this.net.curves()[2 * 2 + 1].getPoint(0.4);
    part('pesos', this.net.tubes, mid);
    // 3 Neurona (suma + activación): la oculta de arriba.
    part('neurona', [n[1][FOCUS]], v(1, FOCUS, 0, R * 1.15));
    // 4 Capa oculta: las otras dos neuronas ocultas.
    part('capa-oculta', [n[1][1], n[1][2]], v(1, 2, 0, -R * 1.15));
    // 5 Salida
    part('salida', [n[2][0]], v(2, 0, R * 1.1, 0));
    // 6 Sesgo (retirable): los cuatro aros.
    part('sesgo', this.rings, v(1, FOCUS, RING_R * 0.9, 0, RING_R * 0.35));

    // Rótulos manuscritos: x₁ encima de su esfera, x₂ debajo y la salida encima de la suya.
    this.x1Label = this.label('x', '1', v(0, 0, 0, R * 1.3 + 0.03, 0.01), 'center');
    const x2Label = this.label('x', '2', v(0, 1, 0, -R * 1.3 - 0.03, 0.01), 'center');
    x2Label.value = A09_X2.toFixed(2);
    this.drawLabel(x2Label);
    this.outLabel = this.label('', '', v(2, 0, 0, R * 1.3 + 0.045, 0.01), 'center');

    // Partículas azules: un flujo por tubo, de las entradas a la salida.
    this.net.curves().forEach((curve, i) => {
      this.flows.add({
        id: `w${i}`,
        curve,
        color: PALETTE.blue,
        phases: Array.from({ length: 6 }, (_, p) => p / 6),
        speed: i < 2 * MLP_HIDDEN ? 0.55 : 0.5,
        size: 0.017,
      });
    });

    // En «Una neurona» se atenúa todo lo que no es de esa neurona.
    const keepTubes = new Set(FOCUS_TUBES);
    this.ghostable = [
      n[1][1],
      n[1][2],
      n[2][0],
      ...this.net.tubes.filter((_, i) => !keepTubes.has(i)),
      ...this.rings.filter((_, j) => j !== FOCUS),
      this.outLabel.sprite,
    ];

    this.refresh();
    this.onMode(this.mode, false);
  }

  /** Red vigente: sin sesgo si se retiró la pieza. */
  private netNow(): Mlp {
    return a09Net(this.isRemoved('sesgo'));
  }

  /** Recalcula la propagación y lleva neuronas y rótulos al nuevo estado. */
  private refresh(): void {
    mlpForward(this.netNow(), this.x1, A09_X2, this.fwd);
    this.net.setActivations(this.fwd, this.x1, A09_X2);
    this.x1Label.value = this.x1.toFixed(2);
    this.drawLabel(this.x1Label);
    this.outLabel.value = this.fwd.out.toFixed(2);
    this.drawLabel(this.outLabel);
  }

  protected override onRemoved(id: string): void {
    if (id === 'sesgo') this.refresh();
  }

  protected override onMode(mode: string, animate: boolean): void {
    const target = mode === 'neurona' ? 1 : 0;
    gsap.killTweensOf(this.ghostState);
    if (!animate || prefersReducedMotion()) {
      this.ghostState.t = target;
      this.applyGhost();
      return;
    }
    gsap.to(this.ghostState, { t: target, duration: 0.5, ease: 'power2.inOut', onUpdate: () => this.applyGhost() });
  }

  /** Fantasma: material translúcido y sin contorno de tinta. */
  private applyGhost(): void {
    const t = this.ghostState.t;
    const opacity = 1 - (1 - GHOST_OPACITY) * t;
    for (const o of this.ghostable) {
      const mat = (o as THREE.Mesh | THREE.Sprite).material as THREE.Material;
      const transparent = opacity < 1 || o instanceof THREE.Sprite;
      // Pasar de opaco a translúcido cambia el programa del material (define OPAQUE).
      if (mat.transparent !== transparent) mat.needsUpdate = true;
      mat.transparent = transparent;
      mat.opacity = opacity;
      mat.depthWrite = opacity >= 1 && !(o instanceof THREE.Sprite);
      for (const c of o.children) {
        if (c.userData.hull || c instanceof THREE.LineSegments) c.visible = t < 0.5;
        if (c instanceof THREE.Line && !(c instanceof THREE.LineSegments)) c.visible = t < 0.5;
      }
    }
  }

  // ---------- rótulos ----------
  private label(text: string, sub: string, pos: THREE.Vector3, align: CanvasTextAlign): Label {
    const canvas = document.createElement('canvas');
    canvas.width = 320;
    canvas.height = 128;
    const tex = this.kit.disposer.track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = this.kit.disposer.track(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(0.15, 0.06, 1);
    // El punto de apoyo del sprite sigue la alineación: el texto nunca invade la neurona.
    sprite.center.set(align === 'right' ? 1 : align === 'left' ? 0 : 0.5, 0.5);
    sprite.position.copy(pos);
    sprite.raycast = () => {};
    this.net.group.add(sprite);
    const l: Label = { canvas, tex, sprite, text, sub, value: '', align };
    this.labels.push(l);
    this.drawLabel(l);
    void document.fonts?.load(`64px ${FONT_HAND}`).then(() => {
      if (!this.disposed) for (const x of this.labels) this.drawLabel(x);
    });
    return l;
  }

  private drawLabel(l: Label): void {
    const g = l.canvas.getContext('2d');
    if (!g) return;
    const W = l.canvas.width;
    g.clearRect(0, 0, W, l.canvas.height);
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    const big = `64px ${FONT_HAND}`;
    const small = `40px ${FONT_HAND}`;
    const eq = l.text ? ' = ' : '';
    g.font = big;
    const wText = g.measureText(l.text).width;
    const wEq = g.measureText(eq).width;
    const wVal = g.measureText(l.value).width;
    g.font = small;
    const wSub = l.sub ? g.measureText(l.sub).width + 2 : 0;
    const total = wText + wSub + wEq + wVal;
    let x = l.align === 'right' ? W - total - 4 : l.align === 'left' ? 4 : (W - total) / 2;
    g.fillStyle = PALETTE.ink;
    g.font = big;
    g.fillText(l.text, x, 60);
    x += wText;
    if (l.sub) {
      g.font = small;
      g.fillText(l.sub, x + 2, 80);
      x += wSub;
    }
    g.font = big;
    g.fillText(eq, x, 60);
    x += wEq;
    // El valor va en azul: es el dato que cambia.
    g.fillStyle = PALETTE.blue;
    g.fillText(l.value, x, 60);
    l.tex.needsUpdate = true;
  }

  // ---------- por cuadro ----------
  protected animate(_dt: number): void {}

  protected override extraFlows(): void {
    const focus = this.mode === 'neurona';
    const tubes = this.net.tubes;
    for (let i = 0; i < tubes.length; i++) {
      const on = !this.isPresent('pesos') ? 0 : focus && !FOCUS_TUBES.includes(i) ? 0 : 1;
      this.flows.setActive(`w${i}`, on);
    }
  }

  override calloutDir(id: string): { x: number; y: number } | null {
    return CALLOUT_DIR[id] ?? null;
  }

  /** En «Una neurona» se ocultan las llamadas de las piezas en fantasma. */
  override calloutShown(id: string): boolean {
    return this.mode !== 'neurona' || (id !== 'capa-oculta' && id !== 'salida');
  }

  override dispose(): void {
    this.disposed = true;
    gsap.killTweensOf(this.ghostState);
    super.dispose();
  }
}
