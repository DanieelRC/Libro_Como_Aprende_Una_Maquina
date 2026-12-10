# Trazabilidad — piloto (escenas A-02 y A-03)

Estado: ✅ cubierto · ◐ parcial (ver nota) · ✋ falta comprobarlo la persona o en un dispositivo real.
**Propuesta** marca lo que no está en `docs/brief.md` (decisiones del constructor o de la revisión del diseño).

## Requisitos de IA

| ID | Estado | Dónde |
|---|---|---|
| RF-IA-01 | ✅ | `ui/ParamSlider.ts` (control con valor y marcas) + `ui/ModeSwitch.ts` (modos = preajustes del parámetro, spec §11.1); `training.ts` `modeForValue`, `sceneAnnouncement`, `AnnounceThrottle` → región `aria-live` de `ui/Toolbar.ts`. A-02: ruido de los datos; A-03: tasa de aprendizaje |
| RF-IA-02 | ✅ | `ui/TrainerControls.ts` (Entrenar / Pausar / Reiniciar y mini gráfica de pérdida); estado en `scenes/training.ts` `TrainingState`, avanzado por `SceneBase.update` cuadro a cuadro |
| RF-IA-03 | ✅ | `ml/rng.ts` (`rng`, `gauss` con semilla), `ml/datasets.ts` `noisyLine`; A-02 usa una semilla fija (`builders/a02.ts`); A-03 parte siempre de `A03_START` |
| RF-IA-04 | ✅ | `scripts/build-book.mjs`: bloque de código `ecuacion` → bloque «Si quieres ver la ecuación», siempre después de la intuición en `resumen/resumen.md`; `PageComposer.flow` lo dibuja |
| RF-IA-07 | ◐ | `public/content/glossary.json` tiene 15 términos (meta: ≥ 40); subrayado en el texto con `PageComposer.termRanges` |
| RF-IA-08 | ✅ | `scripts/build-book.mjs` `NOTE_KINDS` (**Intuición**, **Ojo**, **Hoy**, **Nota**) → recuadros y notas al margen en `PageComposer.flow` |
| RNF-IA-01 | ✅ | `ml/linreg.ts` (`mse`, `linregStep`) y `ml/gd.ts` (`bowlLoss`, `bowlStep`): 24 datos, ≤ 80 pasos, un paso cada `framesPerStep` cuadros. Sin librerías de ML. Coste: el cálculo de ML de un paso queda muy por debajo de ~2 ms (menos de 1 µs medido en Node: 24 datos o dos pesos); los ~4–5 ms medidos son el cuadro completo, dibujo incluido |
| RNF-IA-02 | ✅ | `public/content/scenes.json`: cada `figure.caption` incluye «Simplificación: …» (A-02: 24 datos y una sola variable; A-03: solo dos pesos). Se revisa a mano; el validador aún no lo comprueba |

## Escenas del piloto

| ID | Estado | Dónde |
|---|---|---|
| S-A02 (regresión lineal) | ✅ | `scenes/builders/a02.ts` (clase `A02`), `ml/linreg.ts`, figura `public/content/figures/a-02.svg`, sección `{#regresion-lineal}`; página 7 |
| S-A03 (descenso del gradiente) | ✅ | `scenes/builders/a03.ts` (`A03`, `BowlTrainer`, `exitFraction`), `ml/gd.ts`, figura `public/content/figures/a-03.svg`, sección `{#descenso-del-gradiente}`; página 11 |

## Lecciones del proyecto anterior (brief §10)

| Lección | Estado | Dónde |
|---|---|---|
| 1. Liberar la GPU | ✅ | `SceneBase.dispose()` + `Disposer` (`render/InkMaterial.ts`). Prueba: A-02 y A-03 abiertas y cerradas 3 veces con el entrenamiento en marcha → geometrías 9 → 9, texturas 9 → 9, programas 7 → 7; ningún entrenador avanza tras cerrar |
| 2. Pestaña oculta | ✅ | `App.pump(n)` y `App.debug()` en `window.libro` |
| 3. Una sola fuente de medidas | ✅ | A-03: `A03_W1`, `A03_W2`, `xOf`/`zOf` en `builders/a03.ts` (superficie, bola, rastro y flechas leen las mismas constantes); A-02: constantes de la pizarra en `builders/a02.ts` |
| 4. Contratos de JSON | ✅ | `scripts/check-content.mjs` (detiene `npm run build`) + aviso en runtime desde `SceneBase` |
| 5. Texto en SVG | ✅ | Los números de las llamadas de `a-02.svg` y `a-03.svg` son trazos (`path`), sin fuentes |
| 10. README y trazabilidad | ✅ | `README.md`, este archivo |

## Propuestas (fuera del brief)

| Propuesta | Dónde |
|---|---|
| **Propuesta:** pruebas con Vitest en `npm run build` | `vitest.config.ts`, `tests/` (44 pruebas: `ml/*`, `training`, `a03`, `build-book`, `check-content`, paleta, almacenamiento) |
| **Propuesta:** validador estático de contenido | `scripts/check-content.mjs` (`npm run check`) |
| **Propuesta:** `redText` (`#b5490c`), naranja oscurecido solo para texto de error (contraste 4.99) | `config.ts` `PALETTE.redText` |
| **Propuesta:** mesa de pizarra (`#2a3038`) en lugar de la madera del motor | `config.ts` `PALETTE.table`, `BookRenderer` |
| **Propuesta:** `Trainer.outcome`: frase final del entrenamiento que se anuncia al terminar (p. ej. «Paso grande: la bola se salió del valle») | `scenes/training.ts` `Trainer.outcome`, `BowlTrainer.outcome`, `TrainerControls` |
| **Propuesta:** A-03 con ventana de pesos simétrica centrada en el mínimo y preajuste «Paso grande» = 0.9; salir de la ventana cuenta como divergencia y la bola se queda en el borde | `builders/a03.ts` `A03_W1`, `A03_W2`, `BowlTrainer.step`, `exitFraction`; `scenes.json` (modos de A-03) |
| **Propuesta:** emblema de red neuronal en la portada y retícula de nodos en las guardas | `BookRenderer.coverMaterials`, `PageComposer.paper` |
| **Propuesta:** los enlaces largos se parten tras «/», «.», «_» o «-» para no salirse de la columna | `PageComposer.runs` |

## Pendiente

- ✋ Rendimiento en un teléfono real (en la emulación móvil el coste por cuadro fue ~4.3–4.5 ms; los fps reales del panel de pruebas no son medibles porque estaba en segundo plano).
- RF-IA-07: ampliar el glosario a ≥ 40 términos.
- Fuera del piloto: RF-IA-05 (explorador de la red neuronal), RF-IA-06, RF-IA-09 y el resto de escenas (A-01, A-04, A-09, A-10…).
- Activar GitHub Pages con el origen «GitHub Actions» antes del primer push (lección 7).
