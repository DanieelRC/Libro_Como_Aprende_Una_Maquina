// A-02 — Regresión lineal: 24 datos, la recta del modelo, sus residuos y las marcas de w y b.
// La geometría se crea una vez; cada cuadro solo mueve y escala mallas ya existentes.
import * as THREE from 'three';
import { PALETTE } from '../../config';
import { FLOW_COLORS, FlowParticles } from '../../flow/FlowParticles';
import { noisyLine, type Pt } from '../../ml/datasets';
import { linregStep, mse, type Line } from '../../ml/linreg';
import { SceneBase } from '../SceneBase';
import { at, cyl, group } from '../parts/primitives';

const SEED = 7;
const N = 24;
const LR = 0.5;
// Plano de la gráfica: x ∈ [0, 1] → X; y ∈ [−0.5, 1.5] → Y. Todo vive cerca de z = 0.
const X0 = -0.3;
const SX = 0.6;
const Y0 = 0.19;
const SY = 0.24;
const LINE_X1 = 1.06; // la recta se dibuja de x = 0 a x = 1.06
const SLOPE_A = 0.62; // el triángulo de la pendiente empieza aquí…
const SLOPE_RUN = 0.3; // …y avanza este tramo
const BOARD_Z = -0.05;
const FIT_SCALE = 0.6;

const X = (x: number): number => X0 + x * SX;
const Y = (y: number): number => Y0 + y * SY;

export class A02 extends SceneBase {
  private pts: Pt[] = [];
  /** Línea que entrena el algoritmo. */
  private line: Line = { w: 0, b: 0 };
  /** Línea dibujada: persigue a `line` para que el giro se vea continuo. */
  private shown: Line = { w: 0, b: 0 };
  private shownY = new Float32Array(N);
  private prevLoss = 0;
  private finished = false;
  private drawn = false;

  private dots: THREE.Mesh[] = [];
  private bars: THREE.Mesh[] = [];
  private tube!: THREE.Mesh;
  private runLeg!: THREE.Mesh;
  private riseLeg!: THREE.Mesh;
  private ring!: THREE.Mesh;
  private flowCurve!: THREE.LineCurve3;
  /** Dato cuyo residuo lleva la llamada 3 (el más alejado de la recta final). */
  private resIdx = 0;
  private topIdx = 0;

  build(): void {
    const k = this.kit;
    // Más chica que el resto: el tablero trasero es alto y, a 0.85, se salía por arriba y a la derecha.
    this.fitScale = FIT_SCALE;
    this.pts = noisyLine(SEED, N, 0.6, 0.2, this.paramValue);
    this.pickIndices();
    for (let i = 0; i < N; i++) this.shownY[i] = this.pts[i].y;

    // Diorama: base blanca con lados rayados y un tablero de fondo.
    this.model.add(k.contactShadow(0.86, 0.34));
    this.addDecor(k.base(0.86, 0.34));
    const board = new THREE.Mesh(k.disposer.track(new THREE.BoxGeometry(0.8, 0.58, 0.018)), [
      k.hatch,
      k.hatch,
      k.toon('#ffffff'),
      k.hatch,
      k.toon('#ffffff'),
      k.hatch,
    ]);
    board.position.set(0, 0.035 + 0.29, BOARD_Z - 0.009);
    board.userData.base = true;
    this.addDecor(board);

    // 6 Ejes con flechas y marcas.
    const axisCol = PALETTE.inkSoft;
    const axZ = BOARD_Z + 0.012;
    const yLen = Y(1.6) - Y(-0.55);
    const xLen = X(1.12) - X(0);
    const ejes = group(
      at(this.mesh(cyl(0.0042, yLen, 'y', 12), axisCol), X0, Y(-0.55) + yLen / 2, axZ),
      at(this.mesh(new THREE.ConeGeometry(0.011, 0.032, 16), axisCol), X0, Y(1.6) + 0.016, axZ),
      at(this.mesh(cyl(0.0042, xLen, 'x', 12), axisCol), X0 + xLen / 2, Y(0), axZ),
      at(this.mesh(new THREE.ConeGeometry(0.011, 0.032, 16).rotateZ(-Math.PI / 2), axisCol), X(1.12) + 0.016, Y(0), axZ),
    );
    const tickGeo = k.disposer.track(cyl(0.0028, 0.022, 'y', 8));
    for (const x of [0.25, 0.5, 0.75, 1]) ejes.add(at(new THREE.Mesh(tickGeo, k.toon(axisCol)), X(x), Y(0), axZ));
    const tickGeoX = k.disposer.track(cyl(0.0028, 0.022, 'x', 8));
    for (const y of [-0.5, 0.5, 1, 1.5]) ejes.add(at(new THREE.Mesh(tickGeoX, k.toon(axisCol)), X0, Y(y), axZ));
    this.addPart('ejes', ejes, new THREE.Vector3(X(1.12) + 0.02, Y(0), axZ));

    // 1 Datos: una esfera por punto (geometría compartida).
    const dotGeo = k.disposer.track(new THREE.SphereGeometry(0.0135, 18, 12));
    const datos = new THREE.Group();
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(dotGeo, k.toon(PALETTE.blueLight));
      m.position.set(X(this.pts[i].x), Y(this.pts[i].y), 0);
      this.dots.push(m);
      datos.add(m);
    }
    this.addPart('datos', datos);

    // 3 Residuos: cilindros de altura 1 que se escalan cada cuadro.
    const barGeo = k.disposer.track(cyl(0.0034, 1, 'y', 12));
    const residuos = new THREE.Group();
    for (let i = 0; i < N; i++) {
      const m = new THREE.Mesh(barGeo, k.toon(PALETTE.red));
      m.position.set(X(this.pts[i].x), Y(this.pts[i].y), 0);
      this.bars.push(m);
      residuos.add(m);
    }
    this.addPart('residuos', residuos);

    // 2 Recta del modelo: tubo delgado de largo 1 en x, escalado y girado.
    this.tube = this.mesh(cyl(0.0065, 1, 'x', 16), PALETTE.ink);
    this.addPart('recta', group(this.tube));

    // 4 Pendiente: tramo horizontal fijo y subida que depende de w.
    this.runLeg = this.mesh(cyl(0.0036, SLOPE_RUN * SX, 'x', 12), PALETTE.blue);
    this.riseLeg = this.mesh(cyl(0.0036, 1, 'y', 12), PALETTE.blue);
    this.addPart('pendiente', group(this.runLeg, this.riseLeg));

    // 5 Intercepto: anillo sobre el eje vertical, a la altura b.
    this.ring = this.mesh(new THREE.TorusGeometry(0.018, 0.0045, 10, 32), PALETTE.blue);
    this.addPart('intercepto', group(this.ring));

    // Flujo «la predicción»: partículas azules que recorren la recta de izquierda a derecha.
    // Se crea aquí (no con addFlowsFromDef) para mover sus extremos junto con la recta.
    this.flowCurve = new THREE.LineCurve3(new THREE.Vector3(), new THREE.Vector3());
    for (const f of this.def.flows) {
      this.flows.add({
        id: f.id,
        curve: this.flowCurve,
        color: FLOW_COLORS[f.color],
        phases: FlowParticles.evenPhases(f.count ?? 12),
        speed: f.speed ?? 0.3,
        size: 0.02,
      });
    }

    this.trainer = this.makeTrainer();
    this.paramHooks = {
      format: (v) => v.toFixed(2),
      announce: (v) =>
        v < 0.1
          ? 'los puntos casi forman una recta; la recta ajusta muy bien y el error final es muy bajo'
          : v < 0.3
            ? 'los puntos se dispersan; la recta sigue la tendencia y el error final es moderado'
            : 'los puntos se dispersan mucho; la recta ajusta peor y el error final sube',
      onChange: (v) => {
        // Misma semilla: solo cambia la amplitud del ruido. El entrenamiento se reinicia aparte.
        const next = noisyLine(SEED, N, 0.6, 0.2, v);
        for (let i = 0; i < N; i++) this.pts[i] = next[i];
        this.prevLoss = mse(this.pts, this.line);
        this.pickIndices();
      },
    };
    this.prevLoss = mse(this.pts, this.line);
    this.draw(0);
  }

  private makeTrainer() {
    const scene = this;
    return {
      framesPerStep: 4,
      maxSteps: 150,
      get done(): boolean {
        return scene.finished;
      },
      reset(): void {
        scene.line = { w: 0, b: 0 };
        scene.prevLoss = mse(scene.pts, scene.line);
        scene.finished = false;
      },
      step(): number {
        scene.line = linregStep(scene.pts, scene.line, LR);
        const loss = mse(scene.pts, scene.line);
        scene.finished = Math.abs(scene.prevLoss - loss) < 1e-6;
        scene.prevLoss = loss;
        return loss;
      },
    };
  }

  /** Puntos de las llamadas 1 y 3: el dato más alto y el más alejado de la recta ideal. */
  private pickIndices(): void {
    let top = 0;
    let far = 0;
    let farD = -1;
    for (let i = 0; i < N; i++) {
      const p = this.pts[i];
      if (p.y > this.pts[top].y) top = i;
      const d = Math.abs(p.y - (0.6 * p.x + 0.2));
      if (d > farD) {
        farD = d;
        far = i;
      }
    }
    this.topIdx = top;
    this.resIdx = far;
  }

  protected animate(dt: number): void {
    this.draw(dt);
  }

  /** Persigue el estado real (datos y recta) y coloca cada malla. Sin asignaciones nuevas. */
  private draw(dt: number): void {
    const snap = dt <= 0 || !this.drawn;
    const kf = snap ? 1 : 1 - Math.exp(-dt * 16);
    const s = this.shown;
    s.w += (this.line.w - s.w) * kf;
    s.b += (this.line.b - s.b) * kf;
    for (let i = 0; i < N; i++) this.shownY[i] += (this.pts[i].y - this.shownY[i]) * kf;
    this.drawn = true;
    const { w, b } = s;

    // Datos y residuos.
    for (let i = 0; i < N; i++) {
      const px = X(this.pts[i].x);
      const py = Y(this.shownY[i]);
      const ly = Y(w * this.pts[i].x + b);
      this.dots[i].position.set(px, py, 0);
      const bar = this.bars[i];
      bar.position.set(px, (py + ly) / 2, 0);
      bar.scale.y = Math.max(1e-4, Math.abs(py - ly));
    }

    // Recta.
    const x0 = X(0);
    const y0 = Y(b);
    const x1 = X(LINE_X1);
    const y1 = Y(w * LINE_X1 + b);
    const dx = x1 - x0;
    const dy = y1 - y0;
    this.tube.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0.002);
    this.tube.rotation.z = Math.atan2(dy, dx);
    this.tube.scale.x = Math.hypot(dx, dy);

    // Pendiente: un tramo a la derecha y lo que sube la recta en ese tramo.
    const ax = X(SLOPE_A);
    const ay = Y(w * SLOPE_A + b);
    const bx = X(SLOPE_A + SLOPE_RUN);
    const by = Y(w * (SLOPE_A + SLOPE_RUN) + b);
    this.runLeg.position.set((ax + bx) / 2, ay, 0.006);
    this.riseLeg.position.set(bx, (ay + by) / 2, 0.006);
    this.riseLeg.scale.y = Math.max(1e-4, Math.abs(by - ay));

    // Intercepto.
    this.ring.position.set(X0, y0, 0.004);

    // Llamadas que siguen a su pieza.
    const top = this.dots[this.topIdx].position;
    this.parts.get('datos')!.anchor.position.set(top.x, top.y + 0.015, 0);
    const rb = this.bars[this.resIdx].position;
    this.parts.get('residuos')!.anchor.position.set(rb.x, rb.y, 0);
    this.parts.get('recta')!.anchor.position.set(X(0.3), Y(0.3 * w + b), 0.004);
    this.parts.get('pendiente')!.anchor.position.set(bx, (ay + by) / 2, 0.006);
    this.parts.get('intercepto')!.anchor.position.set(X0 - 0.018, y0, 0.004);

    // Las partículas van sobre la recta, delante del tubo, siguiendo también al explosionado.
    const off = this.parts.get('recta')!.wrapper.position;
    this.flowCurve.v1.set(x0 + off.x, y0 + off.y, 0.014 + off.z);
    this.flowCurve.v2.set(x1 + off.x, y1 + off.y, 0.014 + off.z);
  }
}
