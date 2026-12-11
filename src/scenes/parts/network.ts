// Geometría compartida de la red 2-3-1 (A-09, A-10 y el explorador de redes).
// Única fuente de medidas: posiciones de las neuronas, grosor de los tubos y curvas de flujo.
// La red vive en el plano z = 0: capas de izquierda a derecha (x) y neuronas apiladas en y.
import * as THREE from 'three';
import { PALETTE } from '../../config';
import type { Forward, Mlp } from '../../ml/mlp';
import { MLP_HIDDEN } from '../../ml/mlp';
import type { Disposer, InkKit } from '../../render/InkMaterial';

/** Medidas compartidas (congeladas: ninguna escena puede cambiarlas). */
export const NET_LAYOUT: Readonly<{
  layerX: readonly [number, number, number];
  spacingY: number;
  neuronR: number;
  tubeMin: number;
  tubeMax: number;
}> = Object.freeze({
  layerX: Object.freeze([-0.3, 0, 0.3] as const),
  spacingY: 0.15,
  neuronR: 0.036,
  tubeMin: 0.0028,
  tubeMax: 0.012,
});

/** Neuronas por capa: 2 entradas, 3 ocultas, 1 salida. */
const COUNTS = [2, MLP_HIDDEN, 1] as const;

/** Centro de la neurona i de una capa; i = 0 arriba, la capa centrada en y = 0. */
export function neuronPos(layer: 0 | 1 | 2, i: number, out = new THREE.Vector3()): THREE.Vector3 {
  const n = COUNTS[layer];
  return out.set(NET_LAYOUT.layerX[layer], ((n - 1) / 2 - i) * NET_LAYOUT.spacingY, 0);
}

/** Radio del tubo de un peso: crece con |w| y se satura en |w| = 2. */
export function tubeRadius(w: number): number {
  const { tubeMin, tubeMax } = NET_LAYOUT;
  return tubeMin + (tubeMax - tubeMin) * Math.min(Math.abs(w) / 2, 1);
}

export interface NetView {
  group: THREE.Group;
  /** [capa][i] */
  neurons: THREE.Mesh[][];
  /** Orden: W1 (fila por neurona oculta: j0←x₁, j0←x₂, j1←x₁, …; 6), luego W2 (3). */
  tubes: THREE.Mesh[];
  /** Grosor ∝ |w| (tubeMin..tubeMax); azul si suma, gris tinta si resta. */
  setWeights(m: Mlp): void;
  /** Brillo y tamaño de cada neurona según su activación (entradas: x₁, x₂). */
  setActivations(f: Forward, x1: number, x2: number): void;
  /** Curva de cada tubo (mismo orden que `tubes`), de la entrada a la salida, de borde a borde y por delante del tubo. */
  curves(): readonly THREE.CatmullRomCurve3[];
}

const WHITE = new THREE.Color('#ffffff');
const POS = new THREE.Color(PALETTE.blue);
const NEG = new THREE.Color(PALETTE.inkSoft);
const Y_AXIS = new THREE.Vector3(0, 1, 0);
/** Separación de las curvas de flujo respecto al eje de los tubos, hacia el lector. */
const FLOW_Z = NET_LAYOUT.tubeMax + 0.004;
/** Aumento de una neurona con activación ±1. */
const GROW = 0.22;

/**
 * Construye neuronas y tubos una sola vez. Cada objeto tiene su propio material (para que la
 * escena pueda atenuar piezas sueltas); el grosor de un tubo cambia con su escala, nunca
 * reconstruyendo la geometría. La tinta (contorno) la añade la escena con addPart o addDecor.
 */
export function buildNetView(kit: InkKit, disposer: Disposer): NetView {
  const { neuronR } = NET_LAYOUT;
  const group = new THREE.Group();
  group.name = 'red';
  const sphere = disposer.track(new THREE.SphereGeometry(neuronR, 32, 20));
  // Cilindro unitario compartido: radio 1, alto 1, centrado; la escala le da radio y largo.
  const unit = disposer.track(new THREE.CylinderGeometry(1, 1, 1, 14, 1));
  const material = (color: THREE.Color) => {
    const m = disposer.track(kit.toon('#ffffff').clone());
    m.color.copy(color);
    return m;
  };

  const neurons: THREE.Mesh[][] = COUNTS.map((n, layer) =>
    Array.from({ length: n }, (_, i) => {
      const m = new THREE.Mesh(sphere, material(WHITE));
      neuronPos(layer as 0 | 1 | 2, i, m.position);
      m.name = `neurona-${layer}-${i}`;
      group.add(m);
      return m;
    }),
  );

  const tubes: THREE.Mesh[] = [];
  const lengths: number[] = [];
  const curves: THREE.CatmullRomCurve3[] = [];
  const curvesView: readonly THREE.CatmullRomCurve3[] = curves;
  const a = new THREE.Vector3();
  const b = new THREE.Vector3();
  const dir = new THREE.Vector3();
  const link = (la: 0 | 1, ia: number, ib: number) => {
    neuronPos(la, ia, a);
    neuronPos((la + 1) as 1 | 2, ib, b);
    dir.subVectors(b, a).normalize();
    // De borde a borde: el tubo no atraviesa las esferas y las partículas no se esconden dentro.
    const p0 = a.clone().addScaledVector(dir, neuronR * 0.92);
    const p1 = b.clone().addScaledVector(dir, -neuronR * 0.92);
    const t = new THREE.Mesh(unit, material(POS));
    t.position.addVectors(p0, p1).multiplyScalar(0.5);
    t.quaternion.setFromUnitVectors(Y_AXIS, dir);
    const len = p0.distanceTo(p1);
    t.scale.set(NET_LAYOUT.tubeMin, len, NET_LAYOUT.tubeMin);
    t.name = `peso-${la}-${ia}-${ib}`;
    group.add(t);
    tubes.push(t);
    lengths.push(len);
    // La curva de las partículas corre por delante del tubo (hacia +z, el lector): sobre el eje
    // quedaría escondida dentro de la malla.
    const lift = new THREE.Vector3(0, 0, FLOW_Z);
    curves.push(new THREE.CatmullRomCurve3([p0.clone().add(lift), p1.clone().add(lift)], false, 'centripetal'));
  };
  for (let j = 0; j < MLP_HIDDEN; j++) for (let i = 0; i < 2; i++) link(0, i, j);
  for (let j = 0; j < MLP_HIDDEN; j++) link(1, j, 0);

  const paint = (mesh: THREE.Mesh, v: number) => {
    const mat = mesh.material as THREE.MeshToonMaterial;
    const k = Math.min(Math.abs(v), 1);
    mat.color.copy(WHITE).lerp(v >= 0 ? POS : NEG, k);
    mesh.scale.setScalar(1 + GROW * k);
  };

  return {
    group,
    neurons,
    tubes,
    setWeights(m: Mlp): void {
      for (let i = 0; i < tubes.length; i++) {
        const w = i < 2 * MLP_HIDDEN ? m.W1[i] : m.W2[i - 2 * MLP_HIDDEN];
        const r = tubeRadius(w);
        tubes[i].scale.set(r, lengths[i], r);
        (tubes[i].material as THREE.MeshToonMaterial).color.copy(w >= 0 ? POS : NEG);
      }
    },
    setActivations(f: Forward, x1: number, x2: number): void {
      paint(neurons[0][0], x1);
      paint(neurons[0][1], x2);
      for (let j = 0; j < MLP_HIDDEN; j++) paint(neurons[1][j], f.a1[j]);
      // La salida es una probabilidad (0–1): de blanco a azul, sin lado negativo.
      paint(neurons[2][0], f.out);
    },
    curves: () => curvesView,
  };
}
