// A-01 — Aprender de ejemplos: frutas sobre una regla graduada (más a la derecha, más color).
// Una placa vertical marca la línea de corte: la de una regla escrita a mano (0.4) o la que
// el modelo aprende de los primeros k ejemplos. Los aciertos se miden con 200 frutas de prueba.
import * as THREE from 'three';
import gsap from 'gsap';
import { PALETTE, prefersReducedMotion } from '../../config';
import { FLOW_COLORS, FlowParticles } from '../../flow/FlowParticles';
import { labeled1D, type Pt1 } from '../../ml/datasets';
import { rng } from '../../ml/rng';
import { accuracy1D, fitThreshold } from '../../ml/threshold';
import { SceneBase } from '../SceneBase';
import { at, cyl, group } from '../parts/primitives';

const TRAIN = labeled1D(5, 40, 0.55, 0.1);
const TEST = labeled1D(99, 200, 0.55, 0.1);
/** Línea de corte de la regla escrita a mano. */
export const HAND_T = 0.4;

/** Umbral aprendido con los primeros k ejemplos y aciertos de ambos umbrales con los datos de prueba. */
export function a01State(k: number): { learned: number; hand: number; accLearned: number; accHand: number } {
  const n = Math.max(1, Math.min(TRAIN.length, Math.round(k)));
  const learned = fitThreshold(TRAIN.slice(0, n));
  return { learned, hand: HAND_T, accLearned: accuracy1D(TEST, learned), accHand: accuracy1D(TEST, HAND_T) };
}

/** «el modelo acierta 87 %; la regla escrita, 74 %» */
export function a01Effect(k: number): string {
  const s = a01State(k);
  return `el modelo acierta ${Math.round(s.accLearned * 100)} %; la regla escrita, ${Math.round(s.accHand * 100)} %`;
}

// ---------- medidas del diorama ----------
const BASE_W = 0.9;
const BASE_D = 0.42;
const BASE_H = 0.035;
const X0 = -0.36;
const SX = 0.72;
const X = (x: number): number => X0 + x * SX;
const RULER_H = 0.014;
const RULER_D = 0.06;
const RULER_Z = -0.04;
const RULER_TOP = BASE_H + RULER_H;
const DOT_R = 0.0135;
/** Ancho de cada columna de esferas (en unidades de x). */
const BIN = 0.04;
const TEST_R = 0.0062;
const TEST_Z0 = 0.045;
const TEST_Z1 = 0.185;
const RAIL_Z = -0.165;
const RAIL_H = 0.022;
const PLATE_H = 0.12;
const CUT_Z0 = RULER_Z - RULER_D / 2 - 0.01;
const CUT_Z1 = TEST_Z1 + 0.015;
const CUT_H = 0.15;
const RULE_Z = -0.11;
const RULE_Y = 0.17;
const FIT_SCALE = 0.78;
const CALLOUT_DIR: Record<string, { x: number; y: number }> = {
  datos: { x: -1, y: -0.6 },
  regla: { x: -1, y: -0.3 },
  modelo: { x: 1, y: -0.6 },
  prediccion: { x: 0.6, y: 1 },
  'regla-umbral': { x: 0.5, y: -1 },
};

const clampT = (t: number): number => Math.min(1.02, Math.max(-0.02, t));

export class A01 extends SceneBase {
  private k = 0;
  private state = a01State(1);
  private dots: THREE.Mesh[] = [];
  /** Altura de cada esfera de entrenamiento en su columna (se apilan en orden de llegada). */
  private dotY: number[] = [];
  private cutBar!: THREE.Group;
  private cutPlate!: THREE.Mesh;
  private slider!: THREE.Group;
  private rings!: THREE.InstancedMesh;
  private flowCurve!: THREE.CatmullRomCurve3;
  /** Posiciones mostradas (persiguen a su objetivo con gsap). */
  private shown = { cut: HAND_T, model: HAND_T };
  private m4 = new THREE.Matrix4();

  build(): void {
    const k = this.kit;
    this.fitScale = FIT_SCALE;
    this.model.add(k.contactShadow(BASE_W, BASE_D));
    this.addDecor(k.base(BASE_W, BASE_D, BASE_H));
    this.ruler();
    this.stackPositions(TRAIN);

    // 1 Datos: una esfera por ejemplo de entrenamiento, apiladas en columnas sobre la regla.
    const dotGeo = k.disposer.track(new THREE.SphereGeometry(DOT_R, 18, 12));
    const datos = new THREE.Group();
    for (let i = 0; i < TRAIN.length; i++) {
      const m = new THREE.Mesh(dotGeo, k.toon(TRAIN[i].label === 1 ? PALETTE.blue : PALETTE.inkSoft));
      m.position.set(X(TRAIN[i].x), this.dotY[i], RULER_Z);
      m.visible = false;
      this.dots.push(m);
      datos.add(m);
    }
    this.addPart('datos', datos);

    // 2 Regla escrita a mano: tarjeta de papel en una estaca, con su renglón garabateado, en x = 0.4.
    const card = this.mesh(new THREE.BoxGeometry(0.1, 0.062, 0.004));
    card.position.set(0, RULE_Y, 0);
    const scrib = (w: number, y: number, xo = 0) => {
      const s = this.mesh(cyl(0.0018, w, 'x', 6), PALETTE.ink);
      s.position.set(xo, RULE_Y + y, 0.0035);
      s.userData.noInk = true;
      return s;
    };
    const stake = this.mesh(cyl(0.003, RULE_Y - 0.031 - BASE_H, 'y', 8), PALETTE.inkSoft);
    stake.position.y = BASE_H + (RULE_Y - 0.031 - BASE_H) / 2;
    const notch = this.mesh(new THREE.ConeGeometry(0.008, 0.02, 12).rotateX(Math.PI), PALETTE.inkSoft);
    notch.position.set(0, RULER_TOP + 0.012, RULER_Z - RULER_D / 2 + 0.006 - RULE_Z);
    const regla = group(card, stake, notch, scrib(0.07, 0.016, -0.005), scrib(0.06, 0, 0.004), scrib(0.045, -0.016, -0.012));
    regla.position.set(X(HAND_T), 0, RULE_Z);
    this.addPart('regla', regla, new THREE.Vector3(-0.05, RULE_Y + 0.02, 0));

    // 3 Modelo aprendido: riel al fondo con una placa azul que se coloca en el umbral aprendido.
    const railLen = SX + 0.06;
    const rail = new THREE.Mesh(k.disposer.track(new THREE.BoxGeometry(railLen, RAIL_H, 0.03)), [
      k.hatch,
      k.hatch,
      k.toon('#ffffff'),
      k.hatch,
      k.hatch,
      k.hatch,
    ]);
    rail.position.set(X(0.5), BASE_H + RAIL_H / 2, RAIL_Z);
    const plate = this.mesh(new THREE.BoxGeometry(0.05, PLATE_H, 0.012), PALETTE.blue);
    plate.position.y = BASE_H + RAIL_H + PLATE_H / 2;
    const pointer = this.mesh(new THREE.ConeGeometry(0.01, 0.022, 12).rotateX(Math.PI), PALETTE.blue);
    pointer.position.set(0, BASE_H + RAIL_H + 0.011, 0.024);
    this.slider = group(plate, pointer);
    this.slider.position.z = RAIL_Z;
    const modelo = group(rail, this.slider);
    this.addPart('modelo', modelo, new THREE.Vector3(0, BASE_H + RAIL_H + PLATE_H, RAIL_Z));

    // 4 Predicción: 200 frutas de prueba en una franja delante; anillo naranja si el corte se equivoca.
    const pred = new THREE.Group();
    // Profundidad de cada fruta en la franja: solo reparte las esferas, con semilla fija.
    const zr = rng(11);
    this.testZ = TEST.map(() => TEST_Z0 + zr() * (TEST_Z1 - TEST_Z0));
    const testGeo = k.disposer.track(new THREE.SphereGeometry(TEST_R, 10, 8));
    const hullGeo = k.disposer.track(new THREE.SphereGeometry(TEST_R * 1.28, 10, 8));
    const hullMat = k.disposer.track(new THREE.MeshBasicMaterial({ color: PALETTE.ink, side: THREE.BackSide }));
    const ones = TEST.filter((p) => p.label === 1).length;
    const blue = new THREE.InstancedMesh(testGeo, k.toon(PALETTE.blue), ones);
    const gray = new THREE.InstancedMesh(testGeo, k.toon(PALETTE.inkSoft), TEST.length - ones);
    const hulls = new THREE.InstancedMesh(hullGeo, hullMat, TEST.length);
    let ib = 0;
    let ig = 0;
    for (let i = 0; i < TEST.length; i++) {
      const p = TEST[i];
      this.m4.makeTranslation(X(p.x), BASE_H + TEST_R, this.testZ[i]);
      if (p.label === 1) blue.setMatrixAt(ib++, this.m4);
      else gray.setMatrixAt(ig++, this.m4);
      hulls.setMatrixAt(i, this.m4);
    }
    this.rings = new THREE.InstancedMesh(
      k.disposer.track(new THREE.TorusGeometry(TEST_R * 2.1, 0.0016, 6, 20).rotateX(-Math.PI / 2)),
      k.disposer.track(new THREE.MeshBasicMaterial({ color: PALETTE.red })),
      TEST.length,
    );
    this.rings.count = 0;
    for (const m of [blue, gray, hulls, this.rings]) {
      m.userData.noInk = true;
      m.frustumCulled = false;
      pred.add(m);
    }
    hulls.raycast = () => {};
    this.rings.raycast = () => {};
    this.addPart('prediccion', pred, new THREE.Vector3(X(0.88), BASE_H + TEST_R * 2, TEST_Z1 - 0.02));
    blue.userData.partId = gray.userData.partId = 'prediccion'; // tocables aunque no lleven contorno
    this.testMeshes = [blue, gray, hulls];

    // 5 Línea de corte: placa vertical que cruza la regla y la franja de prueba.
    const len = CUT_Z1 - CUT_Z0;
    this.cutPlate = this.mesh(new THREE.BoxGeometry(0.006, CUT_H, len), PALETTE.blueLight);
    this.cutPlate.position.set(0, BASE_H + CUT_H / 2, (CUT_Z0 + CUT_Z1) / 2);
    const flag = this.mesh(new THREE.BoxGeometry(0.004, 0.026, 0.05), PALETTE.blue);
    flag.position.set(0, BASE_H + CUT_H - 0.013, CUT_Z0 + 0.025);
    this.cutBar = group(this.cutPlate, flag);
    this.addPart('regla-umbral', this.cutBar, new THREE.Vector3(0, BASE_H + CUT_H, CUT_Z0 + 0.05));

    // Flujo «aprender»: de los ejemplos a la placa del modelo (curva que se rehace al cambiar k).
    this.flowCurve = new THREE.CatmullRomCurve3(
      [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()],
      false,
      'centripetal',
    );
    for (const f of this.def.flows) {
      this.flows.add({
        id: f.id,
        curve: this.flowCurve,
        color: FLOW_COLORS[f.color],
        phases: FlowParticles.evenPhases(f.count ?? 16),
        speed: f.speed ?? 0.35,
        size: 0.016,
      });
    }

    this.paramHooks = {
      format: (v) => String(Math.round(v)),
      announce: (v) => a01Effect(v),
      onChange: (v) => this.setExamples(v, true),
    };
    this.setExamples(this.paramValue, false);
    this.onMode(this.mode, false);
  }

  private testZ: number[] = [];
  private testMeshes: THREE.InstancedMesh[] = [];

  /** Regla graduada: cara blanca, lados rayados y marcas cada 0.1 (más largas en 0, 0.5 y 1). */
  private ruler(): void {
    const k = this.kit;
    const w = SX + 0.05;
    const r = new THREE.Mesh(k.disposer.track(new THREE.BoxGeometry(w, RULER_H, RULER_D)), [
      k.hatch,
      k.hatch,
      k.toon('#ffffff'),
      k.hatch,
      k.hatch,
      k.hatch,
    ]);
    r.position.set(X(0.5), BASE_H + RULER_H / 2, RULER_Z);
    r.userData.base = true;
    this.addDecor(r);
    const ticks = new THREE.Group();
    const longGeo = k.disposer.track(new THREE.BoxGeometry(0.003, 0.0015, 0.026));
    const shortGeo = k.disposer.track(new THREE.BoxGeometry(0.0025, 0.0015, 0.014));
    for (let i = 0; i <= 10; i++) {
      const long = i % 5 === 0;
      const d = long ? 0.026 : 0.014;
      const t = new THREE.Mesh(long ? longGeo : shortGeo, k.toon(PALETTE.ink));
      t.userData.noInk = true;
      t.raycast = () => {};
      ticks.add(at(t, X(i / 10), RULER_TOP + 0.0008, RULER_Z + RULER_D / 2 - d / 2 - 0.002));
    }
    this.model.add(ticks);
  }

  /** Altura de cada ejemplo: se apila sobre los anteriores de su misma columna. */
  private stackPositions(pts: Pt1[]): void {
    const count = new Map<number, number>();
    for (const p of pts) {
      const b = Math.min(Math.floor(p.x / BIN), Math.floor(1 / BIN) - 1);
      const c = count.get(b) ?? 0;
      count.set(b, c + 1);
      this.dotY.push(RULER_TOP + DOT_R + c * DOT_R * 2.05);
    }
  }

  /** Muestra los primeros k ejemplos (los nuevos aparecen escalonados) y recalcula el modelo. */
  private setExamples(v: number, animate: boolean): void {
    const k = Math.max(1, Math.min(TRAIN.length, Math.round(v)));
    const prev = this.k;
    this.k = k;
    this.state = a01State(k);
    const reduced = prefersReducedMotion();
    let n = 0;
    for (let i = 0; i < this.dots.length; i++) {
      const d = this.dots[i];
      gsap.killTweensOf(d.scale);
      if (i >= k) {
        d.visible = false;
        d.scale.setScalar(1);
        continue;
      }
      d.visible = true;
      if (i >= prev && animate && !reduced) {
        d.scale.setScalar(0.001);
        gsap.to(d.scale, { x: 1, y: 1, z: 1, duration: 0.45, delay: n++ * 0.05, ease: 'back.out(2)' });
      } else d.scale.setScalar(1);
    }
    this.moveTo('model', this.state.learned, animate);
    if (this.mode === 'ejemplos') this.moveTo('cut', this.state.learned, animate);
    this.updateRings();
    this.updateFlowCurve();
    // Llamada 1 en la columna más alta de la izquierda, lejos de la placa del modelo y del corte.
    let top = 0;
    for (let i = 1; i < k; i++) if (TRAIN[i].x < 0.4 && (TRAIN[top].x >= 0.4 || this.dotY[i] > this.dotY[top])) top = i;
    const p = this.dots[top].position;
    this.parts.get('datos')!.anchor.position.set(p.x, p.y + DOT_R, p.z);
  }

  private moveTo(which: 'cut' | 'model', t: number, animate: boolean): void {
    gsap.killTweensOf(this.shown, which);
    const to = clampT(t);
    if (!animate || prefersReducedMotion()) this.shown[which] = to;
    else gsap.to(this.shown, { [which]: to, duration: 0.6, ease: 'power3.inOut' });
  }

  private activeT(): number {
    return this.mode === 'regla' ? HAND_T : this.state.learned;
  }

  /** Anillo naranja bajo cada fruta de prueba mal clasificada por el corte activo. */
  private updateRings(): void {
    const t = this.activeT();
    let n = 0;
    for (let i = 0; i < TEST.length; i++) {
      const p = TEST[i];
      if ((p.x > t ? 1 : 0) === p.label) continue;
      this.m4.makeTranslation(X(p.x), BASE_H + 0.0012, this.testZ[i]);
      this.rings.setMatrixAt(n++, this.m4);
    }
    this.rings.count = n;
    this.rings.instanceMatrix.needsUpdate = true;
  }

  /** Curva del flujo: de lo alto de los ejemplos a la placa del modelo. Solo al cambiar k. */
  private updateFlowCurve(): void {
    let sx = 0;
    let top = RULER_TOP;
    for (let i = 0; i < this.k; i++) {
      sx += TRAIN[i].x;
      top = Math.max(top, this.dotY[i]);
    }
    const mx = X(sx / this.k);
    const px = X(clampT(this.state.learned));
    const py = BASE_H + RAIL_H + PLATE_H;
    const [a, b, c, d] = this.flowCurve.points;
    a.set(mx, top + DOT_R * 2, RULER_Z);
    b.set((mx * 2 + px) / 3, top + 0.08, (RULER_Z * 2 + RAIL_Z) / 3);
    c.set((mx + px * 2) / 3, py + 0.04, (RULER_Z + RAIL_Z * 2) / 3);
    d.set(px, py + 0.008, RAIL_Z);
    this.flowCurve.updateArcLengths();
  }

  protected override onMode(mode: string, animate: boolean): void {
    if (!this.cutBar) return;
    this.cutPlate.material = this.kit.toon(mode === 'regla' ? '#ffffff' : PALETTE.blueLight);
    this.moveTo('cut', this.activeT(), animate);
    this.updateRings();
  }

  protected animate(_dt: number): void {
    // Las piezas siguen a los valores que anima gsap; el explosionado vive en el envoltorio.
    this.cutBar.position.x = X(this.shown.cut);
    this.slider.position.x = X(this.shown.model);
    this.parts.get('modelo')!.anchor.position.x = X(this.shown.model);
  }

  override calloutDir(id: string): { x: number; y: number } | null {
    return CALLOUT_DIR[id] ?? null;
  }

  override dispose(): void {
    gsap.killTweensOf(this.shown);
    for (const m of [...this.testMeshes, this.rings]) m.dispose();
    super.dispose();
  }
}
