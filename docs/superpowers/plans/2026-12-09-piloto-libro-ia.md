# Libro IA 3D — Plan 1: andamiaje, infraestructura y piloto (A-02, A-03)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Tener el libro de IA compilando y desplegable desde una copia limpia del lector del motor, con la paleta «Laboratorio claro», la infraestructura nueva (parámetro, entrenamiento, notas, ecuaciones, datos con semilla y validador) y las escenas piloto A-02 y A-03 terminadas, para revisarlas con la persona.

**Architecture:** El lector, el libro, la UI y el pop-up se copian sin cambios del repo de referencia. Las escenas siguen dirigidas por datos (`scenes.json` + builder que extiende `SceneBase`). Lo nuevo se suma como capacidades opcionales de `SceneBase` (`param`, `trainer`) que `Toolbar.showScenePanel` dibuja si existen. Los algoritmos son funciones puras en `src/ml/` probadas con Vitest.

**Tech Stack:** three 0.187, gsap 3.15, Vite 8 + vite-plugin-singlefile, TypeScript 7 estricto, marked 18 (solo script), Vitest (nuevo, solo desarrollo).

**Spec:** `docs/superpowers/specs/2026-12-09-libro-ia-3d-design.md`. Lee también el brief de la persona: `docs/brief.md`.

**Fuera de este plan** (planes 2 y 3, después de la revisión del piloto): A-01, A-04, A-09, A-10, `src/ml/logreg.ts`, `src/ml/mlp.ts`, el explorador «Explora una red neuronal» y la eliminación de `src/explorer/*` del coche. En este plan el código del explorador del coche **se queda inactivo**: sin `car.json`, `main.ts` recibe `null` y no crea el explorador.

## Global Constraints

- Repo: `C:\Users\rodri\LibroIA3D`, rama `main`, remoto `origin` = `https://github.com/DanieelRC/Libro_Como_Aprende_Una_Maquina.git`. **Nunca hagas push** sin que la persona lo pida.
- Referencia (solo lectura): `C:\Users\rodri\AppData\Local\Temp\claude\s\013437922945\scratchpad\ref`. Si no existe, vuelve a clonarla: `git clone --depth 1 https://github.com/DanieelRC/Libro_Funcionamiento_De_Un_Motor <ruta>`.
- **Autoría:** ningún commit, PR, README, crédito ni `TRAZABILIDAD.md` lleva `Co-Authored-By`, «Generated with» ni ninguna otra atribución a una IA.
- TypeScript estricto (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noImplicitOverride`). Sin librerías de ML. Cómputo por cuadro ≤ ~2 ms.
- Datos sintéticos y determinísticos: misma semilla → mismos datos en cada lectura (RF-IA-03).
- Texto original en español de México, con frases cortas y una analogía por concepto. Ninguna cifra ni dato histórico va sin fuente; si no se puede verificar, se marca `[Por verificar]`.
- Las ecuaciones van siempre **después** de la intuición, en un bloque `ecuacion` (RF-IA-04).
- Cada pie de figura incluye «Simplificación: …» (RNF-IA-02).
- `section` de `scenes.json` = `{#id}` del Markdown, carácter por carácter. IDs de pieza en slug sin tildes. Figuras en minúscula (`a-02.svg`).
- Prefijo de `localStorage`: `libro-ia:`.
- Paleta (spec §11.3, hex exactos):

  | Clave `PALETTE` | Hex |
  |---|---|
  | `paper` | `#f5f7fa` |
  | `paperShade` | `#e4e9ef` |
  | `ink` | `#1e2630` |
  | `inkSoft` | `#56616f` (texto secundario; contraste 5.87 con el papel) |
  | `hatch` | `#7a8796` (solo rayado y trazos, nunca texto) |
  | `blue` (acento de datos; se conserva el nombre de la clave) | `#4f5ff2` |
  | `blueLight` | `#a9b1fa` |
  | `red` (error; se conserva el nombre de la clave) | `#f26a1b` (solo trazos, partículas y 3D) |
  | `redText` (nuevo) | `#b5490c` (texto de error; contraste 4.99) |
  | `table` | `#2a3038` |
  | `cloth` | `#1b2027` |

## Review Focus

1. **Tasa de aprendizaje grande en A-03:** la bola diverge y la pérdida crece hacia el infinito. Se espera que se detenga en un borde, anuncie que «se salió del valle» y que nunca muestre `NaN`. → prueba `gd.test.ts › detiene la divergencia sin NaN` (Task 4).
2. **Mover el control durante el entrenamiento:** se espera que el entrenamiento se reinicie con el valor nuevo, sin mezclar estados. → prueba `training.test.ts › cambiar el parámetro reinicia` (Task 6).
3. **Pasar la hoja con el entrenamiento en marcha:** el bucle debe detenerse y la escena debe liberar memoria. → paso de verificación de memoria (Task 9).
4. **`prefers-reduced-motion`:** al pulsar Entrenar se salta al estado final y la curva completa sale de una vez, sin animación. → prueba `training.test.ts › runToEnd completa sin pasar de maxSteps` (Task 6).
5. **Mismo origen que el sitio del motor:** ninguna clave puede empezar con `libro-motor:`. → prueba `storage.test.ts` (Task 1).

---

### Task 1: Copia limpia que compila con un libro mínimo

**Files:**
- Copy from ref: `src/`, `scripts/`, `index.html`, `tsconfig.json`, `vite.config.ts`, `package.json`, `package-lock.json`, `.github/workflows/pages.yml`, `.claude/skills/`, `.claude/launch.json`, `public/` (solo la estructura de carpetas `public/content/figures/`). `docs/` ya existe (spec, plan, brief): no lo toques.
- Delete: `src/scenes/builders/m01.ts`…`m08.ts`, `c01.ts`…`c04.ts`.
- Modify: `src/scenes/SceneRegistry.ts` (registro vacío), `src/router/Storage.ts:4-5`, `package.json` (`"name": "libro-ia"`), cadenas fijas del motor en `src/ui/*`, `src/book/PageComposer.ts`, `index.html` y `scripts/build-book.mjs`.
- Create: `resumen/resumen.md`, `public/content/scenes.json`, `public/content/glossary.json`, `README.md`, `tests/storage.test.ts`, `vitest.config.ts`.
- Keep `.gitignore` (ya existe: `node_modules/`, `dist/`, `.superpowers/`).

**Interfaces:**
- Produces: `npm run test` (= `vitest run`); `Storage` usa las claves `libro-ia:last-page` y `libro-ia:settings`; `BUILDERS` en `SceneRegistry.ts` queda como `{}` para que los añadan las Tasks 7 y 8.

- [ ] **Step 1:** Copia los archivos indicados desde la referencia con `cp -r`. No copies `.git`, `node_modules`, `dist`, `README.md`, `TRAZABILIDAD.md`, `resumen/` ni `public/content/*.json|*.svg`.
- [ ] **Step 2:** `npm install`, y después `npm install -D vitest`. Agrega el script `"test": "vitest run"` y crea `vitest.config.ts` con `test.include = ['tests/**/*.test.ts']` y `environment: 'node'`.
- [ ] **Step 3: Escribe la prueba que falla**, `tests/storage.test.ts`:

```ts
import { readFileSync } from 'node:fs';
test('las claves de localStorage usan el prefijo libro-ia:', () => {
  const src = readFileSync('src/router/Storage.ts', 'utf8');
  expect(src).not.toMatch(/libro-motor:/);
  expect(src).toMatch(/'libro-ia:last-page'/);
  expect(src).toMatch(/'libro-ia:settings'/);
});
```

- [ ] **Step 4:** `npx vitest run tests/storage.test.ts` → FAIL.
- [ ] **Step 5:** Cambia las claves de `Storage.ts`, vacía `BUILDERS` y los imports de `SceneRegistry.ts`, y borra los builders `m*`/`c*`. `car.ts` se queda porque lo usa `CarScene`.
- [ ] **Step 6:** Contenido mínimo:
  - `scenes.json` = `{"scenes":[]}` y `glossary.json` = `[]`.
  - `resumen.md` con `# Cómo aprende una máquina`, `## Introducción` y `### Presentación {#presentacion}` (2 párrafos originales: qué es el libro y cómo se usan las figuras 3D), más `## Fuentes` con su lista.
  - Copia el bloque de comentario de convenciones del `resumen.md` de la referencia y añádele `Intuición`, `Ojo` y el bloque `ecuacion`.
- [ ] **Step 7:** Busca cadenas del motor con `grep -rniE "motor|1908|coche|gasolina|faurote|fueleconomy" src scripts index.html`. Sustitúyelas por las equivalentes de IA, salvo en `src/explorer/*`, `src/scenes/builders/car.ts` y en el texto «Explorar el coche» de `Toolbar.ts`, que se queda oculto sin `car.json`. En `build-book.mjs`, la frase de créditos de la línea ~240 pasa a «Ilustraciones, modelos 3D y texto: originales de este libro. Lector basado en *Cómo funciona un motor* (https://danieelrc.github.io/Libro_Funcionamiento_De_Un_Motor/)».
- [ ] **Step 8:** `npm run test` → PASS. `npm run build` → termina sin errores y genera `dist/index.html`.
- [ ] **Step 9:** `npm run preview` (o la configuración `libro-preview` de `.claude/launch.json`). Abre el sitio y comprueba que el libro se abre, que se ven la portada «Cómo aprende una máquina», el índice y los créditos, que **no** aparece el botón «Explorar el coche» y que la consola no tiene errores.
- [ ] **Step 10:** `README.md` mínimo: título, una línea de descripción, `npm install`, `npm run dev`, `npm run build`, y la nota de activar Pages con el origen «GitHub Actions». Commit `chore: copia limpia del lector con libro mínimo`.

### Task 2: Paleta «Laboratorio claro» con contraste verificado

**Files:**
- Modify: `src/config.ts` (`PALETTE`), `src/book/BookRenderer.ts` (material de la mesa), `src/book/PageComposer.ts` (texto secundario → `inkSoft`), `src/styles.css` (variables y colores de la UI DOM).
- Test: `tests/palette.test.ts`.

**Interfaces:**
- Produces: `PALETTE.redText`, y `contrast(a: string, b: string): number` exportada desde `src/config.ts`.

- [ ] **Step 1: Prueba que falla:**

```ts
import { PALETTE, contrast } from '../src/config';
test.each([
  ['ink', 4.5], ['inkSoft', 4.5], ['blue', 4.5], ['redText', 4.5],
] as const)('%s sobre el papel cumple AA', (k, min) => {
  expect(contrast(PALETTE[k], PALETTE.paper)).toBeGreaterThanOrEqual(min);
});
test('valores de la paleta elegida', () => {
  expect(PALETTE.paper).toBe('#f5f7fa'); expect(PALETTE.blue).toBe('#4f5ff2');
  expect(PALETTE.red).toBe('#f26a1b'); expect(PALETTE.table).toBe('#2a3038');
});
```

- [ ] **Step 2:** `npx vitest run tests/palette.test.ts` → FAIL.
- [ ] **Step 3:** Pon en `PALETTE` los hex de la tabla de Global Constraints. Implementa `contrast` con la fórmula de luminancia relativa de WCAG 2.x.
- [ ] **Step 4:** En `BookRenderer`, la mesa deja de tener veta de madera: superficie lisa `PALETTE.table` con el mismo sombreado plano. Busca dónde se usa `PALETTE.table` o una textura de veta. En `styles.css`, reemplaza los colores crema, azul y rojo antiguos por variables CSS con los mismos hex. Todo texto rojo de la UI usa `redText`.
- [ ] **Step 5:** `npm run test` → PASS. `npm run build` → OK. Captura del libro abierto: papel blanco frío, mesa pizarra, notas en índigo.
- [ ] **Step 6:** Commit `feat: paleta Laboratorio claro`.

### Task 3: Notas «Intuición / Ojo / Hoy / Nota» y bloque de ecuación

**Files:**
- Modify: `scripts/build-book.mjs` (parser y `linesOf`), `src/types.ts` (`Block`), `src/book/PageComposer.ts` (casos `note` y `eq`), `src/ui/ReaderMode.ts` (casos `note` y `eq`).
- Test: `tests/build-book.test.ts`, `tests/fixtures/notas.md`.

**Interfaces:**
- Produces: `Block` incluye `{ t: 'note'; kind: 'intuicion' | 'ojo' | 'hoy' | 'nota'; runs: Run[] }` y `{ t: 'eq'; lines: string[] }`.
- Sintaxis Markdown: un párrafo que empieza con `**Intuición:**`, `**Ojo:**`, `**Hoy:**` o `**Nota:**`; y un bloque de código con la etiqueta `ecuacion`:
  ````md
  ```ecuacion
  ŷ = w · x + b
  ```
  ````

- [ ] **Step 1:** Fixture `tests/fixtures/notas.md` con un capítulo y una sección que contenga, en este orden: un párrafo normal, `**Intuición:** a`, `**Ojo:** b`, `**Hoy:** c`, `**Nota:** d` y un bloque `ecuacion` de 2 líneas.
- [ ] **Step 2: Prueba que falla:** ejecuta `node scripts/build-book.mjs tests/fixtures/notas.md <tmp>/book.json` con `execFileSync`, lee el JSON y comprueba que los bloques de esa página traen las kinds `['intuicion','ojo','hoy','nota']` en orden y un bloque `{t:'eq', lines:['…','…']}` después de las notas.
- [ ] **Step 3:** `npx vitest run tests/build-book.test.ts` → FAIL.
- [ ] **Step 4:** En el parser, cambia la expresión regular a `/^\*\*(Intuición|Ojo|Hoy|Nota):\*\*\s*(.*)$/` y mapea la etiqueta a la kind sin tilde. Los tokens `code` con `lang === 'ecuacion'` producen `eq`. En `linesOf`, `eq` = `lines.length * 1.1 + 2.2`.
- [ ] **Step 5:** En `PageComposer`, la etiqueta de cada nota es `Intuición: ` / `Ojo: ` / `Hoy: ` / `Nota: ` con el mismo estilo azul. Para `eq`: encabezado manuscrito «Si quieres ver la ecuación» en `PALETTE.blue` con `FONT_HAND`, recuadro de borde discontinuo en `PALETTE.hatch`, fondo con rayado a 45° muy suave y líneas en `FONT_SERIF` cursiva centradas. En `ReaderMode`, `eq` se muestra como `<details><summary>Si quieres ver la ecuación</summary><pre>…</pre></details>`.
- [ ] **Step 6:** `npm run test` → PASS. Pon temporalmente una nota `Ojo` y una ecuación en `resumen.md`, haz `npm run build:book` y revisa en el navegador que la página no se desborde. Retira el contenido temporal.
- [ ] **Step 7:** Commit `feat: notas Intuición/Ojo y bloque de ecuación`.

### Task 4: Datos con semilla y algoritmos del piloto

**Files:**
- Create: `src/ml/rng.ts`, `src/ml/datasets.ts`, `src/ml/linreg.ts`, `src/ml/gd.ts`.
- Test: `tests/ml/rng.test.ts`, `tests/ml/linreg.test.ts`, `tests/ml/gd.test.ts`.

**Interfaces (Produces):**
```ts
// rng.ts — mulberry32
export function rng(seed: number): () => number;            // [0,1)
export function gauss(r: () => number): number;             // N(0,1), Box-Muller
// datasets.ts
export interface Pt { x: number; y: number }
export function noisyLine(seed: number, n: number, slope: number, intercept: number, noise: number): Pt[]; // x en [0,1]
// linreg.ts
export interface Line { w: number; b: number }
export function mse(pts: Pt[], l: Line): number;
export function linregStep(pts: Pt[], l: Line, lr: number): Line; // un paso de descenso del gradiente sobre el ECM
// gd.ts — superficie E(w1,w2) = a(w1−c1)² + b(w2−c2)²
export interface Bowl { a: number; b: number; c1: number; c2: number }
export const BOWL_A03: Bowl; // { a: 0.5, b: 1.2, c1: 0.6, c2: -0.4 }
export function bowlLoss(s: Bowl, w1: number, w2: number): number;
export function bowlStep(s: Bowl, w1: number, w2: number, lr: number): { w1: number; w2: number; loss: number; diverged: boolean };
export const DIVERGE_LIMIT = 50; // pérdida a partir de la cual se considera que se salió
```

- [ ] **Step 1: Pruebas que fallan:**
  - `rng.test.ts`: `rng(7)` produce la misma secuencia de 5 valores en dos llamadas; `rng(7)` ≠ `rng(8)`; la media de 10 000 `gauss` está en ±0.05.
  - `linreg.test.ts`: con `noisyLine(7, 24, 0.6, 0.2, 0)` y 300 pasos `linregStep` con `lr = 0.5` desde `{w:0,b:0}`, `w` queda a ±0.01 de 0.6 y `b` a ±0.01 de 0.2; `mse` nunca aumenta entre pasos con `lr = 0.5`; `noisyLine` es idéntico con la misma semilla.
  - `gd.test.ts`: con `lr = 0.3` desde `(−0.8, 0.9)` converge en menos de 80 pasos (pérdida < 1e-3). **`detiene la divergencia sin NaN`**: con `lr = 0.95`, en algún paso devuelve `diverged: true` con `loss ≥ DIVERGE_LIMIT` y ningún valor es `NaN` ni `Infinity`. Con `lr = 0.02`, la pérdida tras 80 pasos es > 0.01 (paso pequeño = lento).
- [ ] **Step 2:** `npx vitest run tests/ml` → FAIL.
- [ ] **Step 3:** Implementa las firmas. En `bowlStep`, cuando la pérdida supera `DIVERGE_LIMIT`, recorta `(w1,w2)` al punto del segmento donde la pérdida es exactamente `DIVERGE_LIMIT` y marca `diverged`.
- [ ] **Step 4:** `npx vitest run tests/ml` → PASS.
- [ ] **Step 5:** Commit `feat: datos con semilla, regresión lineal y descenso del gradiente`.

### Task 5: Validador de contratos de contenido

**Files:**
- Create: `scripts/check-content.mjs`.
- Modify: `package.json` → `"check": "node scripts/check-content.mjs"` y `"build": "npm run build:book && npm run check && tsc --noEmit && vitest run && vite build"`; `src/scenes/SceneBase.ts` (aviso en runtime).
- Test: `tests/check-content.test.ts`.

**Interfaces:**
- Produces: `export function checkContent({ book, scenes, network }): string[]`. Cada string es un error legible; el CLI imprime los errores y termina con `process.exit(1)` si hay alguno. `network` es opcional (llega en el plan 3).

- [ ] **Step 1: Pruebas que fallan**, con objetos en memoria:
  - una escena con `section: 'no-existe'` → error que contiene `no-existe`;
  - dos piezas con el mismo `id` o el mismo `n` en una escena → error;
  - una escena cuyo `figure.svg` no existe en `public/content/` → error;
  - un `flows[].modes` que nombra un modo inexistente → error;
  - un `modes[].value` fuera de `[param.min, param.max]`, o un `value` sin `param` → error;
  - el libro mínimo real (`public/content/*.json`) → `[]`.
- [ ] **Step 2:** `npx vitest run tests/check-content.test.ts` → FAIL.
- [ ] **Step 3:** Implementa `checkContent` y el CLI (solo se ejecuta cuando es el punto de entrada). En `SceneBase`, añade el método `verifyParts(): string[]`, que devuelve los IDs del JSON sin `addPart`. `SceneRegistry.create` lo llama después de `build()` y, si `import.meta.env.DEV`, hace `console.warn` con la lista.
- [ ] **Step 4:** `npm run test` → PASS. `npm run build` → OK.
- [ ] **Step 5:** Commit `feat: validador de contratos de contenido`.

### Task 6: Parámetro, modos como preajustes y controles de entrenamiento

**Files:**
- Create: `src/scenes/training.ts` (lógica pura), `src/ui/ParamSlider.ts`, `src/ui/TrainerControls.ts` (con el mini gráfico de pérdida).
- Modify: `src/types.ts` (`SceneMode.value?: number`; `SceneDef.param?`), `src/scenes/SceneBase.ts`, `src/ui/Toolbar.ts` (`showScenePanel`), `src/App.ts:106`, `src/styles.css`.
- Test: `tests/training.test.ts`.

**Interfaces:**
```ts
// types.ts
interface SceneMode { id: string; label: string; default?: boolean; value?: number } // value = preajuste del parámetro
interface SceneParamDef { id: string; label: string; min: number; max: number; step: number; default: number; unit?: string }
// SceneDef.param?: SceneParamDef
// SceneBase.ts
export interface ParamHooks { format(v: number): string; announce(v: number): string; onChange(v: number): void }
export interface Trainer { reset(): void; step(): number /* pérdida */; readonly done: boolean; readonly framesPerStep: number; readonly maxSteps: number }
// SceneBase añade: paramHooks?: ParamHooks; trainer?: Trainer; paramValue: number;
//   setParam(v: number): void;  train(): void; pause(): void; resetTraining(): void;
//   trainState: 'idle' | 'running' | 'paused' | 'done'; readonly lossHistory: number[];
//   onTrain?: (loss: number, step: number, state: SceneBase['trainState']) => void
// training.ts
export function modeForValue(modes: SceneMode[], v: number, eps?: number): string | null; // eps por defecto = 1e-6
export function runToEnd(t: Trainer): number[];  // pérdidas hasta done o maxSteps
export function sceneAnnouncement(what: string, effect: string, loss?: number): string; // «Tasa 0.30: la bola baja sin pasarse. Error: 0.012»
```
- Toolbar: `showScenePanel(instruction, modes, mode, switchLabel, extra?, sceneId?, scene?: SceneBase)`. Si `scene.def.param` existe, dibuja `ParamSlider`; si existe `scene.trainer`, dibuja `TrainerControls`. App pasa la escena.

Comportamiento (spec §11.1):
- Elegir un modo con `value` → `setParam(value)`, el control se mueve y se anuncia.
- Mover el control → `modeForValue` decide qué óvalo queda marcado (ninguno si no coincide).
- `setParam` con `trainState` en `running` o `paused` → `resetTraining()` y vuelve a `running` si estaba en `running`.
- Entrenar/Pausar/Reiniciar no cambian el modo. Reiniciar = `trainer.reset()`, vacía `lossHistory` y deja `idle`.
- `update(dt)`: si está en `running`, cada `framesPerStep` cuadros llama a `step()`, guarda la pérdida y llama a `onTrain`; al llegar a `done` o a `maxSteps` → `done`.
- Con movimiento reducido, `train()` usa `runToEnd` y salta al estado final.
- aria-live: `sceneAnnouncement` al cambiar el parámetro y al terminar (`done`); durante el entrenamiento, como mucho un anuncio cada 2 s.

- [ ] **Step 1: Pruebas que fallan** (`training.test.ts`), con un `Trainer` falso cuya pérdida baja 10 % por paso, `framesPerStep: 2` y `maxSteps: 30`:
  - `modeForValue([{id:'s',value:0.05},{id:'g',value:0.3}], 0.3)` → `'g'`; con `0.31` → `null`.
  - `runToEnd completa sin pasar de maxSteps` → longitud ≤ 30 y estrictamente decreciente.
  - `sceneAnnouncement('Tasa 0.30','la bola baja', 0.0123)` → `'Tasa 0.30: la bola baja. Error: 0.012'`.
  - **`cambiar el parámetro reinicia`**: con una subclase mínima de `SceneBase` (o la lógica extraída a una clase `TrainingState` en `training.ts`, si `SceneBase` necesita WebGL para construirse): `train()`, 3 pasos, `setParam(x)` → `lossHistory.length === 0` y estado `running`.
- [ ] **Step 2:** `npx vitest run tests/training.test.ts` → FAIL.
- [ ] **Step 3:** Implementa `training.ts`. Si `SceneBase` no se puede instanciar en Node, pon el estado en una clase pura `TrainingState` dentro de `training.ts` y que `SceneBase` la use.
- [ ] **Step 4:** Implementa la UI:
  - `ParamSlider`: `<input type="range">` nativo con `<label>`. Pista como regla impresa (marcas en `PALETTE.ink`), valor en `FONT_HAND` color `PALETTE.blue` y flechas de teclado nativas.
  - `TrainerControls`: tres `<button>` con `aria-pressed`, más un `<canvas>` de 220×90 CSS px (×dpr) con ejes en tinta, curva en `PALETTE.red` y el punto actual en `PALETTE.blue`. El canvas lleva `role="img"` y un `aria-label` que se actualiza con la última pérdida.
- [ ] **Step 5:** `npm run test` → PASS. `npm run build` → OK.
- [ ] **Step 6:** Commit `feat: parámetro, preajustes y controles de entrenamiento`.

### Task 7: Escena A-02 — Regresión lineal (capítulo 2)

**Files:**
- Create: `src/scenes/builders/a02.ts`, `public/content/figures/a-02.svg`.
- Modify: `resumen/resumen.md` (capítulo 2), `public/content/scenes.json`, `public/content/glossary.json`, `src/scenes/SceneRegistry.ts`.

**Contenido fijado:**
- Markdown: `## Capítulo 2. Ajustar una recta` y `### Regresión lineal {#regresion-lineal}`. Va en este orden: intuición (analogía: tensar un hilo entre clavos para que pase lo más cerca de todos), qué es un residuo, qué mide el error cuadrático medio, `**Intuición:**`, `**Ojo:**` (una recta no sirve si la relación es curva) y, al final, un bloque `ecuacion` con `ŷ = w · x + b` y `ECM = (1/n) Σ (yᵢ − ŷᵢ)²`.
- `scenes.json`: `id "A-02"`, `section "regresion-lineal"`, `priority "MVP"`, figura 2 `figures/a-02.svg`.
  - Pie: «Cada esfera es un dato; los segmentos naranja son el error de cada punto. Simplificación: 24 datos y una sola variable de entrada».
  - `timeScale`: «Cada paso mostrado es una actualización de la recta».
  - `param`: `{ id: "ruido", label: "Ruido de los datos", min: 0, max: 0.5, step: 0.01, default: 0.2 }`.
  - Modos-preajuste: `poco` (0.05, «Poco ruido»), `medio` (0.2, «Ruido medio», default), `mucho` (0.45, «Mucho ruido»).
- Piezas (n · id · nombre): 1 `datos` Datos · 2 `recta` Recta del modelo · 3 `residuos` Residuos (removable) · 4 `pendiente` Pendiente (w) · 5 `intercepto` Intercepto (b) · 6 `ejes` Ejes. Cada una con `card`, `tech` y, cuando aplique, `today`.
- Datos: `noisyLine(7, 24, 0.6, 0.2, ruido)`. Entrenador: `linregStep` con `lr = 0.5` desde `{w:0,b:0}`, `framesPerStep 4`, `maxSteps 150`, `done` cuando el cambio de ECM < 1e-6.
- Al cambiar el ruido se regeneran los datos con la misma semilla (cambia solo la amplitud) y el entrenamiento se reinicia.
- Al menos un flujo de partículas: partículas azules que recorren la recta de izquierda a derecha («la predicción»).
- Glosario: añade Regresión lineal, Residuo, Error cuadrático medio, Pendiente, Intercepto, Modelo y Dato con una frase cada uno.

- [ ] **Step 1:** Escribe el capítulo en `resumen.md` y la entrada en `scenes.json`. Ejecuta `npm run build:book && npm run check` → el check debe fallar porque falta `figures/a-02.svg`.
- [ ] **Step 2:** Dibuja el SVG en el estilo de tinta: trazo `#1e2630`, rayado a 45° en `#7a8796`, acento `#4f5ff2`, error `#f26a1b` y números de llamada **como trazos** (`<path>`, sin `<text>` en Caveat, por la lección 5). `npm run check` → OK.
- [ ] **Step 3:** Implementa `class A02 extends SceneBase` en `a02.ts`:
  - Diorama sobre base blanca con lados rayados.
  - Esferas con `InkKit`.
  - Recta como tubo delgado.
  - Residuos como segmentos naranja que se actualizan cada paso.
  - Marcas de pendiente e intercepto que se mueven con `w` y `b`.
  - `paramHooks.announce` explica el efecto: con más ruido, la recta ajusta peor y el error final sube.
  - Regístrala en `BUILDERS` como `'A-02': A02`.
- [ ] **Step 4:** `npm run build` → OK, sin avisos de `verifyParts` en la consola de dev.
- [ ] **Step 5:** Verifica en el navegador con `npm run dev`:
  1. `#p=<página de A-02>` abre la escena.
  2. «Ver en 3D» → la escena emerge del papel.
  3. Entrenar → la recta gira hasta ajustarse y la curva baja.
  4. Mover el ruido → el óvalo y el texto de aria-live cambian y el entrenamiento se reinicia.
  5. Tocar la pieza 3 → se resalta en la leyenda y se abre su ficha.
  6. Explosionado y retirar los residuos funcionan.
  7. Pasar la hoja → la escena se pliega.

  Usa `window.libro.pump(n)` si la pestaña está oculta.
- [ ] **Step 6:** Commit `feat: escena A-02 regresión lineal`.

### Task 8: Escena A-03 — Descenso del gradiente (capítulo 3)

**Files:**
- Create: `src/scenes/builders/a03.ts`, `public/content/figures/a-03.svg`.
- Modify: `resumen/resumen.md` (capítulo 3), `public/content/scenes.json`, `public/content/glossary.json`, `src/scenes/SceneRegistry.ts`.

**Contenido fijado:**
- Markdown: `## Capítulo 3. Bajar la cuesta del error` y `### Descenso del gradiente {#descenso-del-gradiente}`. Analogía: bajar un cerro con niebla, sintiendo la pendiente con los pies. Después, `**Intuición:**` (el tamaño del paso es la tasa de aprendizaje), `**Ojo:**` (un paso demasiado grande se pasa del valle y puede salirse) y, al final, `ecuacion` con `w ← w − η · ∂E/∂w`.
- `scenes.json`: `id "A-03"`, `section "descenso-del-gradiente"`, figura 3.
  - Pie: «Una bola rueda cuesta abajo por la superficie del error. Simplificación: solo dos pesos; un modelo real tiene miles o millones».
  - `timeScale`: «1 paso = 1 actualización de los pesos».
  - `instruction`: «Mueve la tasa de aprendizaje (3) y mira si la bola se pasa del valle».
  - `param`: `{ id: "tasa", label: "Tasa de aprendizaje", min: 0.01, max: 1.1, step: 0.01, default: 0.3 }`.
  - Modos-preajuste: `small` (0.02, «Paso pequeño»), `good` (0.3, «Paso adecuado», default), `big` (0.95, «Paso grande»).
- Piezas: 1 `superficie` Superficie del error · 2 `bola` Pesos actuales · 3 `gradiente` Gradiente (flecha naranja; la llamada 3 lleva al control) · 4 `valle` Mínimo · 5 `rastro` Pasos anteriores (removable).
- Superficie: malla de `bowlLoss(BOWL_A03, …)` en `w1 ∈ [−1,1.6]` y `w2 ∈ [−1.4,1.2]`, con rayado y curvas de nivel en tinta. Inicio `(−0.8, 0.9)`.
- Entrenador: `bowlStep`, `framesPerStep 10` (la bola se interpola entre pasos), `maxSteps 80`, `done` si la pérdida < 1e-3 o `diverged`. Si diverge, la bola se detiene en el borde y se anuncia: «Paso grande: la bola se salió del valle».
- Flujo: partículas azules a lo largo del rastro de pasos.
- Glosario: añade Gradiente, Descenso del gradiente, Tasa de aprendizaje, Función de pérdida, Mínimo, Peso, Época e Hiperparámetro.

- [ ] **Step 1:** Escribe el capítulo y la entrada. `npm run build:book && npm run check` → falla porque falta el SVG.
- [ ] **Step 2:** Dibuja el SVG con las mismas reglas que A-02. `npm run check` → OK.
- [ ] **Step 3:** Implementa `class A03 extends SceneBase`. La geometría de la superficie se construye una vez con `BufferGeometry`; nunca se reconstruye por cuadro. Regístrala como `'A-03': A03`.
- [ ] **Step 4:** `npm run build` → OK.
- [ ] **Step 5:** Verifica en el navegador:
  - Los tres preajustes se comportan distinto: el pequeño es lento, el adecuado converge y el grande oscila o se sale.
  - Ningún valor muestra `NaN`.
  - La curva de pérdida va sincronizada con la bola.
  - Con `prefers-reduced-motion` (`resize_window`/emulación o la preferencia del sistema), Entrenar salta al estado final.
- [ ] **Step 6:** Commit `feat: escena A-03 descenso del gradiente`.

### Task 9: Cierre del piloto — memoria, rendimiento, documentación y comparación

**Files:**
- Create: `TRAZABILIDAD.md`.
- Modify: `README.md`, `resumen/resumen.md` (sección `## Fuentes`).

- [ ] **Step 1: Memoria.** Abre y cierra A-02 y A-03 tres veces seguidas, con el entrenamiento en marcha al pasar la hoja. Compara `window.libro.debug().memory` (geometrías y texturas) antes y después: deben ser iguales. Comprueba también que no queda ningún bucle de entrenamiento activo.
- [ ] **Step 2: Rendimiento.** Con una escena abierta y entrenando, mide los fps durante 10 s (por ejemplo, con un contador `requestAnimationFrame` desde `javascript_tool`): ≥ 55 en escritorio. Haz lo mismo en la emulación móvil (`resize_window` preset `mobile`) e informa del valor (≥ 30 como referencia; la medición real en un teléfono queda pendiente para la persona).
- [ ] **Step 3: Fuentes.** En `## Fuentes`, con enlaces, va toda referencia usada para los capítulos 2 y 3. Ejemplos de candidatas válidas: un curso abierto o una documentación pública (como el curso intensivo de ML de Google o la documentación de scikit-learn) usados solo para comprobar conceptos, nunca para copiar texto. Cualquier dato histórico no verificado lleva `[Por verificar]`.
- [ ] **Step 4: Documentación.**
  - `TRAZABILIDAD.md`: una tabla con cada ID cubierto en este plan (RF-IA-01, 02, 03, 04, 07 parcial y 08; RNF-IA-01 y 02; S-A02 y S-A03; lecciones 1–5 y 10) → archivo o función. Marca como **Propuesta** lo que no esté en el brief: Vitest, `check-content.mjs`, `redText` y la mesa de pizarra.
  - `README.md` como escaparate: captura de A-03, enlace al sitio, sección «Cómo está hecho» y el crédito al lector del motor.
  - Sin ninguna atribución a una IA.
- [ ] **Step 5: Comparación visual.** Haz una captura del pliego de A-03 con la escena emergida y otra de una escena del libro del motor (https://danieelrc.github.io/Libro_Funcionamiento_De_Un_Motor/). Comprueba la misma estructura visual: contorno, rayado, llamadas manuscritas, pie de figura y partículas. Guarda las dos capturas en `docs/capturas/`.
- [ ] **Step 6:** `npm run build` → OK. Commit `docs: trazabilidad y README del piloto`.
- [ ] **Step 7: Punto de revisión.** Presenta a la persona las capturas, los IDs cubiertos y lo pendiente. **No hagas push** hasta que lo pida; recuérdale activar Pages con el origen «GitHub Actions» antes del primer push.
