// A-04 — Regresión logística: una superficie en S da la probabilidad de la clase azul y
// un umbral decide a partir de qué altura se aparta un dato. El umbral no cambia el
// entrenamiento; solo mueve la frontera y los errores.
import * as THREE from 'three';
import { FONT_HAND, PALETTE, prefersReducedMotion } from '../../config';
import type { Pt2 } from '../../ml/datasets';
import { twoBlobs } from '../../ml/datasets';
import { confusion, logLoss, logregStep, sigmoid, type LogReg } from '../../ml/logreg';
import { SceneBase } from '../SceneBase';
import type { Trainer } from '../training';

/** 30 ejemplos con dos datos cada uno: dos nubes que se tocan un poco. */
export const A04_DATA: readonly Pt2[] = twoBlobs(11, 30, 0.4, 0.25);
const LR = 1.0;
const MAX_STEPS = 200;
const DONE_DELTA = 1e-5;

/** Descenso del gradiente sobre la entropía cruzada, desde pesos en cero. */
export class LogRegTrainer implements Trainer {
  readonly framesPerStep = 4;
  readonly maxSteps = MAX_STEPS;
  /** El umbral no interviene en el entrenamiento: moverlo no borra lo aprendido. */
  readonly viewParam = true;
  model: LogReg = { w1: 0, w2: 0, b: 0 };
  /** Pesos antes del último paso (la escena interpola entre ambos). */
  prev: LogReg = { w1: 0, w2: 0, b: 0 };
  loss = 0;
  steps = 0;
  /** Cambia con cada paso o reinicio. */
  rev = 0;
  private delta = Infinity;

  constructor(
    /** Solo para la vista y el anuncio: no interviene en el entrenamiento. */
    public threshold: number,
    readonly data: readonly Pt2[] = A04_DATA,
  ) {
    this.reset();
  }

  reset(): void {
    this.model = { w1: 0, w2: 0, b: 0 };
    this.prev = { ...this.model };
    this.loss = logLoss(this.data as Pt2[], this.model);
    this.steps = 0;
    this.delta = Infinity;
    this.rev++;
  }

  step(): number {
    if (this.done || this.steps >= this.maxSteps) return this.loss;
    this.prev = this.model;
    this.model = logregStep(this.data as Pt2[], this.model, LR);
    const loss = logLoss(this.data as Pt2[], this.model);
    this.delta = Math.abs(this.loss - loss);
    this.loss = loss;
    this.steps++;
    this.rev++;
    return loss;
  }

  get done(): boolean {
    return this.delta < DONE_DELTA;
  }
}

/** «2 falsas alarmas, 0 casos perdidos» (aria-live). */
export function thresholdEffect(_t: number, c: { tp: number; tn: number; fp: number; fn: number }): string {
  const fp = c.fp === 1 ? '1 falsa alarma' : `${c.fp} falsas alarmas`;
  const fn = c.fn === 1 ? '1 caso perdido' : `${c.fn} casos perdidos`;
  return `${fp}, ${fn}`;
}

// ---------- escala del diorama ----------
const BASE_H = 0.035;
const S = 0.26; // unidades de escena por unidad de dato
const HALF = 1.1; // la malla cubre [−1.1, 1.1]² en unidades de dato
const R = 0.014; // radio de las esferas de datos
const Y0 = BASE_H + 2 * R + 0.008; // altura de p = 0 (la malla pasa justo sobre las esferas)
const H = 0.26; // altura de p = 1 sobre Y0
const GRID = 24;
const WALL_TOP = Y0 + H + 0.012;
const ARROW_PER_W = 0.02; // largo de la flecha por unidad de |w|
const ARROW_MAX = 0.17;
const ARROW_MIN = 0.012;
const FIT_SCALE = 0.62;
const SHIFT_BACK = 0.04;
const CALLOUT_DIR: Record<string, { x: number; y: number }> = {
  datos: { x: -1, y: 0.4 },
  superficie: { x: 0.6, y: -1 },
  frontera: { x: -0.4, y: -1 },
  errores: { x: 0.3, y: 1 },
  pesos: { x: 1, y: 0.2 },
};

const xOf = (x1: number) => x1 * S;
const zOf = (x2: number) => -x2 * S;

const SURFACE_VS = /* glsl */ `
  uniform float uY0, uH;
  varying vec3 vN;
  varying float vP;
  #include <clipping_planes_pars_vertex>
  void main() {
    vN = normalize(mat3(modelMatrix) * normal);
    vP = clamp((position.y - uY0) / uH, 0.0, 1.0);
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <clipping_planes_vertex>
  }`;
// Papel translúcido (se ven las esferas debajo), rayado en las laderas en sombra
// y una curva de nivel azul a la altura del umbral.
const SURFACE_FS = /* glsl */ `
  uniform vec3 uPaper, uHatch, uBlue, uLight;
  uniform float uSpacing, uWidth, uT, uAlpha;
  varying vec3 vN;
  varying float vP;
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
    float h = hatchLine(gl_FragCoord.x + gl_FragCoord.y) * (1.0 - smoothstep(0.80, 0.88, lam));
    vec3 c = mix(uPaper, uHatch, h);
    float a = mix(uAlpha, 0.85, h);
    float d = abs(vP - uT);
    float w = max(fwidth(vP), 1e-4);
    // Con la superficie plana (pesos en cero) no hay curva de nivel que dibujar.
    float line = (1.0 - smoothstep(w * 0.8, w * 1.8, d)) * step(1e-6, fwidth(vP));
    c = mix(c, uBlue, line);
    a = max(a, line * 0.95);
    gl_FragColor = vec4(c, a);
    #include <colorspace_fragment>
  }`;

export class A04 extends SceneBase {
  private lr!: LogRegTrainer;
  private surfGeo!: THREE.BufferGeometry;
  private surfPos!: Float32Array;
  private surfNor!: Float32Array;
  private surfMat!: THREE.ShaderMaterial;
  private wall!: THREE.Group;
  private wallPos!: Float32Array;
  private wallGeo!: THREE.BufferGeometry;
  private edgeGeo!: THREE.BufferGeometry;
  private levelGeo!: THREE.BufferGeometry;
  private arrow!: THREE.Group;
  private shaft!: THREE.Mesh;
  private head!: THREE.Mesh;
  private rings: THREE.Mesh[] = [];
  private curves: THREE.LineCurve3[] = [];
  private supAnchor!: THREE.Object3D;
  private wallAnchor!: THREE.Object3D;
  private errAnchor!: THREE.Object3D;
  private arrowAnchor!: THREE.Object3D;
  /** Modelo dibujado (interpolado entre el paso anterior y el actual). */
  private disp: LogReg = { w1: 0, w2: 0, b: 0 };
  private drawnT = NaN;
  private seenRev = -1;
  private seenSteps = -1;
  private frame = 0;
  private wallShown = false;
  private arrowShown = false;
  private errShown = false;
  private v = new THREE.Vector3();
  private up = new THREE.Vector3(0, 1, 0);
  private disposed = false;

  build(): void {
    const k = this.kit;
    this.fitScale = FIT_SCALE;
    this.model.position.z = -SHIFT_BACK;
    this.flows.points.position.z = -SHIFT_BACK; // las partículas viven en `root`, no en `model`
    this.lr = new LogRegTrainer(this.paramValue);
    this.trainer = this.lr;
    this.paramHooks = {
      format: (v) => v.toFixed(2),
      announce: (v) => thresholdEffect(v, confusion(this.lr.data as Pt2[], this.lr.model, v)),
      onChange: (v) => {
        this.lr.threshold = v;
      },
    };

    const span = 2 * HALF * S;
    this.model.add(k.contactShadow(span + 0.1, span + 0.1));
    this.addDecor(k.base(span + 0.1, span + 0.1));
    this.axes(span);

    // 1 Datos: esferas azules (clase 1) y grises (clase 0) sobre la base.
    const datos = new THREE.Group();
    const sGeo = k.disposer.track(new THREE.SphereGeometry(R, 20, 14));
    const blue = k.toon(PALETTE.blue);
    const gray = k.toon(PALETTE.inkSoft);
    let front = this.lr.data[0];
    for (const p of this.lr.data) {
      const m = new THREE.Mesh(sGeo, p.label === 1 ? blue : gray);
      m.position.set(xOf(p.x1), BASE_H + R, zOf(p.x2));
      datos.add(m);
      if (p.label === 0 && p.x1 - p.x2 < front.x1 - front.x2) front = p;
    }
    this.addPart('datos', datos, new THREE.Vector3(xOf(front.x1), BASE_H + R * 2, zOf(front.x2)));

    // 2 Superficie: malla de 24 × 24 que se actualiza en sitio en cada paso.
    const superficie = new THREE.Group();
    this.surfGeo = this.surfaceGeometry();
    this.surfMat = this.surfaceMaterial();
    const top = new THREE.Mesh(this.surfGeo, this.surfMat);
    top.renderOrder = 2;
    top.userData.noInk = true;
    top.userData.partId = 'superficie';
    // Líneas de la malla: comparten el búfer de posiciones con la superficie.
    const gridGeo = k.disposer.track(new THREE.BufferGeometry());
    gridGeo.setAttribute('position', this.surfGeo.getAttribute('position'));
    gridGeo.setIndex(this.gridIndex());
    const grid = new THREE.LineSegments(gridGeo, k.disposer.track(new THREE.LineBasicMaterial({ color: PALETTE.hatch, transparent: true, opacity: 0.55 })));
    grid.renderOrder = 3;
    grid.frustumCulled = false;
    grid.raycast = () => {};
    top.frustumCulled = false;
    superficie.add(top, grid);
    this.supAnchor = this.addPart('superficie', superficie, new THREE.Vector3(xOf(0.9), Y0 + H * 0.5, zOf(0.9))).anchor;

    // 3 Frontera: pared vertical donde p = umbral (cuatro vértices que se mueven en sitio).
    this.wall = new THREE.Group();
    this.wallPos = new Float32Array(12);
    this.wallGeo = k.disposer.track(new THREE.BufferGeometry());
    this.wallGeo.setAttribute('position', new THREE.BufferAttribute(this.wallPos, 3).setUsage(THREE.DynamicDrawUsage));
    this.wallGeo.setIndex([0, 1, 2, 0, 2, 3]);
    const wallMesh = new THREE.Mesh(
      this.wallGeo,
      k.disposer.track(new THREE.MeshBasicMaterial({ color: PALETTE.blueLight, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })),
    );
    wallMesh.renderOrder = 1;
    wallMesh.userData.noInk = true;
    wallMesh.userData.partId = 'frontera';
    wallMesh.frustumCulled = false;
    this.edgeGeo = k.disposer.track(new THREE.BufferGeometry());
    this.edgeGeo.setAttribute('position', new THREE.BufferAttribute(this.wallPos, 3));
    this.edgeGeo.setIndex([0, 1, 1, 2, 2, 3, 3, 0]);
    const edge = new THREE.LineSegments(this.edgeGeo, k.edgeMat);
    edge.frustumCulled = false;
    edge.raycast = () => {};
    this.levelGeo = k.disposer.track(new THREE.BufferGeometry());
    this.levelGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3).setUsage(THREE.DynamicDrawUsage));
    // Distancias para el trazo discontinuo, preasignadas: [0, largo del tramo].
    this.levelGeo.setAttribute('lineDistance', new THREE.BufferAttribute(new Float32Array(2), 1).setUsage(THREE.DynamicDrawUsage));
    const level = new THREE.Line(this.levelGeo, k.disposer.track(new THREE.LineDashedMaterial({ color: PALETTE.blue, dashSize: 0.012, gapSize: 0.008 })));
    level.frustumCulled = false;
    level.raycast = () => {};
    this.wall.add(wallMesh, edge, level);
    this.wallAnchor = this.addPart('frontera', this.wall, new THREE.Vector3()).anchor;

    // 4 Errores: un anillo naranja por dato, visible si está mal clasificado.
    const errores = new THREE.Group();
    const rGeo = k.disposer.track(new THREE.TorusGeometry(R * 1.9, 0.0035, 8, 28).rotateX(-Math.PI / 2));
    const rMat = k.disposer.track(new THREE.MeshBasicMaterial({ color: PALETTE.red }));
    for (const p of this.lr.data) {
      const m = new THREE.Mesh(rGeo, rMat);
      m.position.set(xOf(p.x1), BASE_H + 0.004, zOf(p.x2));
      m.userData.noInk = true;
      m.userData.partId = 'errores';
      m.visible = false;
      errores.add(m);
      this.rings.push(m);
    }
    this.errAnchor = this.addPart('errores', errores, new THREE.Vector3()).anchor;

    // 5 Pesos: flecha de tinta horizontal, perpendicular a la frontera, hacia donde p crece.
    this.arrow = new THREE.Group();
    const shaftGeo = new THREE.CylinderGeometry(0.0055, 0.0055, 1, 10);
    shaftGeo.translate(0, 0.5, 0);
    this.shaft = this.mesh(shaftGeo, PALETTE.ink);
    const headGeo = new THREE.ConeGeometry(0.014, 0.034, 14);
    headGeo.translate(0, 0.017, 0);
    this.head = this.mesh(headGeo, PALETTE.ink);
    // Sin pesos aún no hay flecha; el cilindro mide 1 sin escalar y agrandaría el encuadre.
    this.shaft.scale.y = 0.001;
    this.arrow.add(this.shaft, this.head);
    this.arrowAnchor = this.addPart('pesos', this.arrow, new THREE.Vector3(0, 0.05, 0)).anchor;

    // Partículas azules que suben de cada dato a su altura en la superficie.
    this.lr.data.forEach((p, i) => {
      const a = new THREE.Vector3(xOf(p.x1), BASE_H + 2 * R, zOf(p.x2));
      const c = new THREE.LineCurve3(a, a.clone().setY(Y0 + H * 0.5));
      this.curves.push(c);
      this.flows.add({ id: `alto-${i}`, curve: c, color: PALETTE.blue, phases: [0, 1 / 3, 2 / 3].map((u) => (u + i * 0.137) % 1), speed: 0.35, size: 0.011 });
    });

    this.sync(true);
  }

  // ---------- geometría ----------
  private surfaceGeometry(): THREE.BufferGeometry {
    const n = GRID + 1;
    this.surfPos = new Float32Array(n * n * 3);
    this.surfNor = new Float32Array(n * n * 3);
    const idx: number[] = [];
    for (let i = 0; i < GRID; i++)
      for (let j = 0; j < GRID; j++) {
        const a = i * n + j;
        const b = a + 1;
        const c = a + n;
        const d = c + 1;
        idx.push(a, b, c, b, d, c);
      }
    const g = this.kit.disposer.track(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(this.surfPos, 3).setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('normal', new THREE.BufferAttribute(this.surfNor, 3).setUsage(THREE.DynamicDrawUsage));
    g.setIndex(idx);
    return g;
  }

  /** Líneas de la malla: filas y columnas de la cuadrícula. */
  private gridIndex(): number[] {
    const n = GRID + 1;
    const idx: number[] = [];
    for (let i = 0; i < n; i += 2)
      for (let j = 0; j < GRID; j++) idx.push(i * n + j, i * n + j + 1, j * n + i, (j + 1) * n + i);
    return idx;
  }

  /** Recalcula alturas y normales de la malla con el modelo `m` (sin crear geometría). */
  private writeSurface(m: LogReg): void {
    const n = GRID + 1;
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        // i recorre x₂ (de adelante hacia el fondo) y j recorre x₁.
        const x1 = -HALF + (2 * HALF * j) / GRID;
        const x2 = -HALF + (2 * HALF * i) / GRID;
        const p = sigmoid(m.w1 * x1 + m.w2 * x2 + m.b);
        const o = (i * n + j) * 3;
        this.surfPos[o] = xOf(x1);
        this.surfPos[o + 1] = Y0 + H * p;
        this.surfPos[o + 2] = zOf(x2);
        const g = H * p * (1 - p);
        // y(x, z) con x = S·x₁ y z = −S·x₂: dy/dx = g·w₁/S, dy/dz = −g·w₂/S.
        const nx = -(g * m.w1) / S;
        const nz = (g * m.w2) / S;
        const len = Math.hypot(nx, 1, nz);
        this.surfNor[o] = nx / len;
        this.surfNor[o + 1] = 1 / len;
        this.surfNor[o + 2] = nz / len;
      }
    this.surfGeo.attributes.position.needsUpdate = true;
    this.surfGeo.attributes.normal.needsUpdate = true;
  }

  private surfaceMaterial(): THREE.ShaderMaterial {
    const dpr = this.ctx.dpr;
    return this.kit.disposer.track(
      new THREE.ShaderMaterial({
        clipping: true,
        transparent: true,
        depthWrite: false,
        side: THREE.DoubleSide,
        uniforms: {
          uY0: { value: Y0 },
          uH: { value: H },
          uT: { value: 0.5 },
          uAlpha: { value: 0.5 },
          uPaper: { value: new THREE.Color('#ffffff') },
          uHatch: { value: new THREE.Color(PALETTE.hatch) },
          uBlue: { value: new THREE.Color(PALETTE.blue) },
          uLight: { value: new THREE.Vector3(-0.45, 0.85, 0.3).normalize() },
          uSpacing: { value: 6 * dpr },
          uWidth: { value: 0.8 * dpr },
        },
        vertexShader: SURFACE_VS,
        fragmentShader: SURFACE_FS,
      }),
    );
  }

  /** Ejes en tinta sobre la base: x₁, x₂ y la probabilidad p (de 0 a 1). */
  private axes(span: number): void {
    const k = this.kit;
    const hs = span / 2;
    const e = hs + 0.03;
    const y = BASE_H + 0.002;
    const topY = Y0 + H;
    const pts = [-hs, y, e, hs, y, e, -e, y, hs, -e, y, -hs, -e - 0.012, Y0, e, -e + 0.012, Y0, e, -e - 0.012, topY, e, -e + 0.012, topY, e];
    // Poste de p en tinta: es malla (no línea) para que el encuadre cuente la altura de la superficie.
    const post = this.mesh(new THREE.CylinderGeometry(0.0028, 0.0028, topY + 0.03 - y, 8), PALETTE.ink);
    post.position.set(-e, (y + topY + 0.03) / 2, e);
    post.raycast = () => {};
    this.addDecor(post);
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
    cone(-e, topY + 0.042, e, 0, 0);
    this.label('x', '1', hs + 0.01, y + 0.03, e + 0.03);
    this.label('x', '2', -e - 0.03, y + 0.03, -hs + 0.01);
    // A la derecha del poste (a la izquierda se cortaban en móvil); «p = 1» va por encima de la punta
    // de flecha del poste, fuera de la superficie, para que no quede sobre la malla.
    this.label('p = 1', '', -e + 0.065, topY + 0.085, e + 0.02);
    this.label('p = 0', '', -e + 0.065, Y0 + 0.01, e + 0.03);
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
    for (let i = 0; i < this.curves.length; i++) this.flows.setActive(`alto-${i}`, 1);
  }

  protected animate(_dt: number): void {
    this.sync(false);
  }

  /** Lleva superficie, frontera, anillos, flecha y partículas al estado del entrenador. */
  private sync(force: boolean): void {
    const t = this.lr;
    const travel = Math.max(1, Math.round(t.framesPerStep * 0.75));
    let moving = false;
    if (force || t.rev !== this.seenRev) {
      // Un paso nuevo se interpola; un reinicio o un salto (movimiento reducido) se muestra de golpe.
      const oneStep = !force && t.rev === this.seenRev + 1 && t.steps === this.seenSteps + 1 && !prefersReducedMotion();
      this.seenRev = t.rev;
      this.seenSteps = t.steps;
      this.frame = oneStep ? 0 : travel;
      moving = true;
    } else if (this.frame < travel) {
      this.frame++;
      moving = true;
    }
    const thr = t.threshold;
    if (!moving && thr === this.drawnT) return;
    this.drawnT = thr;
    const s = Math.min(1, this.frame / travel);
    const e = 1 - (1 - s) ** 3;
    const a = t.prev;
    const b = t.model;
    const m = this.disp;
    m.w1 = a.w1 + (b.w1 - a.w1) * e;
    m.w2 = a.w2 + (b.w2 - a.w2) * e;
    m.b = a.b + (b.b - a.b) * e;

    if (moving) this.writeSurface(m);
    this.surfMat.uniforms.uT.value = thr;
    this.supAnchor.position.y = Y0 + H * sigmoid(m.w1 * 0.9 + m.w2 * 0.9 + m.b) + 0.01;

    // Columnas de partículas: de cada dato a su altura en la superficie.
    const data = t.data;
    for (let i = 0; i < data.length; i++) {
      const p = data[i];
      this.curves[i].v2.y = Y0 + H * sigmoid(m.w1 * p.x1 + m.w2 * p.x2 + m.b);
    }

    // Anillos: datos mal clasificados con el umbral actual (según lo que se ve).
    let firstErr = -1;
    for (let i = 0; i < data.length; i++) {
      const p = data[i];
      const pred = sigmoid(m.w1 * p.x1 + m.w2 * p.x2 + m.b) >= thr ? 1 : 0;
      const wrong = pred !== p.label;
      this.rings[i].visible = wrong;
      if (wrong && (firstErr < 0 || p.x2 < data[firstErr].x2)) firstErr = i;
    }
    this.errShown = firstErr >= 0;
    if (this.errShown) this.errAnchor.position.copy(this.rings[firstErr].position).setY(BASE_H + 0.01);

    this.writeWall(m, thr);
  }

  /** Pared de la frontera, línea del umbral y flecha de los pesos. */
  private writeWall(m: LogReg, thr: number): void {
    const wn = Math.hypot(m.w1, m.w2);
    // Recta w·x = L dentro del cuadrado [−HALF, HALF]² (Liang–Barsky).
    let shown = wn > 1e-3;
    let t0 = -Infinity;
    let t1 = Infinity;
    let px = 0;
    let py = 0;
    const dx = -m.w2 / (wn || 1);
    const dy = m.w1 / (wn || 1);
    if (shown) {
      const L = Math.log(thr / (1 - thr)) - m.b;
      px = (L * m.w1) / (wn * wn);
      py = (L * m.w2) / (wn * wn);
      // Recorte por eje sin cierres: nada se asigna por cuadro.
      for (let k = 0; k < 2; k++) {
        const p = k === 0 ? px : py;
        const d = k === 0 ? dx : dy;
        if (Math.abs(d) < 1e-9) {
          if (Math.abs(p) > HALF) shown = false;
          continue;
        }
        const ta = (-HALF - p) / d;
        const tb = (HALF - p) / d;
        t0 = Math.max(t0, Math.min(ta, tb));
        t1 = Math.min(t1, Math.max(ta, tb));
      }
      if (!(t1 - t0 > 1e-3)) shown = false;
    }
    this.wallShown = shown;
    this.wall.visible = shown;
    if (shown) {
      const ax = px + dx * t0;
      const ay = py + dy * t0;
      const bx = px + dx * t1;
      const by = py + dy * t1;
      const w = this.wallPos;
      w[0] = xOf(ax); w[1] = BASE_H; w[2] = zOf(ay);
      w[3] = xOf(bx); w[4] = BASE_H; w[5] = zOf(by);
      w[6] = xOf(bx); w[7] = WALL_TOP; w[8] = zOf(by);
      w[9] = xOf(ax); w[10] = WALL_TOP; w[11] = zOf(ay);
      this.wallGeo.attributes.position.needsUpdate = true;
      this.edgeGeo.attributes.position.needsUpdate = true;
      const yl = Y0 + H * thr;
      const lv = this.levelGeo.attributes.position as THREE.BufferAttribute;
      lv.setXYZ(0, w[0], yl, w[2]);
      lv.setXYZ(1, w[3], yl, w[5]);
      lv.needsUpdate = true;
      const ld = this.levelGeo.attributes.lineDistance as THREE.BufferAttribute;
      ld.setX(1, Math.hypot(w[3] - w[0], w[5] - w[2]));
      ld.needsUpdate = true;
      // Ancla de la llamada en el borde superior, hacia el extremo del fondo.
      const far = ay > by ? 0.3 : 0.7;
      this.wallAnchor.position.set(w[0] + (w[3] - w[0]) * far, WALL_TOP, w[2] + (w[5] - w[2]) * far);
    }

    // Flecha: en el centro de la pared, a la altura del umbral, hacia donde p crece.
    const len = Math.min(ARROW_MAX, ARROW_PER_W * wn);
    this.arrowShown = shown && len >= ARROW_MIN;
    this.arrow.visible = this.arrowShown;
    if (this.arrowShown) {
      const cx = px + dx * (t0 + t1) * 0.5;
      const cy = py + dy * (t0 + t1) * 0.5;
      this.arrow.position.set(xOf(cx), Y0 + H * thr, zOf(cy));
      this.v.set(m.w1, 0, -m.w2).normalize();
      this.arrow.quaternion.setFromUnitVectors(this.up, this.v);
      const Lg = Math.max(len, 0.04);
      this.shaft.scale.y = Math.max(Lg - 0.034, 0.001);
      this.head.position.y = Lg - 0.034;
      this.arrowAnchor.position.y = Lg * 0.6;
    }
  }

  override calloutDir(id: string): { x: number; y: number } | null {
    return CALLOUT_DIR[id] ?? null;
  }
  override calloutShown(id: string): boolean {
    if (id === 'frontera') return this.wallShown;
    if (id === 'pesos') return this.arrowShown;
    if (id === 'errores') return this.errShown;
    return true;
  }

  override dispose(): void {
    this.disposed = true;
    super.dispose();
  }
}
