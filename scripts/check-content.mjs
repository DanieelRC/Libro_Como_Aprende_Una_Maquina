// Validador de contratos de contenido: book.json ↔ scenes.json ↔ figuras.
// Uso: `npm run check`. Importable desde Vitest sin ejecutar el CLI.
import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const CONTENT = resolve(ROOT, 'public/content');

/**
 * @param {{ book: any, scenes: { scenes: any[] }, network?: any }} input
 * @returns {string[]} errores legibles; vacío si todo es coherente
 */
export function checkContent({ book, scenes }) {
  const errors = [];
  const sections = new Set((book?.sections ?? []).map((s) => s.id));
  const sceneIds = new Set();

  for (const s of scenes?.scenes ?? []) {
    const at = `Escena ${s.id}`;
    if (sceneIds.has(s.id)) errors.push(`${at}: id de escena repetido`);
    sceneIds.add(s.id);

    if (!sections.has(s.section)) errors.push(`${at}: la sección «${s.section}» no existe en book.json`);

    const svg = s.figure?.svg;
    if (!svg || !existsSync(resolve(CONTENT, svg))) {
      errors.push(`${at}: la figura «${svg}» no existe en public/content/`);
    }

    const ids = new Set();
    const ns = new Set();
    for (const p of s.parts ?? []) {
      if (ids.has(p.id)) errors.push(`${at}: id «${p.id}» repetido entre las piezas`);
      ids.add(p.id);
      if (ns.has(p.n)) errors.push(`${at}: n=${p.n} repetido entre las piezas (${p.id})`);
      ns.add(p.n);
    }

    const modeIds = new Set((s.modes ?? []).map((m) => m.id));
    for (const f of s.flows ?? []) {
      for (const m of f.modes ?? []) {
        if (!modeIds.has(m)) errors.push(`${at}: el flujo «${f.id}» nombra el modo inexistente «${m}»`);
      }
    }
    for (const p of s.parts ?? []) {
      for (const m of p.modes ?? []) {
        if (!modeIds.has(m)) errors.push(`${at}: la pieza «${p.id}» nombra el modo inexistente «${m}»`);
      }
    }

    for (const m of s.modes ?? []) {
      if (m.value === undefined) continue;
      if (!s.param) {
        errors.push(`${at}: el modo «${m.id}» tiene value pero la escena no tiene param`);
      } else if (!(m.value >= s.param.min && m.value <= s.param.max)) {
        errors.push(`${at}: value ${m.value} del modo «${m.id}» fuera de [${s.param.min}, ${s.param.max}]`);
      }
    }
  }
  return errors;
}

function readJson(name) {
  return JSON.parse(readFileSync(resolve(CONTENT, name), 'utf8'));
}

if (process.argv[1] && pathToFileURL(resolve(process.argv[1])).href === import.meta.url) {
  const errors = checkContent({ book: readJson('book.json'), scenes: readJson('scenes.json') });
  if (errors.length) {
    console.error(errors.map((e) => `  - ${e}`).join('\n'));
    console.error(`check-content: ${errors.length} error(es)`);
    process.exit(1);
  }
  console.log('check-content: OK');
}
