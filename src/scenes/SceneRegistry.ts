// SceneRegistry — lee scenes.json y crea bajo demanda la escena de una página (RF-03).
// Añadir una escena = una entrada en scenes.json + un builder registrado aquí; el lector no cambia.
import type { SceneDef } from '../types';
import type { SceneBase, SceneContext } from './SceneBase';
import { A01 } from './builders/a01';
import { A02 } from './builders/a02';
import { A03 } from './builders/a03';
import { A04 } from './builders/a04';
import { A09 } from './builders/a09';
import { A10 } from './builders/a10';

type Builder = new (ctx: SceneContext) => SceneBase;

const BUILDERS: Record<string, Builder> = {
  'A-01': A01,
  'A-02': A02,
  'A-03': A03,
  'A-04': A04,
  'A-09': A09,
  'A-10': A10,
};

export class SceneRegistry {
  readonly defs = new Map<string, SceneDef>();

  constructor(defs: SceneDef[]) {
    for (const d of defs) this.defs.set(d.id, d);
  }

  has(id: string): boolean {
    return this.defs.has(id) && id in BUILDERS;
  }

  create(id: string, ctx: Omit<SceneContext, 'def'>): SceneBase {
    const def = this.defs.get(id);
    const B = BUILDERS[id];
    if (!def || !B) throw new Error(`Escena no registrada: ${id}`);
    const scene = new B({ ...ctx, def });
    scene.build();
    if (import.meta.env.DEV) {
      const missing = scene.verifyParts();
      if (missing.length) console.warn(`${id}: piezas del JSON sin addPart: ${missing.join(', ')}`);
    }
    return scene;
  }
}
