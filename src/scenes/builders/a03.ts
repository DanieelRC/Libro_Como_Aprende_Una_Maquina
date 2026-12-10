// A-03 — Descenso del gradiente: una bola baja paso a paso por la superficie del error
// E(w1, w2) de dos pesos. La tasa de aprendizaje decide si llega al fondo, tarda o se sale.
import * as THREE from 'three';
import { FONT_HAND, PALETTE, prefersReducedMotion } from '../../config';
import { BOWL_A03, bowlLoss, bowlStep, type Bowl } from '../../ml/gd';
import { SceneBase, type Trainer } from '../SceneBase';

/** Pesos de partida de la bola. */
export const A03_START = { w1: -0.8, w2: 0.9 } as const;
/**
 * Ventana de pesos que se dibuja: cuadrada y centrada en el mínimo (0.6, −0.4), con
 * espacio para ver unos tres saltos de un paso grande antes de que la bola se salga.
 */
export const A03_W1: readonly [number, number] = [-1.6, 2.8];
export const A03_W2: readonly [number, number] = [-2.6, 1.8];
export const DIVERGED_MSG = 'Paso grande: la bola se salió del valle';
const DONE_LOSS = 1e-3;
const MAX_STEPS = 80;

/** Descenso del gradiente sobre el tazón; guarda el recorrido para dibujar el rastro. */
export class BowlTrainer implements Trainer {
  readonly framesPerStep = 10;
  readonly maxSteps = MAX_STEPS;
  w1 = 0;
  w2 = 0;
  loss = 0;
  diverged = false;
  steps = 0;
  /** Cambia con cada paso o reinicio: la escena sabe así si hay algo nuevo que dibujar. */
  rev = 0;
  /** (w1, w2) tras cada paso; path[0..1] es el inicio. */
  readonly path = new Float64Array((MAX_STEPS + 1) * 2);

  constructor(
    public lr: number,
    readonly bowl: Bowl = BOWL_A03,
    private start: { w1: number; w2: number } = A03_START,
    private win1: readonly [number, number] = A03_W1,
    private win2: readonly [number, number] = A03_W2,
  ) {
    this.reset();
  }

  reset(): void {
    this.w1 = this.start.w1;
    this.w2 = this.start.w2;
    this.loss = bowlLoss(this.bowl, this.w1, this.w2);
    this.diverged = false;
    this.steps = 0;
    this.rev++;
    this.path[0] = this.w1;
    this.path[1] = this.w2;
  }

  /**
   * Un paso. Salir de la ventana dibujada cuenta como divergencia en esta escena: la bola
   * se queda en el borde, donde el tramo cruza la ventana, y la pérdida es la de ese punto.
   */
  step(): number {
    if (this.done || this.steps >= this.maxSteps) return this.loss;
    const r = bowlStep(this.bowl, this.w1, this.w2, this.lr);
    let n1 = r.w1;
    let n2 = r.w2;
    let loss = r.loss;
    let diverged = r.diverged;
    const t = exitFraction(this.w1, this.w2, n1, n2, this.win1, this.win2);
    if (t < 1) {
      n1 = this.w1 + (n1 - this.w1) * t;
      n2 = this.w2 + (n2 - this.w2) * t;
      loss = bowlLoss(this.bowl, n1, n2);
      diverged = true;
    }
    this.w1 = n1;
    this.w2 = n2;
    this.loss = loss;
    this.diverged = diverged;
    this.steps++;
    this.rev++;
    this.path[this.steps * 2] = n1;
    this.path[this.steps * 2 + 1] = n2;
    return loss;
  }

  get done(): boolean {
    return this.diverged || this.loss < DONE_LOSS;
  }

  get outcome(): string | null {
    return this.diverged ? DIVERGED_MSG : null;
  }
}

/**
 * Fracción t ∈ [0, 1] del tramo (a → b) en la que sale de la ventana; 1 si b queda dentro.
 * `a` está dentro (o en el borde) de la ventana.
 */
export function exitFraction(
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  win1: readonly [number, number],
  win2: readonly [number, number],
): number {
  let t = 1;
  const cut = (a: number, b: number, lo: number, hi: number) => {
    if (b > hi) t = Math.min(t, (hi - a) / (b - a));
    else if (b < lo) t = Math.min(t, (lo - a) / (b - a));
  };
  cut(a1, b1, win1[0], win1[1]);
  cut(a2, b2, win2[0], win2[1]);
  return Number.isFinite(t) ? Math.min(1, Math.max(0, t)) : 0;
}

/** Efecto de una tasa en palabras (aria-live). */
export function rateEffect(v: number, bowl: Bowl = BOWL_A03): string {
  const f1 = 1 - 2 * bowl.a * v;
  const f2 = 1 - 2 * bowl.b * v;
  if (Math.max(Math.abs(f1), Math.abs(f2)) >= 1) return 'cada paso se pasa del valle y la bola se aleja del fondo';
  if (f1 < 0 || f2 < 0) {
    // Cada paso multiplica la distancia al mínimo por f en cada eje: error tras los 80 pasos.
    const d1 = A03_START.w1 - bowl.c1;
    const d2 = A03_START.w2 - bowl.c2;
    const n = 2 * MAX_STEPS;
    const end = bowl.a * d1 * d1 * f1 ** n + bowl.b * d2 * d2 * f2 ** n;
    // Cerca de 1 el rebote apenas se amortigua (a 0.83 el error sigue ≈ 0.57 tras 80 pasos).
    if (end >= DONE_LOSS) return 'la bola rebota de lado a lado y tarda mucho en llegar al fondo';
    return 'la bola rebota de una ladera a otra, pero llega al fondo';
  }
  if (v < 0.1) return 'la bola baja muy despacio';
  return 'la bola baja sin pasarse';
}

// ---------- escala del diorama ----------
const BASE_H = 0.035;
const S = 0.18; // unidades de escena por unidad de peso
const CW1 = (A03_W1[0] + A03_W1[1]) / 2;
const CW2 = (A03_W2[0] + A03_W2[1]) / 2;
const Y0 = BASE_H + 0.04; // altura del fondo del valle (deja ver la cara rayada)
// Altura por unidad de error. Error máximo en la ventana ≈ 8.2 (esquinas); el borde delantero
// (w₁ = −1.6) solo llega a ≈ 2.4, así que no tapa el fondo del valle desde la cámara de 30°.
const K = 0.032;
const BALL_R = 0.032;
const LIFT = 0.006; // el rastro flota sobre la superficie
const GRID = 72;
const SUB = 8; // subdivisiones de cada tramo del rastro para seguir la curvatura
const ARROW_MAX = 0.24;
/** Largo mínimo dibujado: más corta, la punta queda dentro de la bola. */
const ARROW_DRAW_MIN = 0.05;
/** Por debajo de este paso (o al llegar al fondo) la flecha desaparece: ya casi no hay paso. */
const ARROW_MIN = 0.006;
const MAX_POINTS = 81;
const FIT_SCALE = 0.5;
/** Corrimiento hacia el fondo de la página para que el borde delantero quede sobre la figura. */
const SHIFT_BACK = 0.1;
/** Direcciones de pantalla (y hacia abajo) de las llamadas que se amontonarían en la bola. */
const CALLOUT_DIR: Record<string, { x: number; y: number }> = {
  bola: { x: 1, y: 0.1 },
  gradiente: { x: -1, y: -0.15 },
  valle: { x: 0, y: -1 },
  rastro: { x: 0.1, y: -1 },
};

// w₂ va a lo ancho (la dirección empinada: un paso grande salta de lado a lado, a la vista)
// y w₁ hacia el fondo.
const xOf = (w2: number) => (w2 - CW2) * S;
const zOf = (w1: number) => -(w1 - CW1) * S;
const w2Of = (x: number) => x / S + CW2;
const w1Of = (z: number) => -z / S + CW1;

const SURFACE_VS = /* glsl */ `
  uniform float uY0, uK;
  varying vec3 vN;
  varying float vE;
  #include <clipping_planes_pars_vertex>
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vE = max((position.y - uY0) / uK, 0.0);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
// Papel blanco, rayado diagonal en las laderas en sombra (cruzado en las más oscuras)
// y curvas de nivel en tinta a error = (i/3)².
const SURFACE_FS = /* glsl */ `
  uniform vec3 uPaper, uHatch, uInk, uLight;
  uniform float uSpacing, uWidth, uFreq;
  varying vec3 vN;
  varying float vE;
  #include <clipping_planes_pars_fragment>
  float hatchLine(float d) {
    float m = mod(d, uSpacing);
    return 1.0 - smoothstep(uWidth * 0.5, uWidth * 0.5 + 1.0, abs(m - uSpacing * 0.5));
  }
  void main() {
    #include <clipping_planes_fragment>
    vec3 n = normalize(vN);
    if (!gl_FrontFacing) n = -n;
    float lam = dot(n, uLight);
    float h1 = hatchLine(gl_FragCoord.x + gl_FragCoord.y) * (1.0 - smoothstep(0.80, 0.86, lam));
    float h2 = hatchLine(gl_FragCoord.x - gl_FragCoord.y) * (1.0 - smoothstep(0.62, 0.68, lam));
    vec3 c = mix(uPaper, uHatch, max(h1, h2 * 0.85));
    float q = sqrt(vE) * uFreq;
    float f = fract(q);
    float d = min(f, 1.0 - f);
    float w = max(fwidth(q), 1e-4);
    float line = (1.0 - smoothstep(w * 0.55, w * 1.55, d)) * step(0.5, q);
    c = mix(c, uInk, line * 0.9);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }`;

export class A03 extends SceneBase {
  private gd!: BowlTrainer;
  private ball!: THREE.Group;
  private arrow!: THREE.Group;
  private shaft!: THREE.Mesh;
  private head!: THREE.Mesh;
  private arrowAnchor!: THREE.Object3D;
  private exitRing!: THREE.Mesh;
  private trailLine!: THREE.Line;
  private trailPos!: Float32Array;
  private dots!: THREE.InstancedMesh;
  private flowCurve!: THREE.CatmullRomCurve3;
  private flowPool: THREE.Vector3[] = [];
  /** Último estado dibujado y cuadros desde el último paso (interpolación de la bola). */
  private seenRev = -1;
  private seenSteps = -1;
  private frame = 0;
  private trailCount = 0;
  // temporales (sin asignaciones por cuadro)
  private v = new THREE.Vector3();
  private n = new THREE.Vector3();
  private dir = new THREE.Vector3(1, 0, 0);
  private up = new THREE.Vector3(0, 1, 0);
  private m4 = new THREE.Matrix4();
  private disp = { w1: 0, w2: 0 };
  private arrowShown = true;
  private disposed = false;

  build(): void {
    const k = this.kit;
    // Más chica que el resto: así la base cabe en el recuadro de la figura y no tapa
    // el pie, la escala temporal ni la instrucción impresos debajo.
    this.fitScale = FIT_SCALE;
    this.model.position.z = -SHIFT_BACK;
    this.flows.points.position.z = -SHIFT_BACK; // las partículas viven en `root`, no en `model`
    this.gd = new BowlTrainer(this.paramValue);
    this.trainer = this.gd;
    this.paramHooks = {
      format: (v) => v.toFixed(2),
      announce: (v) => rateEffect(v),
      onChange: (v) => {
        this.gd.lr = v;
      },
    };

    const span = (A03_W1[1] - A03_W1[0]) * S;
    this.model.add(k.contactShadow(span + 0.12, span + 0.12));
    this.addDecor(k.base(span + 0.12, span + 0.12));
    this.axes(span);

    // 1 Superficie del error: tazón con rayado y curvas de nivel, sobre un bloque de caras rayadas.
    const surface = new THREE.Group();
    const top = new THREE.Mesh(k.disposer.track(this.surfaceGeometry(span)), this.surfaceMaterial());
    surface.add(top, new THREE.Mesh(k.disposer.track(this.wallGeometry(span)), k.hatch));
    // Llamada en la ladera del fondo a la izquierda: lejos del camino de la bola y del
    // borde derecho por donde sale con un paso grande.
    const aw1 = 2.0;
    const aw2 = -1.9;
    this.addPart('superficie', surface, new THREE.Vector3(xOf(aw2), this.h(aw1, aw2) + 0.01, zOf(aw1)));

    // 2 Bola: los pesos actuales.
    this.ball = new THREE.Group();
    this.ball.add(this.mesh(new THREE.SphereGeometry(BALL_R, 32, 20), PALETTE.blue));
    // Aro naranja bajo la bola cuando se sale del valle (solo si diverge).
    this.exitRing = new THREE.Mesh(
      k.disposer.track(new THREE.TorusGeometry(BALL_R * 1.7, 0.004, 8, 32).rotateX(-Math.PI / 2)),
      k.disposer.track(new THREE.MeshBasicMaterial({ color: PALETTE.red })),
    );
    this.exitRing.position.y = -BALL_R * 0.8;
    this.exitRing.userData.noInk = true;
    this.exitRing.raycast = () => {};
    this.exitRing.visible = false;
    this.ball.add(this.exitRing);
    this.addPart('bola', this.ball, new THREE.Vector3(0, BALL_R * 0.9, 0));

    // 3 Gradiente: flecha naranja tangente a la superficie, del largo del próximo paso.
    this.arrow = new THREE.Group();
    const shaftGeo = new THREE.CylinderGeometry(0.0075, 0.0075, 1, 12);
    shaftGeo.translate(0, 0.5, 0);
    this.shaft = this.mesh(shaftGeo, PALETTE.red);
    const headGeo = new THREE.ConeGeometry(0.019, 0.045, 16);
    headGeo.translate(0, 0.0225, 0);
    this.head = this.mesh(headGeo, PALETTE.red);
    this.arrow.add(this.shaft, this.head);
    this.arrowAnchor = this.addPart('gradiente', this.arrow, new THREE.Vector3(0, 0.1, 0)).anchor;

    // 4 Mínimo: estaca con banderín y aro en el fondo del valle.
    const c = this.gd.bowl;
    const valley = new THREE.Group();
    const stake = this.mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.095, 8));
    stake.position.y = 0.0475;
    const flag = new THREE.Shape();
    flag.moveTo(0, 0);
    flag.lineTo(0.045, -0.013);
    flag.lineTo(0, -0.026);
    flag.closePath();
    const flagGeo = new THREE.ExtrudeGeometry(flag, { depth: 0.004, bevelEnabled: false });
    flagGeo.translate(0.002, 0.093, -0.002);
    const ring = this.mesh(new THREE.TorusGeometry(0.034, 0.0035, 8, 40).rotateX(-Math.PI / 2));
    ring.position.y = 0.003;
    valley.add(stake, this.mesh(flagGeo, PALETTE.blueLight), ring);
    valley.position.set(xOf(c.c2), Y0, zOf(c.c1));
    this.addPart('valle', valley, new THREE.Vector3(0.03, 0.085, 0));

    // 5 Rastro: línea azul y un punto de tinta por cada paso.
    const trail = new THREE.Group();
    this.trailPos = new Float32Array(((MAX_POINTS - 1) * SUB + 2) * 3);
    const lineGeo = k.disposer.track(new THREE.BufferGeometry());
    lineGeo.setAttribute('position', new THREE.BufferAttribute(this.trailPos, 3).setUsage(THREE.DynamicDrawUsage));
    lineGeo.setDrawRange(0, 0);
    this.trailLine = new THREE.Line(
      lineGeo,
      k.disposer.track(new THREE.LineBasicMaterial({ color: PALETTE.blue, transparent: true, opacity: 0.9 })),
    );
    this.trailLine.frustumCulled = false;
    this.trailLine.raycast = () => {};
    this.dots = new THREE.InstancedMesh(k.disposer.track(new THREE.SphereGeometry(0.009, 10, 6)), k.toon(PALETTE.ink), MAX_POINTS);
    this.dots.count = 0;
    this.dots.frustumCulled = false;
    this.dots.userData.noInk = true;
    trail.add(this.trailLine, this.dots);
    // Llamada en el primer punto del rastro (el inicio); sale hacia arriba, lejos de la bola.
    this.addPart('rastro', trail, this.surfacePoint(A03_START.w1, A03_START.w2, LIFT, new THREE.Vector3()));
    this.dots.userData.partId = 'rastro'; // pieza tocable aunque no lleve contorno

    // Partículas azules a lo largo del rastro (curva que se rehace en cada paso).
    for (let i = 0; i < MAX_POINTS; i++) this.flowPool.push(new THREE.Vector3());
    this.flowCurve = new THREE.CatmullRomCurve3([this.flowPool[0], this.flowPool[1]], false, 'centripetal');
    this.flows.add({ id: 'pasos', curve: this.flowCurve, color: PALETTE.blue, phases: Array.from({ length: 28 }, (_, i) => i / 28), speed: 0.22, size: 0.014 });

    this.sync(true);
  }

  // ---------- geometría ----------
  /** Error y altura en la superficie. */
  private h(w1: number, w2: number): number {
    return Y0 + K * bowlLoss(this.gd.bowl, w1, w2);
  }

  /** Punto (con normal opcional) sobre la superficie, desplazado `lift` a lo largo de la normal. */
  private surfacePoint(w1: number, w2: number, lift: number, out: THREE.Vector3, normal = this.n): THREE.Vector3 {
    const b = this.gd.bowl;
    const dydx = (K * 2 * b.b * (w2 - b.c2)) / S;
    const dydz = (-K * 2 * b.a * (w1 - b.c1)) / S;
    normal.set(-dydx, 1, -dydz).normalize();
    return out.set(xOf(w2), this.h(w1, w2), zOf(w1)).addScaledVector(normal, lift);
  }

  /**
   * Salvaguarda: el entrenador ya se detiene en el borde de la ventana, pero cualquier punto
   * de fuera se dibuja en el borde, a lo largo de la recta desde el mínimo.
   */
  private clampDisplay(w1: number, w2: number): { w1: number; w2: number } {
    const b = this.gd.bowl;
    const t = exitFraction(b.c1, b.c2, w1, w2, A03_W1, A03_W2);
    this.disp.w1 = b.c1 + (w1 - b.c1) * t;
    this.disp.w2 = b.c2 + (w2 - b.c2) * t;
    return this.disp;
  }

  private surfaceGeometry(span: number): THREE.BufferGeometry {
    const n = GRID + 1;
    const pos = new Float32Array(n * n * 3);
    const nor = new Float32Array(n * n * 3);
    const idx: number[] = [];
    const p = new THREE.Vector3();
    const nn = new THREE.Vector3();
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const x = -span / 2 + (i / GRID) * span;
        const z = -span / 2 + (j / GRID) * span;
        this.surfacePoint(w1Of(z), w2Of(x), 0, p, nn);
        p.toArray(pos, (i * n + j) * 3);
        nn.toArray(nor, (i * n + j) * 3);
      }
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++) {
        const a = i * n + j;
        const b = a + 1;
        const c = a + n;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  /** Cuatro caras verticales del bloque, del borde de la superficie a la base (normales hacia fuera). */
  private wallGeometry(span: number): THREE.BufferGeometry {
    const pos: number[] = [];
    const nor: number[] = [];
    const idx: number[] = [];
    const hs = span / 2;
    // Cada cara se recorre de modo que (dirección × arriba) = normal: triángulos en sentido antihorario vistos desde fuera.
    const sides: { from: [number, number]; to: [number, number]; n: [number, number, number] }[] = [
      { from: [-hs, hs], to: [hs, hs], n: [0, 0, 1] },
      { from: [hs, -hs], to: [-hs, -hs], n: [0, 0, -1] },
      { from: [hs, hs], to: [hs, -hs], n: [1, 0, 0] },
      { from: [-hs, -hs], to: [-hs, hs], n: [-1, 0, 0] },
    ];
    for (const s of sides) {
      const base = pos.length / 3;
      for (let i = 0; i <= GRID; i++) {
        const u = i / GRID;
        const x = s.from[0] + (s.to[0] - s.from[0]) * u;
        const z = s.from[1] + (s.to[1] - s.from[1]) * u;
        pos.push(x, BASE_H, z, x, this.h(w1Of(z), w2Of(x)), z);
        nor.push(...s.n, ...s.n);
      }
      for (let i = 0; i < GRID; i++) {
        const b0 = base + i * 2;
        const t0 = b0 + 1;
        const b1 = b0 + 2;
        const t1 = b0 + 3;
        idx.push(b0, b1, t0, t0, b1, t1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }

  private surfaceMaterial(): THREE.ShaderMaterial {
    const dpr = this.ctx.dpr;
    return this.kit.disposer.track(
      new THREE.ShaderMaterial({
        clipping: true,
        uniforms: {
          uY0: { value: Y0 },
          uK: { value: K },
          uPaper: { value: new THREE.Color('#ffffff') },
          uHatch: { value: new THREE.Color(PALETTE.hatch) },
          uInk: { value: new THREE.Color(PALETTE.ink) },
          uLight: { value: new THREE.Vector3(-0.45, 0.85, 0.3).normalize() },
          uSpacing: { value: 6 * dpr },
          uWidth: { value: 0.8 * dpr },
          uFreq: { value: 3 },
        },
        vertexShader: SURFACE_VS,
        fragmentShader: SURFACE_FS,
      }),
    );
  }

  /** Ejes en tinta sobre la base con rótulos manuscritos: w₁, w₂ y error. */
  private axes(span: number): void {
    const k = this.kit;
    const hs = span / 2;
    const e = hs + 0.03;
    const y = BASE_H + 0.002;
    const topY = Y0 + K * bowlLoss(this.gd.bowl, A03_W1[0], A03_W2[1]) + 0.03;
    const pts = [-hs, y, e, hs, y, e, -e, y, hs, -e, y, -hs, -e, y, e, -e, topY, e];
    const g = k.disposer.track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    const lines = new THREE.LineSegments(g, k.edgeMat);
    lines.raycast = () => {};
    this.model.add(lines);
    const cone = (x: number, yy: number, z: number, rx: number, rz: number) => {
      const m = this.mesh(new THREE.ConeGeometry(0.008, 0.024, 10), PALETTE.ink);
      m.position.set(x, yy, z);
      m.rotation.set(rx, 0, rz);
      m.userData.noInk = true;
      m.raycast = () => {};
      this.model.add(m);
    };
    cone(hs + 0.012, y, e, 0, -Math.PI / 2);
    cone(-e, y, -hs - 0.012, -Math.PI / 2, 0);
    cone(-e, topY + 0.012, e, 0, 0);
    this.label('w', '2', hs + 0.01, y + 0.03, e + 0.03);
    this.label('w', '1', -e - 0.03, y + 0.03, -hs + 0.01);
    this.label('error', '', -e - 0.05, topY + 0.03, e);
  }

  private label(text: string, sub: string, x: number, y: number, z: number): void {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const tex = this.kit.disposer.track(new THREE.CanvasTexture(canvas));
    tex.colorSpace = THREE.SRGBColorSpace;
    const mat = this.kit.disposer.track(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    const s = new THREE.Sprite(mat);
    s.scale.set(0.12, 0.06, 1);
    s.position.set(x, y, z);
    s.raycast = () => {};
    this.model.add(s);
    const l = { canvas, tex, text, sub };
    this.drawLabel(l);
    void document.fonts?.load(`72px ${FONT_HAND}`).then(() => {
      if (!this.disposed) this.drawLabel(l);
    });
  }

  private drawLabel(l: { canvas: HTMLCanvasElement; tex: THREE.CanvasTexture; text: string; sub: string }): void {
    const g = l.canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, l.canvas.width, l.canvas.height);
    g.fillStyle = PALETTE.ink;
    g.textBaseline = 'middle';
    g.textAlign = 'left';
    g.font = `72px ${FONT_HAND}`;
    const w = g.measureText(l.text).width;
    g.font = `44px ${FONT_HAND}`;
    const ws = l.sub ? g.measureText(l.sub).width : 0;
    const x0 = (l.canvas.width - w - ws) / 2;
    g.font = `72px ${FONT_HAND}`;
    g.fillText(l.text, x0, 60);
    if (l.sub) {
      g.font = `44px ${FONT_HAND}`;
      g.fillText(l.sub, x0 + w + 2, 82);
    }
    l.tex.needsUpdate = true;
  }

  // ---------- estado por cuadro ----------
  protected override extraFlows(): void {
    const on = this.trailCount >= 1 && !this.isRemoved('rastro') ? 1 : 0;
    this.flows.setActive('pasos', on);
  }

  protected animate(_dt: number): void {
    this.sync(false);
  }

  /** Lleva bola, flecha, rastro y partículas al estado del entrenador. */
  private sync(force: boolean): void {
    const t = this.gd;
    // La bola recorre el paso en los primeros cuadros y espera al siguiente: así llega
    // a su sitio casi a la vez que la gráfica anota la pérdida de ese paso.
    const travel = Math.max(1, Math.round(t.framesPerStep * 0.6));
    let moving = false;
    if (force || t.rev !== this.seenRev) {
      // Un paso nuevo se interpola; un reinicio o un salto (movimiento reducido) se muestra de golpe.
      const oneStep = !force && t.rev === this.seenRev + 1 && t.steps === this.seenSteps + 1 && !prefersReducedMotion();
      this.seenRev = t.rev;
      this.seenSteps = t.steps;
      this.frame = oneStep ? 0 : travel;
      this.rebuildTrail();
      moving = true;
    } else if (this.frame < travel) {
      this.frame++;
      moving = true;
    }
    const s = Math.min(1, this.frame / travel);
    const e = 1 - (1 - s) ** 3;
    const i = t.steps;
    const p0x = t.path[Math.max(0, i - 1) * 2];
    const p0y = t.path[Math.max(0, i - 1) * 2 + 1];
    const w1 = p0x + (t.path[i * 2] - p0x) * e;
    const w2 = p0y + (t.path[i * 2 + 1] - p0y) * e;
    const d = this.clampDisplay(w1, w2);
    const dw1 = d.w1;
    const dw2 = d.w2;
    this.surfacePoint(dw1, dw2, BALL_R, this.ball.position);

    // Tramo en curso del rastro: del último punto hasta la bola.
    if (moving) this.writeSegment(i - 1, p0x, p0y, w1, w2, i > 0);

    // Flecha: el paso −η·∇E de los pesos reales, apoyado en el plano tangente donde se dibuja la bola.
    const b = t.bowl;
    const s1 = -t.lr * 2 * b.a * (w1 - b.c1);
    const s2 = -t.lr * 2 * b.b * (w2 - b.c2);
    const slope = 2 * b.a * (dw1 - b.c1) * s1 + 2 * b.b * (dw2 - b.c2) * s2;
    this.v.set(s2 * S, K * slope, -s1 * S);
    const len = this.v.length();
    if (Number.isFinite(len) && len > 1e-6) this.dir.copy(this.v).divideScalar(len);
    const step = Number.isFinite(len) ? len : ARROW_MAX;
    // Su largo es el paso: si el paso es casi nulo o la bola ya llegó al fondo, no hay flecha.
    this.arrowShown = step >= ARROW_MIN && !(t.done && !t.diverged);
    this.arrow.visible = this.arrowShown;
    const Lg = Math.min(Math.max(step, ARROW_DRAW_MIN), ARROW_MAX);
    this.arrow.position.copy(this.ball.position).addScaledVector(this.dir, BALL_R * 0.85);
    this.arrow.quaternion.setFromUnitVectors(this.up, this.dir);
    this.shaft.scale.y = Math.max(Lg - 0.045, 0.001);
    this.head.position.y = Lg - 0.045;
    this.arrowAnchor.position.y = Lg * 0.55;

    // Aro de salida: la bola se quedó en el borde.
    const out = t.diverged && s >= 1;
    this.exitRing.visible = out;
    if (out) this.exitRing.scale.setScalar(1 + 0.12 * Math.sin(this.time * 5));
  }

  /** Puntos y línea de los pasos ya completos (0..steps−1) y la curva de las partículas. Solo al cambiar de paso. */
  private rebuildTrail(): void {
    const t = this.gd;
    const n = t.steps; // puntos anteriores a la posición actual
    this.trailCount = n;
    for (let i = 0; i < n; i++) {
      const d = this.clampDisplay(t.path[i * 2], t.path[i * 2 + 1]);
      this.surfacePoint(d.w1, d.w2, LIFT, this.v);
      this.m4.makeTranslation(this.v.x, this.v.y, this.v.z);
      this.dots.setMatrixAt(i, this.m4);
    }
    this.dots.count = n;
    this.dots.instanceMatrix.needsUpdate = true;
    this.dots.boundingSphere = null;
    for (let i = 0; i + 1 < n; i++) this.writeSegment(i, t.path[i * 2], t.path[i * 2 + 1], t.path[i * 2 + 2], t.path[i * 2 + 3], true);
    this.trailLine.geometry.setDrawRange(0, n > 0 ? (n - 1) * SUB + 1 : 0);

    // Curva de partículas: todos los puntos, incluida la posición final del paso.
    const pts = this.flowCurve.points;
    pts.length = 0;
    for (let i = 0; i <= n; i++) {
      const d = this.clampDisplay(t.path[i * 2], t.path[i * 2 + 1]);
      pts.push(this.surfacePoint(d.w1, d.w2, LIFT * 2, this.flowPool[i]));
    }
    if (pts.length < 2) pts.push(this.flowPool[1].copy(pts[0]).setY(pts[0].y + 0.001));
    this.flowCurve.updateArcLengths();
  }

  /** Escribe el tramo i (de a a b, en pesos) siguiendo la superficie; `extend` alarga el dibujo hasta él. */
  private writeSegment(i: number, a1: number, a2: number, b1: number, b2: number, extend: boolean): void {
    if (i < 0 || !extend) return;
    for (let k = 0; k <= SUB; k++) {
      const u = k / SUB;
      const d = this.clampDisplay(a1 + (b1 - a1) * u, a2 + (b2 - a2) * u);
      this.surfacePoint(d.w1, d.w2, LIFT, this.v);
      this.v.toArray(this.trailPos, (i * SUB + k) * 3);
    }
    const geo = this.trailLine.geometry;
    geo.attributes.position.needsUpdate = true;
    if (i === this.trailCount - 1) geo.setDrawRange(0, (i + 1) * SUB + 1);
  }

  /** Bola, flecha, rastro y mínimo quedan juntos: cada llamada sale hacia un lado distinto. */
  override calloutDir(id: string): { x: number; y: number } | null {
    return CALLOUT_DIR[id] ?? null;
  }
  override calloutShown(id: string): boolean {
    return id !== 'gradiente' || this.arrowShown;
  }

  override dispose(): void {
    this.disposed = true;
    this.dots.dispose(); // libera el búfer de matrices de instancia (RNF-04)
    super.dispose();
  }
}
