# Trazabilidad — MVP de escenas (A-01, A-02, A-03, A-04, A-09 y A-10)

Estado: ✅ cubierto · ◐ parcial (ver nota) · ✋ falta comprobarlo la persona o en un dispositivo real.
**Propuesta** marca lo que no está en `docs/brief.md` (decisiones del constructor o de la revisión del diseño).

## Requisitos de IA

| ID | Estado | Dónde |
|---|---|---|
| RF-IA-01 | ✅ | `ui/ParamSlider.ts` (control con valor y marcas) + `ui/ModeSwitch.ts` (modos = preajustes del parámetro, spec §11.1); `training.ts` `modeForValue`, `sceneAnnouncement`, `AnnounceThrottle` → región `aria-live` de `ui/Toolbar.ts`. A-01: ejemplos vistos; A-02: ruido de los datos; A-03 y A-10: tasa de aprendizaje; A-04: umbral de decisión; A-09: valor de la entrada x₁ |
| RF-IA-02 | ✅ | `ui/TrainerControls.ts` (Entrenar / Pausar / Reiniciar y mini gráfica de pérdida); estado en `scenes/training.ts` `TrainingState`, avanzado por `SceneBase.update` cuadro a cuadro |
| RF-IA-03 | ✅ | `ml/rng.ts` (`rng`, `gauss` con semilla), `ml/datasets.ts` `noisyLine`; `labeled1D`, `twoBlobs`, `xorBlobs`; semillas fijas en cada escena: A-01 (`labeled1D(5…)` y `labeled1D(99…)`), A-02 (`builders/a02.ts`), A-04 (`twoBlobs(11…)`), A-10 (`xorBlobs(7…)` y `mlpInit(A10_INIT_SEED)`); A-03 parte siempre de `A03_START` y A-09 usa los pesos fijos `A09_NET` |
| RF-IA-04 | ✅ | `scripts/build-book.mjs`: bloque de código `ecuacion` → bloque «Si quieres ver la ecuación», siempre después de la intuición en `resumen/resumen.md`; `PageComposer.flow` lo dibuja |
| RF-IA-07 | ✅ | `public/content/glossary.json`: 42 términos únicos, cada uno con una definición original; `PageComposer.termRanges` subraya la primera aparición por página (39 de los 42 aparecen en el texto; Datos de prueba, Ejemplo de entrenamiento e Hiperparámetro solo están en el glosario del índice) |
| RF-IA-08 | ✅ | `scripts/build-book.mjs` `NOTE_KINDS` (**Intuición**, **Ojo**, **Hoy**, **Nota**) → recuadros y notas al margen en `PageComposer.flow` |
| RNF-IA-01 | ✅ | `ml/linreg.ts`, `ml/gd.ts`, `ml/threshold.ts`, `ml/logreg.ts` y `ml/mlp.ts`: de 24 a 40 datos de entrenamiento y como máximo 400 pasos (A-10; A-04 hasta 200, A-03 hasta 80), un paso cada `framesPerStep` cuadros. Sin librerías de ML. Coste: el cálculo de ML de un paso queda muy por debajo de ~2 ms (menos de 1 µs medido en Node: 24 datos o dos pesos); los ~4–5 ms medidos son el cuadro completo, dibujo incluido |
| RNF-IA-02 | ✅ | `public/content/scenes.json`: cada `figure.caption` incluye «Simplificación: …» (A-01: un dato por fruta y dos clases; A-02: 24 datos y una variable; A-03: solo dos pesos; A-04: dos datos por ejemplo y 30 ejemplos; A-09: red 2-3-1; A-10: 24 datos XOR y 13 pesos). Se revisa a mano; el validador aún no lo comprueba |

## Escenas

| ID | Estado | Dónde |
|---|---|---|
| S-A01 (aprender de ejemplos) | ✅ | `scenes/builders/a01.ts` (`A01`, `a01State`, `a01Effect`), `ml/threshold.ts`, figura `public/content/figures/a-01.svg`, sección `{#aprender-de-datos}`; capítulo 1, página 7 |
| S-A02 (regresión lineal) | ✅ | `scenes/builders/a02.ts` (clase `A02`), `ml/linreg.ts`, figura `public/content/figures/a-02.svg`, sección `{#regresion-lineal}`; capítulo 2, página 11 |
| S-A03 (descenso del gradiente) | ✅ | `scenes/builders/a03.ts` (`A03`, `BowlTrainer`, `exitFraction`), `ml/gd.ts`, figura `public/content/figures/a-03.svg`, sección `{#descenso-del-gradiente}`; capítulo 3, página 15 |
| S-A04 (regresión logística) | ✅ | `scenes/builders/a04.ts` (`A04`, `LogRegTrainer`, `thresholdEffect`), `ml/logreg.ts`, figura `public/content/figures/a-04.svg`, sección `{#regresion-logistica}`; capítulo 4, página 19. El umbral solo cambia la vista (`Trainer.viewParam`) |
| S-A09 (la neurona y la red) | ✅ | `scenes/builders/a09.ts` (`A09`, `a09Announce`), `scenes/parts/network.ts` (`buildNetView`, `NET_LAYOUT`, `neuronPos`), `ml/mlp.ts` (`A09_NET`), figura `public/content/figures/a-09.svg`, sección `{#red-neuronal}`; capítulo 5, página 23 |
| S-A10 (retropropagación) | ✅ | `scenes/builders/a10.ts` (`A10`, `MlpTrainer`, `decisionGrid`, `rateEffect10`), la misma `parts/network.ts` que A-09, `ml/mlp.ts` y `ml/datasets.ts` `xorBlobs`, figura `public/content/figures/a-10.svg`, sección `{#retropropagacion}`; capítulo 6, página 29 |

## Lecciones del proyecto anterior (brief §10)

| Lección | Estado | Dónde |
|---|---|---|
| 1. Liberar la GPU | ✅ | `SceneBase.dispose()` + `Disposer` (`render/InkMaterial.ts`). Prueba (piloto): A-02 y A-03 abiertas y cerradas 3 veces con el entrenamiento en marcha → geometrías 9 → 9, texturas 9 → 9, programas 7 → 7. Prueba (MVP): A-01, A-04, A-09 y A-10 abiertas y cerradas 3 veces, con A-04 y A-10 entrenando al pasar la hoja → geometrías 9 → 9, texturas 6 → 6, programas 7 → 7; ningún entrenador avanza tras cerrar |
| 2. Pestaña oculta | ✅ | `App.pump(n)` y `App.debug()` en `window.libro` |
| 3. Una sola fuente de medidas | ✅ | A-03: `A03_W1`, `A03_W2`, `xOf`/`zOf` en `builders/a03.ts` (superficie, bola, rastro y flechas leen las mismas constantes); A-02: constantes de la pizarra en `builders/a02.ts`; A-09 y A-10: `NET_LAYOUT` congelado en `parts/network.ts` |
| 4. Contratos de JSON | ✅ | `scripts/check-content.mjs` (detiene `npm run build`) + aviso en runtime desde `SceneBase` |
| 5. Texto en SVG | ✅ | Los números de las llamadas de las seis figuras (`a-01.svg` … `a-10.svg`) son trazos (`path`), sin fuentes |
| 10. README y trazabilidad | ✅ | `README.md`, este archivo |

## Propuestas (fuera del brief)

| Propuesta | Dónde |
|---|---|
| **Propuesta:** pruebas con Vitest en `npm run build` | `vitest.config.ts`, `tests/` (81 pruebas: `ml/*`, `training`, `a01`, `a03`, `a04`, `a09`, `a10`, `build-book`, `check-content`, paleta, almacenamiento) |
| **Propuesta:** validador estático de contenido | `scripts/check-content.mjs` (`npm run check`) |
| **Propuesta:** `redText` (`#b5490c`), naranja oscurecido solo para texto de error (contraste 4.99) | `config.ts` `PALETTE.redText` |
| **Propuesta:** mesa de pizarra (`#2a3038`) en lugar de la madera del motor | `config.ts` `PALETTE.table`, `BookRenderer` |
| **Propuesta:** `Trainer.outcome`: frase final del entrenamiento que se anuncia al terminar (p. ej. «Paso grande: la bola se salió del valle») | `scenes/training.ts` `Trainer.outcome`, `BowlTrainer.outcome`, `TrainerControls` |
| **Propuesta:** A-03 con ventana de pesos simétrica centrada en el mínimo y preajuste «Paso grande» = 0.9; salir de la ventana cuenta como divergencia y la bola se queda en el borde | `builders/a03.ts` `A03_W1`, `A03_W2`, `BowlTrainer.step`, `exitFraction`; `scenes.json` (modos de A-03) |
| **Propuesta:** emblema de red neuronal en la portada y retícula de nodos en las guardas | `BookRenderer.coverMaterials`, `PageComposer.paper` |
| **Propuesta:** numeración consecutiva de capítulos 1 a 6 (Aprender de ejemplos, Ajustar una recta, Bajar la cuesta del error, Separar en dos grupos, La neurona y la red, Corregir el error hacia atrás); las escenas conservan sus IDs del brief (A-09, A-10) y los capítulos de F2 renumerarán estos | `resumen/resumen.md`, `scenes.json` (`figure.number`) |
| **Propuesta:** en A-01, A-09 y A-10 los modos son vistas (sin `value`): cambian qué se muestra o qué flujo se anima; en A-10, Entrenar siempre hace las tres fases | `scenes.json`, `builders/a10.ts` `extraFlows` |
| **Propuesta:** el anuncio de la tasa de A-10 se calcula entrenando con esa tasa; con estos datos la red se calma incluso con la tasa en 2 («da pasos grandes; en este ejemplo todavía se calma») | `builders/a10.ts` `rateEffect10` |
| **Propuesta:** los enlaces largos se parten tras «/», «.», «_» o «-» para no salirse de la columna | `PageComposer.runs` |

## Pendiente

- ✋ Rendimiento en un teléfono real (en la emulación móvil el coste por cuadro fue ~4.3–4.5 ms; los fps reales del panel de pruebas no son medibles porque estaba en segundo plano).
- Fuera del MVP de escenas: RF-IA-05 (explorador de la red neuronal), RF-IA-06, RF-IA-09 y las escenas de F2 (k-NN, árboles, etc.).
- Activar GitHub Pages con el origen «GitHub Actions» antes del primer push (lección 7).
