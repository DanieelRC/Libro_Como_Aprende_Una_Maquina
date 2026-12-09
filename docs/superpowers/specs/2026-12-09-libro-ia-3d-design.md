# Diseño — Libro 3D interactivo: cómo aprende una máquina

Fecha: 2026-12-09 · Estado: borrador para aprobación

Documento base: el brief «Contexto para una IA desarrolladora — Libro 3D interactivo sobre inteligencia artificial» (en adelante, **el brief**). Este diseño no lo repite: fija las decisiones que el brief dejaba abiertas y lo que hay que construir de nuevo. Donde no se dice otra cosa, rige el brief (IDs RF-xx, RNF-xx, §n).

## 1. Intención y por qué

- **Qué:** un libro 3D interactivo que enseña cómo funcionan los algoritmos de aprendizaje automático a alguien sin formación previa. Usa el mismo formato y el mismo lector que «Cómo funciona un motor» (https://danieelrc.github.io/Libro_Funcionamiento_De_Un_Motor/).
- **Para qué:** es un **proyecto de portafolio personal**. Lo revisará alguien durante 2 o 3 minutos: portada, una o dos escenas y el explorador.
- **Éxito:** un sitio publicado en GitHub Pages donde las primeras escenas y el explorador se ven impecables y tienen la estructura del libro del motor (papel, pop-up, contorno de tinta) con una paleta propia de aire tecnológico, más un README que funcione como escaparate.

## 2. Metas, no-metas y anti-metas

**Metas**
- MVP: capítulos 1–4, 8 y 9 (escenas A-01, A-02, A-03, A-04, A-09, A-10) y el explorador «Explora una red neuronal».
- Piloto antes del MVP completo: A-02 y A-03 terminadas y comparadas visualmente con el libro del motor.
- Todos los RF-IA marcados como MVP en el brief.

**No-metas (v1):** las del §1 del brief: sin backend, sin cuentas, sin entrenar con datos del usuario, sin audio, sin comparar productos comerciales y sin código para copiar. Los capítulos 5–7 y 10–13 (A-05 a A-08, A-11 a A-13, E-01), RF-IA-06 y RF-IA-09 quedan para F2.

**Anti-metas** (sería un fracaso aunque funcione):
- Muchos capítulos con escenas pobres. El pulido gana a la cantidad.
- Una escena que se vea como un gráfico de ML genérico (ejes de matplotlib, colores saturados) en lugar de una ilustración de libro en tinta.
- Datos o cifras inventados, o explicaciones solo con ecuaciones.
- Modificar o romper el sitio del motor, que ya está publicado.

## 3. Restricciones

Las del brief §3, §4, §9 y RNF-IA-01/02: three 0.187, gsap 3.15, Vite 8 en un solo archivo, TypeScript 7 estricto, sin librerías de ML, ≤ ~2 ms de cómputo por cuadro, datos sintéticos con semilla fija, 60 fps en portátil y ≥30 en móvil, accesibilidad y español de México.

## 4. Enfoques considerados

| Enfoque | A favor | En contra |
|---|---|---|
| **Copia limpia en repo nuevo** ✅ elegido | Se ve como proyecto independiente; no pone en riesgo el sitio del motor | El código del lector queda duplicado y las mejoras no se comparten |
| Clon con historial | Muestra la evolución | Decenas de commits del motor en un repo de IA confunden a quien lo revise |
| Paquete compartido del lector | Lo más limpio técnicamente | Obliga a tocar el sitio publicado; es demasiada ingeniería para dos libros |

**Lo eligió la persona:** copia limpia. `git init` nuevo en `C:\Users\rodri\LibroIA3D`, un repo nuevo en GitHub con su propio Pages, y el README dice «basado en el lector de *Cómo funciona un motor*» con enlace.

## 5. Qué decidió la persona

- El propósito es un portafolio personal.
- El repo es una copia limpia (§4).
- El alcance del MVP y el piloto son los de §2 (propuestos al inicio, sin objeciones).

## 6. Lo que hay que construir de nuevo

Revisión del repo de referencia (commit HEAD de `main`, clonado el 2026-12-09):

### 6.1 Se copia tal cual
`src/book/*`, `src/popup/*`, `src/flow/*`, `src/render/InkMaterial.ts` (solo cambia la paleta), `src/interaction/*`, `src/router/*` (la ruta `#explorar` se mantiene), `src/fallback/*`, `src/ui/*` (solo cadenas), `scripts/build-book.mjs`, `vite.config.ts`, `tsconfig.json` y `.github/workflows/pages.yml`.

### 6.2 Se elimina
Builders `m01–m08`, `c01–c04` y `car.ts`; `src/explorer/carBody.ts`, `engineBay.ts`, `engineCore.ts` y `CarScene.ts`; el contenido de `public/content/*` y `resumen/resumen.md`. El `package.json` se renombra (`libro-ia`).

### 6.3 Nuevo o ampliado

**a) Control de parámetro continuo (RF-IA-01).** Hoy `SceneBase` solo tiene `modes` y un `extraSwitch` de opciones discretas. Se añade `SceneBase.param?: ParamControl`:
```ts
interface ParamControl {
  id: string; label: string;          // «Tasa de aprendizaje»
  min: number; max: number; step: number; value: number;
  format(v: number): string;          // «0.10»
  announce(v: number): string;        // texto aria-live: «Paso grande: la bola se pasa del valle»
  onChange(v: number): void;
}
```
La UI es un `<input type="range">` nativo, con estilo de regla impresa y la marca del valor en Caveat azul, junto al interruptor de modos. También puede declararse en `scenes.json` (`"param": {id,label,min,max,step,default}`), y el builder aporta `onChange`/`announce`.

**b) Controles de entrenamiento y curva de pérdida (RF-IA-02).** `SceneBase.trainer?: Trainer`, con `step(): number` (devuelve la pérdida), `reset()` y `done`. La UI tiene tres botones (Entrenar / Pausar / Reiniciar) y un mini gráfico de pérdida: un `<canvas>` 2D de ~220×90 px con trazo en tinta, la línea actual en azul y la pérdida en rojo apagado. La animación y la curva avanzan con el mismo reloj: un paso del algoritmo equivale a N cuadros, configurable por escena. El estado entrenado o sin entrenar se mapea a los modos existentes cuando la escena los declara.

**c) Generador con semilla (RF-IA-03).** `src/ml/rng.ts` (mulberry32) y `src/ml/datasets.ts` (puntos en línea con ruido, dos nubes gaussianas, superficie de error cuadrática y conjuntos XOR o lunas para la red). La semilla y el tamaño van fijos en el código del builder; el campo `seed`/`dataCount` en JSON es F2 (RF-IA-09).

**d) Algoritmos ligeros (RNF-IA-01).** `src/ml/linreg.ts`, `logreg.ts` y `mlp.ts` (MLP diminuta, p. ej. 2-3-2-1, con propagación hacia adelante y hacia atrás a mano). Funciones puras, sin dependencias, probadas con tests unitarios (Vitest, solo como dependencia de desarrollo; **Propuesta**).

**e) Notas al margen (RF-IA-08).** `build-book.mjs` reconoce `Intuición`, `Ojo`, `Hoy` y `Nota`. `Block.note.kind` pasa a `'intuicion' | 'ojo' | 'hoy' | 'nota'`. `PageComposer` les da una etiqueta manuscrita distinta y las cuatro comparten el estilo azul.

**f) Bloque de ecuación (RF-IA-04).** Una página en canvas no se puede desplegar, así que «opcional» se resuelve como un **recuadro impreso aparte**. Lleva un encabezado manuscrito «Si quieres ver la ecuación», borde punteado y fondo rayado suave, y siempre va después del párrafo de intuición. En Markdown se escribe como un bloque de código con la etiqueta `ecuacion`. El contenido es texto plano con Unicode (ŷ = w·x + b, ∂, Σ, superíndices), sin LaTeX ni librería matemática. Nuevo `Block`: `{ t: 'eq'; lines: string[] }`. En modo lectura se muestra con `<details>` plegado.

**g) Explorador generalizado (RF-IA-05).** `Explorer.ts` y `ExplorerUI.ts` dejan de importar `CarScene` y reciben un constructor de escena y la ruta del JSON (`network.json`). `StepPlayer` no cambia. Nuevos archivos: `src/explorer/NetworkScene.ts` (equivalente de `CarScene`) y `src/explorer/network/*` (geometría por sistema), todos con medidas tomadas de `layout.ts` (lección 3). El esquema de `network.json` es el mismo de `car.json` (`systems`, `parts` con `short`/`how`/`works`/`tech`, flujos, recorrido y prueba), más `fromScene` y `book`.

**h) Rojo apagado fuera de comparaciones.** En el motor, el rojo solo aparecía en escenas de comparación. Aquí representa la pérdida y la retropropagación en A-03, A-04, A-10 y el explorador, así que se habilita en `FLOW_COLORS` y en `InkKit` para cualquier escena. Se usa con moderación: solo para el error.

**i) Validador de contratos (lección 4).** `scripts/check-content.mjs` verifica que cada `section` de `scenes.json` exista en `book.json`, que cada pieza del JSON se construya (lo comprueba en runtime con `window.libro.debug()` y se informa en la consola de desarrollo), y que los IDs de `network.json` (`works`, pasos, preguntas, `fromScene`) existan. Se agrega a `npm run build`.

## 7. Escenas MVP (propuesta de contenido)

| ID | Capítulo | Componentes (piezas) | Modos | Parámetro (RF-IA-01) | Entrenar (RF-IA-02) |
|---|---|---|---|---|---|
| A-01 | 1. Qué es aprender de datos | Datos, regla escrita a mano, modelo, predicción | «Programar reglas / Aprender de ejemplos» | Nº de ejemplos vistos | No |
| A-02 | 2. Regresión lineal | Puntos, recta, residuos (segmentos rojos), pendiente, intercepto | «Sin ajustar / Ajustada» | Nivel de ruido de los datos | Sí: la recta gira hasta ajustarse; curva de pérdida (ECM) |
| A-03 | 3. Descenso del gradiente | Superficie de error rayada, bola, flecha de gradiente, valle (mínimo) | «Paso pequeño / adecuado / grande» | Tasa de aprendizaje | Sí: la bola baja paso a paso |
| A-04 | 4. Regresión logística | Dos clases de esferas (azul/gris), frontera (plano), curva sigmoide, errores (rojo) | «Sin entrenar / Entrenado» | Umbral de decisión | Sí |
| A-09 | 8. Neurona y red | Entradas, pesos (tubos por grosor), suma, activación, capas, salida | «Una neurona / Red completa» | Valor de una entrada (se ve propagarse) | No (solo propagación hacia adelante) |
| A-10 | 9. Retropropagación | Misma red; error en la salida; gradientes rojos de regreso | «Adelante / Atrás / Actualizar» | Tasa de aprendizaje | Sí: XOR o lunas, frontera que se dobla |

El diseño detallado de cada escena (piezas exactas, explosión, pieza retirable, vista de corte, flujos) se define al construirla. Primero el piloto A-02 y A-03.

## 8. Explorador «Explora una red neuronal»

- **Sistemas:** Datos de entrada, Capas ocultas, Capa de salida, Función de pérdida, Optimizador.
- **Modelo:** capas como placas apiladas sobre una base blanca con lados rayados, neuronas como esferas, pesos como tubos cuyo grosor es su magnitud, la pérdida como una «balanza» o medidor rojo junto a la salida y el optimizador como una «perilla» que ajusta los tubos. Se abre por capas con el explosionado existente.
- Ficha en tres capas, tres flujos guiados («Sigue el dato», «Sigue el error», «Sigue la actualización»), recorrido de ~12 pasos («Cómo aprende la red») y prueba de ~12 preguntas que se responden tocando, tal como dice el brief §6.

## 9. Contenido y textos

- Texto original en español de México, con frases cortas y una analogía por concepto (brief §7). Las cifras o datos históricos llevan fuente; lo que no se pueda verificar se marca **[Por verificar]** para que lo revise la persona.
- Glosario de ≥40 términos (RF-IA-07). Se redacta completo en el MVP aunque solo seis capítulos lo usen.
- Las figuras SVG se dibujan para este libro en el estilo de tinta. Lección 5: los números de las llamadas se convierten a trazos o se incrusta Caveat como subconjunto, y se verifica en la captura.
- Cada pie de figura incluye «Simplificación: …» (RNF-IA-02).

## 10. Orden de entrega

1. **Andamiaje:** copia limpia, eliminar el contenido del motor, renombrar, que el sitio compile con un libro mínimo (portada, índice, créditos) y desplegar en Pages.
2. **Infraestructura nueva:** 6.3 a–f, h, i.
3. **Piloto:** capítulos 2–3 escritos, A-02 y A-03 terminadas. Captura comparada con una escena del motor. **Punto de revisión con la persona.**
4. **Resto del MVP:** capítulos 1, 4, 8 y 9 con A-01, A-04, A-09 y A-10.
5. **Explorador** (6.3 g, §8).
6. **Cierre:** glosario, créditos, README de escaparate (GIF o captura y «cómo está hecho»), `TRAZABILIDAD.md` y las pruebas de memoria (tres recorridos) y de fps.

Cada entrega informa qué IDs cubre (brief, «Instrucción para la IA»).

## 11. Decisiones tomadas tras la revisión (la persona puede corregirlas)

1. **Modos, parámetro y entrenamiento.** Los modos son **preajustes** del parámetro: al elegir un modo, el control deslizante salta a ese valor. Si se mueve el control a un valor que no coincide con ningún modo, ningún óvalo queda marcado. Entrenar, Pausar y Reiniciar no cambian el modo; Reiniciar devuelve el entrenador al estado inicial (misma semilla) y conserva el valor del parámetro. Cambiar el parámetro mientras se entrena reinicia el entrenamiento. Nada se guarda por escena en `localStorage`. Las escenas con entrenador **no** declaran modos «Sin entrenar / Entrenado» (el entrenador ya muestra ese estado), así que en A-02 y A-04 los modos pasan a ser preajustes del parámetro. En A-10, los modos «Adelante / Atrás / Actualizar» son un **filtro de vista** (qué flujo se anima) y Entrenar ejecuta las tres fases. El texto de `aria-live` se arma así: modo o valor del parámetro + efecto + pérdida actual.
2. **Validador.** `check-content.mjs` (Node, sin navegador) hace solo comprobaciones estáticas y **detiene el build** si falla: secciones, IDs de piezas, `works`, pasos, preguntas, `fromScene` y `book`. La comprobación de que cada pieza del JSON se construya ocurre en runtime: un aviso en la consola de desarrollo desde `SceneBase` al terminar `build()`. No se añade Playwright.
3. **Paleta «Laboratorio claro» (la eligió la persona entre 4 maquetas).** Sustituye la paleta del brief §5. El criterio de aceptación «mismo lenguaje visual» se lee como «misma estructura visual»: papel, pop-up, contorno de tinta, rayado, notas manuscritas y llamadas.

   | Rol | Antes (motor) | Ahora | Hex |
   |---|---|---|---|
   | Mesa | Madera | Pizarra | `#2a3038` |
   | Papel | Crema | Blanco frío | `#f5f7fa` |
   | Base del diorama | Blanco | Blanco | `#ffffff` |
   | Tinta (texto, contorno) | Casi negro | Grafito | `#1e2630` |
   | Rayado y texto secundario | Gris cálido | Gris azulado | `#7a8796` |
   | Acento: datos, activaciones, notas | Azul tinta | Índigo eléctrico | `#4f5ff2` |
   | Error / pérdida (solo error) | Rojo apagado | Naranja | `#f26a1b` |

   La mesa de madera se sustituye por una superficie de pizarra lisa con el mismo sombreado plano. Los tonos del toon (3 niveles) se derivan de estos colores. Hay que verificar el contraste AA de la tinta, el acento y el gris sobre el papel; si el gris o el naranja no lo cumplen en texto, se oscurecen solo para el texto.
4. **Mismo origen en GitHub Pages.** Las claves de `localStorage` cambian de prefijo (`libro-ia:`) y no hay enlaces absolutos al sitio del motor, salvo el crédito «basado en».
5. **Funciones propias del motor.** Se **eliminan** del código copiado: enlaces `see1908`, equivalencias entre motores y estados de cofre, bloque y rayos X del explorador. Lo genérico se conserva, incluida la numeración por modo (`nByMode`).
6. **Pruebas.** Vitest como dependencia de desarrollo para `src/ml/*`, ejecutado en `npm run build` (**Propuesta**).
7. **Campo `book` en `network.json`.** Es el ID de una sección (`{#id}`); el validador comprueba que exista.

8. **Repo en GitHub (lo decidió la persona).** La persona crea el repo y activa Pages con el origen «GitHub Actions». Repo: https://github.com/DanieelRC/Libro_Como_Aprende_Una_Maquina (remoto `origin` ya configurado). El push se hace solo cuando la persona lo pida.

## 12. Lo que queda al constructor

Geometría y animación de cada escena dentro del estilo; parámetros numéricos de los algoritmos (semillas, tasas, número de pasos); redacción final de los textos dentro de las reglas del §9; nombre del repo en GitHub (lo crea la persona; propuesta: `Libro_Como_Aprende_Una_Maquina`).

## 13. Autoría

El proyecto es de la persona. Ni los commits, ni los PR, ni el README, ni los créditos, ni `TRAZABILIDAD.md` llevan líneas de coautoría o atribución a una IA.
