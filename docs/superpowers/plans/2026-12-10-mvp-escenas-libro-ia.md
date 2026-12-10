# Libro IA 3D — Plan 2: escenas A-01, A-04, A-09 y A-10

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Completar el resto de escenas MVP del libro: qué es aprender de datos (A-01), regresión logística (A-04), la neurona y la red (A-09) y la retropropagación (A-10). Además, ampliar el glosario a ≥ 40 términos y pulir dos defectos que dejó el piloto.

**Architecture:** Igual que en el Plan 1. Cada escena es una entrada de `scenes.json` más un builder `src/scenes/builders/aNN.ts` que extiende `SceneBase`. Los algoritmos son funciones puras en `src/ml/`, probadas con Vitest. Los entrenadores implementan `Trainer` (`src/scenes/training.ts`). A-09 y A-10 comparten la geometría de la red en un solo módulo, `src/scenes/parts/network.ts`, que también usará el explorador del Plan 3 (lección 3: una sola fuente de medidas).

**Tech Stack:** three 0.187, gsap 3.15, Vite 8 en un solo archivo, TypeScript 7 estricto y Vitest.

**Spec:** `docs/superpowers/specs/2026-12-09-libro-ia-3d-design.md` (§7: tabla de escenas MVP; §11: decisiones). Brief: `docs/brief.md`. Las escenas A-02 (`a02.ts`) y A-03 (`a03.ts`) ya existen y son la referencia de calidad y estructura.

## Global Constraints

- Repo `C:\Users\rodri\LibroIA3D`. Trabaja en una rama `mvp-escenas` que sale de `main`. **No hagas push.**
- **Autoría:** ningún commit, README, crédito ni `TRAZABILIDAD.md` lleva `Co-Authored-By` ni ninguna atribución a una IA.
- Paleta (`PALETTE` en `src/config.ts`):
  - papel `#f5f7fa`, tinta `#1e2630`, `inkSoft` `#56616f`;
  - rayado `#7a8796`, solo para rayado y trazos;
  - acento de datos `blue` `#4f5ff2`;
  - error `red` `#f26a1b`, solo en trazos, partículas y 3D; su texto va en `redText` `#b5490c`;
  - mesa `#2a3038`.
  - `hatch` y `red` nunca se usan para texto.
- La segunda clase de datos se dibuja en gris tinta (`inkSoft`) y la primera en `blue`. El naranja es solo para errores y gradientes.
- Datos sintéticos con semilla fija, siempre con `rng(seed)` de `src/ml/rng.ts` (RF-IA-03). Sin librerías de ML. Cómputo por cuadro ≤ ~2 ms; geometría construida una sola vez; sin asignaciones de memoria por cuadro.
- Texto original en español de México, con frases cortas y una analogía por concepto. Nada copiado. Ninguna cifra ni fecha histórica sin fuente; lo que no se pueda verificar se marca `[Por verificar]`. Se dice «presiona» o «toca», nunca «pulsa».
- Las ecuaciones van solo en un bloque `ecuacion`, siempre después de la intuición. El párrafo que explica los símbolos va justo antes del bloque.
- Cada pie de figura incluye «Simplificación: …» (RNF-IA-02).
- `section` de `scenes.json` = `{#id}` del Markdown. IDs de pieza en slug sin tildes. Figuras en minúscula (`a-04.svg`). Las llamadas del SVG son trazos (`<path>`), sin `<text>`.
- **Numeración de capítulos (decisión de este plan):** consecutiva, 1 a 6. Las escenas conservan sus IDs (A-09, A-10).

  | Cap. | Título | `{#id}` | Escena |
  |---|---|---|---|
  | 1 | Aprender de ejemplos | `aprender-de-datos` | A-01 |
  | 2 | Ajustar una recta (ya existe) | `regresion-lineal` | A-02 |
  | 3 | Bajar la cuesta del error (ya existe) | `descenso-del-gradiente` | A-03 |
  | 4 | Separar en dos grupos | `regresion-logistica` | A-04 |
  | 5 | La neurona y la red | `red-neuronal` | A-09 |
  | 6 | Corregir el error hacia atrás | `retropropagacion` | A-10 |

  Orden en `resumen.md`: Introducción, 1, 2, 3, 4, 5, 6, Fuentes. Los capítulos de F2 (k-NN, árboles, etc.) se insertarán más adelante y renumerarán estos.
- **Modos (spec §11.1):**
  - En A-04 los modos son preajustes del parámetro (`value`).
  - En A-01, A-09 y A-10 los modos son **vistas** sin `value`: cambian qué se muestra o qué flujo se anima y pueden tener efectos en `onMode`. El parámetro es independiente de esos modos.
- API de escena (de `src/scenes/SceneBase.ts` y `training.ts`; ver `a02.ts`/`a03.ts`):
  - `this.trainer = …` y `this.paramHooks = {format, announce, onChange}` se asignan en `build()`. Nunca declares `trainer` como campo de la subclase (TS2610).
  - `onChange(v)` aplica el valor, de modo que el siguiente `trainer.reset()` arranca con él.
  - Los hooks opcionales son `calloutDir`, `calloutShown`, `calloutExtra` y `fitScale`. El campo `camera` de `scenes.json` **no se usa**: encuadra con `fitScale` y con desplazamientos del modelo, como `a03.ts`.
- Comprobación visual obligatoria en el navegador integrado, en escritorio 1280×800 y en emulación móvil. Con la escena levantada deben verse el pie de figura y la instrucción. Usa `window.libro.pump(n)` si el panel está oculto y vuelve después al viewport de escritorio.
- Si un umbral numérico de una prueba (pérdida final, exactitud) no se cumple con los valores fijados, ajusta solo `lr`, `maxSteps` o la semilla, nunca la prueba, y anótalo en el informe.
- `npm run build` regenera `public/content/book.json`. Haz commit de ese archivo solo si cambió el contenido.

## Review Focus

1. **Error en la retropropagación:** un signo o un índice mal en `mlpGrad` entrena «más o menos» y engaña a la vista. Se espera que el gradiente analítico coincida con el numérico. → `mlp.test.ts › gradiente analítico = numérico` (Task 1).
2. **Tasa grande en A-10:** con `lr = 2.0` la pérdida puede oscilar, pero nunca debe dar `NaN` ni `Infinity`. → `mlp.test.ts › lr 2.0 nunca produce NaN` (Task 1).
3. **A-01 con un solo ejemplo, o con ejemplos de una sola clase:** el umbral aprendido no puede ser `NaN` y debe predecir esa clase. → `threshold.test.ts › una sola clase vista` (Task 1).
4. **Umbral extremo en A-04** (0.1 / 0.9): los conteos de aciertos y errores deben ser coherentes (suman `n`), sin divisiones entre cero. → `logreg.test.ts › confusión suma n en umbrales extremos` (Task 1).
5. **Pasar la hoja con A-10 entrenando:** la textura de la frontera (`DataTexture`) y los tubos se liberan; la memoria vuelve a su valor inicial tras 3 vueltas. → paso de memoria de la Task 7.

---

### Task 1: Algoritmos y datos para las cuatro escenas

**Files:**
- Modify: `src/ml/datasets.ts`
- Create: `src/ml/threshold.ts`, `src/ml/logreg.ts`, `src/ml/mlp.ts`
- Test: `tests/ml/threshold.test.ts`, `tests/ml/logreg.test.ts`, `tests/ml/mlp.test.ts`

**Interfaces (Produces):**
```ts
// datasets.ts (se añaden; noisyLine no cambia)
export interface Pt1 { x: number; label: 0 | 1 }
export interface Pt2 { x1: number; x2: number; label: 0 | 1 }
/** x en [0,1]; label = x > boundary, con probabilidad `flip` de invertirse. */
export function labeled1D(seed: number, n: number, boundary: number, flip: number): Pt1[];
/** Dos nubes gaussianas en [-1,1]²: clase 0 centrada en (-c, -c·0.75), clase 1 en (c, c·0.75); n/2 cada una. */
export function twoBlobs(seed: number, n: number, c: number, spread: number): Pt2[];
/** Cuatro nubes en las esquinas (±0.55, ±0.55); clase 1 si los signos difieren (XOR). n/4 por nube. */
export function xorBlobs(seed: number, n: number, spread: number): Pt2[];

// threshold.ts — A-01
/** Umbral que minimiza los errores de entrenamiento (barrido de puntos medios). Una sola clase → 1 si todo es 0, 0 si todo es 1. Vacío → 0.5. */
export function fitThreshold(pts: Pt1[]): number;
export function accuracy1D(pts: Pt1[], t: number): number; // fracción con (x > t) === label

// logreg.ts — A-04
export interface LogReg { w1: number; w2: number; b: number }
export const sigmoid: (z: number) => number;
export function logLoss(pts: Pt2[], m: LogReg): number;               // entropía cruzada media; p recortada a [1e-7, 1-1e-7]
export function logregStep(pts: Pt2[], m: LogReg, lr: number): LogReg;  // gradiente medio de logLoss
export function predictProb(m: LogReg, x1: number, x2: number): number;
export function confusion(pts: Pt2[], m: LogReg, threshold: number): { tp: number; tn: number; fp: number; fn: number };

// mlp.ts — A-09 y A-10: red 2-3-1, tanh en la oculta, sigmoide en la salida
export interface Mlp { W1: Float64Array /*3×2, fila por neurona*/; b1: Float64Array /*3*/; W2: Float64Array /*3*/; b2: number }
export interface Forward { z1: Float64Array; a1: Float64Array; z2: number; out: number }
export const MLP_HIDDEN = 3;
export function mlpInit(seed: number, scale?: number): Mlp;            // pesos ~ U(-scale, scale), scale por defecto 1
export function mlpForward(m: Mlp, x1: number, x2: number, out?: Forward): Forward;
export function mlpLoss(m: Mlp, pts: Pt2[]): number;                   // entropía cruzada media, recortada como logLoss
export function mlpGrad(m: Mlp, pts: Pt2[]): Mlp;                      // gradiente medio con la misma forma que Mlp
export function mlpStep(m: Mlp, pts: Pt2[], lr: number): Mlp;          // m − lr·grad (objeto nuevo)
export const A09_NET: Mlp;   // pesos fijos legibles para A-09 (ver Task 5)
export const A10_INIT_SEED: number; // semilla de mlpInit con la que la prueba de convergencia pasa (3 si funciona)
```

- [ ] **Step 1: Pruebas que fallan.**
  - `threshold.test.ts`:
    - `labeled1D(5, 40, 0.55, 0)` es idéntico en dos llamadas.
    - Sin ruido, `accuracy1D(pts, fitThreshold(pts)) === 1`.
    - **`una sola clase vista`:** con `[{x:0.3,label:0}]` el umbral es finito y `accuracy1D` = 1. Lo mismo con un solo punto de clase 1 y con el arreglo vacío (devuelve 0.5).
    - Con `flip = 0.1` y 40 puntos de entrenamiento, el umbral aprendido supera en exactitud al umbral fijo 0.4 sobre `labeled1D(99, 200, 0.55, 0.1)`.
  - `logreg.test.ts`:
    - Con `twoBlobs(11, 30, 0.4, 0.25)`, 200 pasos de `logregStep` con `lr = 1.0` desde `{0,0,0}` dan exactitud ≥ 0.9 con umbral 0.5.
    - `logLoss` no aumenta entre pasos.
    - **`confusión suma n en umbrales extremos`:** para los umbrales 0.1, 0.5 y 0.9, `tp+tn+fp+fn === 30`, y al subir el umbral `fp` no aumenta.
  - `mlp.test.ts`:
    - **`gradiente analítico = numérico`:** con `mlpInit(3)` y `xorBlobs(7, 24, 0.12)`, cada componente de `mlpGrad` coincide con la diferencia central (h = 1e-5) con error relativo < 1e-4.
    - Con `lr = 0.5` y como máximo 400 pasos, `mlpStep` alcanza exactitud ≥ 0.9 en ese conjunto. La prueba usa `mlpInit(A10_INIT_SEED)`: si 3 no converge, cambia `A10_INIT_SEED` y deja un comentario con el motivo.
    - **`lr 2.0 nunca produce NaN`:** 400 pasos con `lr = 2.0` dan pérdidas y pesos finitos.
    - `mlpForward` con `out` reutilizado devuelve el mismo objeto (sin asignar memoria).
- [ ] **Step 2:** `npx vitest run tests/ml` → FAIL (faltan los módulos).
- [ ] **Step 3:** Implementa las firmas.
  - `mlpForward` reutiliza `out` si se le pasa.
  - `mlpGrad` aplica la regla de la cadena explícita: δ2 = out − y; δ1ⱼ = δ2·W2ⱼ·(1 − a1ⱼ²).
  - `A09_NET` lleva pesos legibles, de magnitud entre 0.3 y 2.0, con al menos un peso negativo y uno grande, para que el grosor de los tubos varíe a la vista.
- [ ] **Step 4:** `npx vitest run tests/ml` → PASS. `npx tsc --noEmit` limpio.
- [ ] **Step 5:** Commit `feat: datos y algoritmos para A-01, A-04, A-09 y A-10`.

### Task 2: Pulido heredado del piloto

**Files:** Modify `src/scenes/builders/a02.ts`, `src/styles.css` y, solo si hace falta, `src/ui/Toolbar.ts`.

Defectos que dejó el Plan 1, comprobados en el navegador:
- (P1) En la vista de libro, el modelo de A-02 se sale de la pantalla por arriba y por la derecha (su tablero trasero es alto).
- (P2) En escritorio, el panel de la escena tapa parte del pie de figura impreso de A-03.

- [ ] **Step 1:** Reproduce los dos defectos en el navegador. Abre `#p=7` y `#p=11` a 1280×800, presiona «Ver en 3D» y toma una captura de cada uno.
- [ ] **Step 2:** P1: reduce `fitScale` y/o baja o mueve el modelo en `a02.ts`, como se hizo en `a03.ts`, hasta que el modelo entero quepa con el pie visible.
- [ ] **Step 3:** P2: en escritorio, el panel no debe tapar el pie impreso con la escena levantada. Opción preferida: colocar el panel en un costado o limitar su altura en `styles.css`, sin tocar el móvil (ahí ya está limitado a 38vh).
- [ ] **Step 4:** Comprueba en el navegador A-02 y A-03, en escritorio y en emulación móvil: modelo entero, pie e instrucción visibles y llamadas separadas. `npm run build` → OK.
- [ ] **Step 5:** Commit `fix: encuadre de A-02 y panel que tapaba el pie de figura`.

### Task 3: Escena A-01 — Aprender de ejemplos (capítulo 1)

**Files:**
- Create: `src/scenes/builders/a01.ts`, `public/content/figures/a-01.svg`, `tests/a01.test.ts`.
- Modify: `resumen/resumen.md`, `public/content/scenes.json`, `public/content/glossary.json`, `src/scenes/SceneRegistry.ts`.

**Interfaces:** consume `labeled1D`, `fitThreshold` y `accuracy1D` (Task 1). Exporta, para la prueba, la función pura `a01State(k: number): { learned: number; hand: number; accLearned: number; accHand: number }`.

**Contenido fijado:**
- Markdown: `## Capítulo 1. Aprender de ejemplos` y `### Qué es aprender de datos {#aprender-de-datos}`. El capítulo va antes del capítulo 2.
  - Analogía: aprender a reconocer si una fruta está madura viendo muchas frutas, en lugar de seguir una regla que alguien escribió.
  - Contenido, en este orden:
    1. qué es un programa con reglas escritas a mano;
    2. qué es aprender de ejemplos (datos → modelo → predicción);
    3. IA, aprendizaje automático y aprendizaje profundo como círculos anidados, en una frase cada uno y sin fechas;
    4. `**Intuición:**`;
    5. `**Ojo:**` (con pocos ejemplos el modelo aprende mal);
    6. `**Hoy:**` (muchos sistemas que usas aprenden de ejemplos; sin cifras).
  - Sin bloque de ecuación.
- `scenes.json`:
  - `id "A-01"`, `section "aprender-de-datos"`, figura 1 `figures/a-01.svg`.
  - Pie: «Cada esfera es una fruta: más a la derecha, más color. Simplificación: un solo dato por fruta y dos clases».
  - `timeScale`: «Cada esfera nueva es un ejemplo visto».
  - `instruction`: «Cambia entre la regla escrita y aprender de ejemplos, y mueve cuántos ejemplos ve el modelo».
  - `param`: `{ id: "ejemplos", label: "Ejemplos vistos", min: 1, max: 40, step: 1, default: 8 }`.
  - Modos (vistas, sin `value`): `regla` («Programar una regla») y `ejemplos` («Aprender de ejemplos», default). Sin `trainer`.
- Piezas: 1 `datos` Datos · 2 `regla` Regla escrita a mano · 3 `modelo` Modelo aprendido · 4 `prediccion` Predicción · 5 `regla-umbral` Línea de corte (removable).
- Datos:
  - Entrenamiento: los primeros `k` de `labeled1D(5, 40, 0.55, 0.1)`.
  - Prueba: `labeled1D(99, 200, 0.55, 0.1)`.
  - Regla a mano: umbral fijo 0.4.
- Vista:
  - Una regla graduada sobre el diorama con esferas de 2 colores: clase 1 «madura» en `blue`, clase 0 en `inkSoft`.
  - Una placa de corte vertical en el umbral activo, que es el aprendido o el de la regla según el modo.
  - Las predicciones erróneas sobre los datos de prueba se marcan con un anillo naranja.
  - Al cambiar `k`, las esferas nuevas aparecen escalonadas (con gsap; con movimiento reducido, sin animación).
- `announce`: «Ejemplos 8: el modelo acierta 87 %; la regla escrita, 74 %» (con los valores reales).
- Flujo: partículas azules de los datos hacia la placa del modelo en el modo `ejemplos`.
- Glosario: añade Inteligencia artificial, Aprendizaje automático, Aprendizaje profundo, Ejemplo de entrenamiento, Predicción, Clase, Umbral y Datos de prueba.

- [ ] **Step 1: Prueba que falla** `tests/a01.test.ts`:
  - `a01State(40).accLearned >= a01State(40).accHand`;
  - `a01State(1)` da valores finitos;
  - `a01State(k)` es determinista.
  
  `npx vitest run tests/a01.test.ts` → FAIL.
- [ ] **Step 2:** Escribe el capítulo y la entrada de `scenes.json`. `npm run build:book && npm run check` → falla porque falta el SVG.
- [ ] **Step 3:** Dibuja el SVG en el estilo de tinta. `npm run check` → OK.
- [ ] **Step 4:** Implementa `a01State` y `class A01 extends SceneBase`, y registra `'A-01': A01`. La prueba → PASS. `npm run build` → OK.
- [ ] **Step 5:** Verifica en el navegador:
  - los dos modos cambian la placa y los anillos;
  - el control cambia los ejemplos y el aria-live;
  - fichas, explosionado y pieza retirable funcionan;
  - la escena se pliega al pasar la hoja;
  - pie e instrucción visibles.
- [ ] **Step 6:** Commit `feat: escena A-01 aprender de ejemplos`.

### Task 4: Escena A-04 — Regresión logística (capítulo 4)

**Files:**
- Create: `src/scenes/builders/a04.ts`, `public/content/figures/a-04.svg`, `tests/a04.test.ts`.
- Modify: `resumen/resumen.md`, `scenes.json`, `glossary.json`, `SceneRegistry.ts`.

**Interfaces:**
- Consume `twoBlobs`, `logregStep`, `logLoss`, `predictProb` y `confusion` (Task 1).
- Exporta `class LogRegTrainer implements Trainer` (constructor `(threshold: number)`; el umbral no afecta el entrenamiento, solo la vista y el anuncio) y `thresholdEffect(t: number, c: {tp,tn,fp,fn}): string`.

**Contenido fijado:**
- Markdown: `## Capítulo 4. Separar en dos grupos` y `### Regresión logística {#regresion-logistica}`.
  - Analogía: un filtro de correo que da una probabilidad de «basura» y una raya decide a partir de qué probabilidad se aparta.
  - Orden:
    1. de recta a probabilidad (la curva en S);
    2. la frontera de decisión;
    3. el umbral y los dos tipos de error (falso positivo y falso negativo);
    4. `**Intuición:**`;
    5. `**Ojo:**` (bajar el umbral atrapa más casos, pero también más falsas alarmas);
    6. el párrafo de los símbolos;
    7. el bloque `ecuacion` con `p = σ(w₁x₁ + w₂x₂ + b)`, `σ(z) = 1 / (1 + e⁻ᶻ)` y la pérdida de entropía cruzada en una línea.
- `scenes.json`:
  - `id "A-04"`, `section "regresion-logistica"`, figura 4.
  - Pie: «Las esferas azules y grises son dos clases; la superficie en S es la probabilidad. Simplificación: dos datos por ejemplo y 30 ejemplos».
  - `timeScale`: «1 paso = 1 actualización de los pesos».
  - `param`: `{ id: "umbral", label: "Umbral de decisión", min: 0.1, max: 0.9, step: 0.01, default: 0.5 }`.
  - Modos-preajuste: `bajo` (0.3, «Umbral bajo»), `medio` (0.5, «Umbral medio», default), `alto` (0.7, «Umbral alto»).
- Piezas: 1 `datos` Datos (dos clases) · 2 `superficie` Probabilidad (superficie sigmoide) · 3 `frontera` Frontera de decisión (plano vertical donde p = umbral) · 4 `errores` Errores (anillos naranja, removable) · 5 `pesos` Pesos (flecha normal a la frontera).
- Datos: `twoBlobs(11, 30, 0.4, 0.25)`. Entrenador: `logregStep` con `lr = 1.0` desde `{0,0,0}`, `framesPerStep 4`, `maxSteps 200`; `done` cuando el cambio de pérdida es < 1e-5.
- Vista:
  - superficie `p(x1,x2)` como malla de 24×24 con rayado, actualizada en sitio cada paso (sin reconstruir la geometría);
  - frontera como plano en la curva de nivel p = umbral;
  - anillos naranja en los mal clasificados.
- `announce`: «Umbral 0.30: 2 falsas alarmas, 0 casos perdidos».
- Flujo: partículas azules que suben de cada dato a su altura en la superficie.
- Glosario: añade Clasificación, Regresión logística, Probabilidad, Función sigmoide, Frontera de decisión, Falso positivo, Falso negativo y Entropía cruzada.

- [ ] **Step 1: Prueba que falla** `tests/a04.test.ts`:
  - `runToEnd(new LogRegTrainer(0.5))` es decreciente y termina con pérdida < 0.35;
  - `thresholdEffect` con los umbrales 0.3 y 0.7 menciona falsas alarmas y casos perdidos coherentes con `confusion`;
  - nunca hay `NaN`.
  
  → FAIL.
- [ ] **Step 2:** Escribe el capítulo y la entrada de `scenes.json`. `npm run check` → falla por el SVG.
- [ ] **Step 3:** SVG. `npm run check` → OK.
- [ ] **Step 4:** Implementa `LogRegTrainer`, `thresholdEffect` y `A04`, y registra `'A-04': A04`. La prueba → PASS. `npm run build` → OK.
- [ ] **Step 5:** Verifica en el navegador:
  - al entrenar, la superficie se inclina y la frontera gira hasta separar las nubes;
  - los preajustes mueven la frontera y los anillos;
  - la curva de pérdida va sincronizada;
  - con movimiento reducido salta al final;
  - pie visible.
- [ ] **Step 6:** Commit `feat: escena A-04 regresión logística`.

### Task 5: Geometría compartida de la red y escena A-09 (capítulo 5)

**Files:**
- Create: `src/scenes/parts/network.ts`, `src/scenes/builders/a09.ts`, `public/content/figures/a-09.svg`, `tests/a09.test.ts`.
- Modify: `resumen/resumen.md`, `scenes.json`, `glossary.json`, `SceneRegistry.ts`.

**Interfaces (Produces, para A-10 y el Plan 3):**
```ts
// network.ts — la única fuente de medidas de la red 2-3-1
export const NET_LAYOUT: { layerX: readonly [number, number, number]; spacingY: number; neuronR: number; tubeMin: number; tubeMax: number };
export function neuronPos(layer: 0 | 1 | 2, i: number, out?: THREE.Vector3): THREE.Vector3;
export interface NetView {
  group: THREE.Group;
  neurons: THREE.Mesh[][];          // [capa][i]
  tubes: THREE.Mesh[];              // orden: W1 (fila por neurona oculta, 6), luego W2 (3)
  setWeights(m: Mlp): void;          // grosor ∝ |w| (tubeMin..tubeMax), color: positivo blue, negativo inkSoft
  setActivations(f: Forward, x1: number, x2: number): void; // brillo/escala de cada neurona según su activación
  curves(): THREE.CatmullRomCurve3[]; // curvas de cada tubo, entrada → salida (para FlowParticles)
}
export function buildNetView(kit: InkKit, disposer: Disposer): NetView;
export function tubeRadius(w: number): number; // pura: tubeMin + (tubeMax − tubeMin)·min(|w|/2, 1)
```

**Contenido fijado:**
- Markdown: `## Capítulo 5. La neurona y la red` y `### La neurona y la red {#red-neuronal}`.
  - Analogía: un comité que vota; cada miembro pondera las opiniones que recibe y decide si «se activa».
  - Orden:
    1. una neurona (entradas, pesos, suma, sesgo, activación);
    2. capas;
    3. propagación hacia adelante;
    4. `**Intuición:**`;
    5. `**Ojo:**` (una neurona por sí sola solo traza fronteras rectas; las capas permiten curvas);
    6. `**Hoy:**` (las redes reales tienen muchísimas capas y pesos; sin cifras exactas, o con fuente);
    7. el párrafo de los símbolos y el bloque `ecuacion` con `a = tanh(w₁x₁ + w₂x₂ + b)` y `salida = σ(Σ vⱼ aⱼ + c)`.
- `scenes.json`:
  - `id "A-09"`, `section "red-neuronal"`, figura 5.
  - Pie: «Los tubos son pesos: más gruesos, más influencia; azul suma, gris resta. Simplificación: 2 entradas, 3 neuronas ocultas y 1 salida; una red real tiene miles o millones de pesos».
  - `timeScale`: «Una pasada del dato de izquierda a derecha».
  - `param`: `{ id: "entrada", label: "Valor de la entrada x₁", min: -1, max: 1, step: 0.05, default: 0.5 }`.
  - Modos (vistas): `neurona` («Una neurona»: solo se ven las entradas, una neurona oculta y sus pesos; el resto queda en fantasma) y `red` («Red completa», default). Sin `trainer`.
- Piezas: 1 `entradas` Entradas · 2 `pesos` Pesos · 3 `neurona` Neurona (suma + activación) · 4 `capa-oculta` Capa oculta · 5 `salida` Salida · 6 `sesgo` Sesgo (removable: al retirarlo, b1 y b2 valen 0 y la salida cambia).
- Red: `A09_NET` con `x₂ = 0.3` fijo. Al mover `x₁`, `setActivations` actualiza las neuronas y las partículas azules recorren los tubos de izquierda a derecha.
- `announce`: «Entrada 0.50: la salida es 0.73».
- Glosario: añade Neurona, Peso, Sesgo, Función de activación, Capa, Capa oculta, Red neuronal y Propagación hacia adelante.

- [ ] **Step 1: Pruebas que fallan** `tests/a09.test.ts`:
  - `tubeRadius(0) === NET_LAYOUT.tubeMin`;
  - `tubeRadius(-2) === tubeRadius(2) === NET_LAYOUT.tubeMax`;
  - `tubeRadius` es monótona en |w|;
  - `neuronPos` reparte las 3 neuronas ocultas simétricas respecto a y = 0.
  
  → FAIL.
- [ ] **Step 2:** Implementa `tubeRadius`, `neuronPos` y `NET_LAYOUT` → PASS. Después, `buildNetView`: los tubos se construyen una sola vez y el grosor se cambia con la escala, nunca reconstruyendo la geometría.
- [ ] **Step 3:** Escribe el capítulo, la entrada de `scenes.json`, el SVG y `A09`; registra `'A-09': A09`. `npm run check` y `npm run build` → OK.
- [ ] **Step 4:** Verifica en el navegador:
  - mover `x₁` cambia los brillos y la salida, y el aria-live lo anuncia;
  - el modo `neurona` deja en fantasma el resto;
  - al retirar el sesgo, la salida cambia;
  - pie visible y llamadas separadas.
- [ ] **Step 5:** Commit `feat: geometría de la red y escena A-09`.

### Task 6: Escena A-10 — Retropropagación (capítulo 6)

**Files:**
- Create: `src/scenes/builders/a10.ts`, `public/content/figures/a-10.svg`, `tests/a10.test.ts`.
- Modify: `resumen/resumen.md`, `scenes.json`, `glossary.json`, `SceneRegistry.ts`.

**Interfaces:**
- Consume `xorBlobs`, `mlpInit`, `mlpStep`, `mlpLoss`, `mlpForward` y `A10_INIT_SEED` (Task 1), y `buildNetView`, `NetView` y `neuronPos` (Task 5).
- Exporta `class MlpTrainer implements Trainer` (constructor `(lr: number)`) y `decisionGrid(m: Mlp, n: number, out?: Float32Array): Float32Array`, que da las probabilidades en una rejilla n×n sobre [-1,1]².

**Contenido fijado:**
- Markdown: `## Capítulo 6. Corregir el error hacia atrás` y `### Retropropagación {#retropropagacion}`.
  - Analogía: una cadena de cocineros; si el platillo sale salado, la queja viaja de regreso y cada uno corrige en proporción a cuánto sal puso.
  - Orden:
    1. el error en la salida;
    2. el reparto de la culpa hacia atrás (regla de la cadena, sin fórmulas en el texto);
    3. el ajuste de todos los pesos a la vez;
    4. repetir: épocas;
    5. `**Intuición:**`;
    6. `**Ojo:**` (con una tasa demasiado grande la red no se calma);
    7. el párrafo de los símbolos y el bloque `ecuacion` con `δ_salida = salida − y`, `δⱼ = δ_salida · vⱼ · (1 − aⱼ²)` y `w ← w − η · δ · entrada`.
- `scenes.json`:
  - `id "A-10"`, `section "retropropagacion"`, figura 6.
  - Pie: «El error (naranja) viaja de la salida hacia la entrada y ajusta cada tubo. Simplificación: 24 datos en cuatro grupos (XOR) y 13 pesos».
  - `timeScale`: «1 paso = una pasada adelante, una atrás y un ajuste».
  - `instruction`: «Presiona Entrenar y mira cómo la frontera se dobla para separar los cuatro grupos».
  - `param`: `{ id: "tasa", label: "Tasa de aprendizaje", min: 0.05, max: 2.0, step: 0.05, default: 0.5 }`.
  - Modos (vistas, filtro de qué flujo se anima): `adelante` («Adelante»: partículas azules de entrada a salida), `atras` («Atrás»: partículas naranja de salida a entrada), `actualizar` («Actualizar»: los tubos laten al cambiar de grosor) y `todo` («Todo», default). Entrenar ejecuta siempre las tres fases (spec §11.1).
- Piezas: 1 `datos` Datos (XOR) · 2 `red` Red · 3 `error` Error en la salida · 4 `gradientes` Gradientes (flujo naranja hacia atrás) · 5 `frontera` Frontera de decisión (placa de 48×48 con `DataTexture`, azul y gris según la probabilidad, con la línea p = 0.5 en tinta; removable).
- Entrenador: `MlpTrainer` con `mlpInit(A10_INIT_SEED)`, `xorBlobs(7, 24, 0.12)`, `framesPerStep 2`, `maxSteps 400`; `done` cuando la pérdida es < 0.05. La textura de la frontera se actualiza cada 5 pasos y al final, en sitio.
- `announce`: «Tasa 0.50: aprende de forma estable» / «Tasa 2.00: los pesos saltan; puede no calmarse».
- Glosario: añade Retropropagación, Regla de la cadena, Época, Tasa de aprendizaje (si no existe), Pérdida y XOR. No dupliques términos que ya existan.

- [ ] **Step 1: Pruebas que fallan** `tests/a10.test.ts`:
  - `runToEnd(new MlpTrainer(0.5))` termina con pérdida < 0.2 y sin `NaN`;
  - `decisionGrid` con `out` reutilizado devuelve el mismo arreglo, de longitud n²;
  - todos sus valores están en [0,1];
  - con `MlpTrainer(2.0)` no aparece ningún `NaN` en 400 pasos.
  
  → FAIL.
- [ ] **Step 2:** Implementa `MlpTrainer` y `decisionGrid` → PASS.
- [ ] **Step 3:** Escribe el capítulo, la entrada de `scenes.json`, el SVG y `A10`, reutilizando `buildNetView`; registra `'A-10': A10`. `npm run check` y `npm run build` → OK.
- [ ] **Step 4:** Verifica en el navegador:
  - al entrenar, los tubos cambian de grosor, los gradientes naranja viajan hacia atrás y la frontera se dobla hasta separar las cuatro nubes;
  - los modos filtran los flujos;
  - con la tasa en 2.0 no hay `NaN`;
  - con movimiento reducido salta al final;
  - pie visible.
- [ ] **Step 5:** Commit `feat: escena A-10 retropropagación`.

### Task 7: Glosario ≥ 40, fuentes, memoria y documentación

**Files:** Modify `public/content/glossary.json`, `resumen/resumen.md` (`## Fuentes`), `TRAZABILIDAD.md`, `README.md`. Create `docs/capturas/` (capturas nuevas).

- [ ] **Step 1: Glosario.**
  - Comprueba que `glossary.json` tenga ≥ 40 términos únicos, cada uno con una frase original.
  - Completa con términos usados en los capítulos 1–6 hasta llegar a 40.
  - Verifica en el navegador que aparezcan subrayados en el texto, con 3 muestras.
- [ ] **Step 2: Fuentes.** Agrega a `## Fuentes`, con enlace, las referencias que hayas abierto y comprobado para los capítulos 1, 4, 5 y 6 (por ejemplo, las páginas del curso intensivo de ML de Google sobre clasificación, regresión logística y redes neuronales). Lo que no puedas verificar se marca `[Por verificar]`.
- [ ] **Step 3: Memoria.**
  - Abre y cierra A-01, A-04, A-09 y A-10 tres veces, con A-04 y A-10 entrenando al pasar la hoja.
  - Compara `window.libro.debug().memory` antes y después: geometrías, texturas y programas iguales.
  - Comprueba que ningún entrenamiento siga avanzando.
- [ ] **Step 4: Recorrido completo.**
  - Lee el libro de principio a fin en el navegador: los 6 capítulos en orden, el índice y «Páginas con 3D» con las 6 escenas.
  - `#p=<n>` abre cada escena.
  - Los créditos muestran todas las fuentes.
  - El modo lectura (sin WebGL) muestra las 6 figuras SVG.
- [ ] **Step 5: Documentación.**
  - `TRAZABILIDAD.md`: S-A01, S-A04, S-A09 y S-A10, RF-IA-07 (completo) y la numeración de capítulos marcada como **Propuesta**.
  - `README.md`: lista de escenas y una captura nueva de A-10 en `docs/capturas/`.
  - Sin atribución a una IA.
- [ ] **Step 6:** `npm run build` → OK. Commit `docs: glosario completo, fuentes y trazabilidad del MVP de escenas`. **No hagas push.**
