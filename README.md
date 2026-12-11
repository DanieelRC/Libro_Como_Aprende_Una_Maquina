# Cómo aprende una máquina

Un libro 3D interactivo, en español, que explica cómo aprende una máquina. El libro está abierto sobre una mesa y se lee página a página. En las páginas que explican un concepto, una figura sale del papel como en un libro desplegable. Ahí puedes girarla, entrenar el modelo y ver cómo cambia el error.

**Léelo en línea:** https://danieelrc.github.io/Libro_Como_Aprende_Una_Maquina/ *(se activa con el primer despliegue)*

![Escena A-10: una red de tres capas aprende a separar cuatro grupos de puntos; a la derecha, la placa azul y gris muestra la frontera de decisión](docs/capturas/a-10-escena.jpg)

*Escena A-10, retropropagación, a mitad del entrenamiento. Las partículas naranja llevan el error de la salida hacia la entrada; los tubos cambian de grosor al ajustar los pesos y la frontera de la placa se dobla para separar los cuatro grupos.*

![Escena A-03: una bola baja por la superficie del error hacia el mínimo, con llamadas numeradas](docs/capturas/a-03-escena.png)

*Escena A-03, descenso del gradiente. La bola marca los pesos actuales; la flecha naranja es el siguiente paso; la línea oscura es el rastro de los pasos anteriores.*

## Escenas

| Capítulo | Escena | Qué puedes hacer |
|---|---|---|
| 1. Aprender de ejemplos | **A-01**: aprender de datos | Dar más o menos ejemplos y comparar la regla aprendida con la escrita a mano |
| 2. Ajustar una recta | **A-02**: regresión lineal | Entrenar la recta, cambiar el ruido de los datos y ver los residuos y la curva de error (ECM) |
| 3. Bajar la cuesta del error | **A-03**: descenso del gradiente | Elegir la tasa de aprendizaje (paso pequeño, adecuado o grande) y ver si la bola llega al fondo, tarda o se sale del valle |
| 4. Separar en dos grupos | **A-04**: regresión logística | Entrenar la superficie en S y mover el umbral para ver falsas alarmas y casos perdidos |
| 5. La neurona y la red | **A-09**: la neurona y la red | Mover una entrada y ver cómo se encienden las neuronas y cambia la salida |
| 6. Corregir el error hacia atrás | **A-10**: retropropagación | Entrenar la red, elegir qué flujo ver (adelante, atrás, actualizar) y mirar cómo la frontera se dobla |

Cada idea llega primero con una analogía y después, si quieres, con su ecuación. Cada figura dice en su pie qué simplifica.

## Uso

```bash
npm install
npm run dev          # servidor de desarrollo en http://localhost:5173
npm run build        # book.json + validador + tipos + pruebas + dist/index.html
npm run preview      # sirve dist/ en http://localhost:4173
```

Requiere Node.js 20.19+ o 22.12+ (lo pide Vite 8). Para publicar, activa GitHub Pages en *Settings > Pages* con el origen «GitHub Actions»; el flujo está en `.github/workflows/pages.yml`.

## Cómo está hecho

- **Three.js + TypeScript estricto, con Vite.** El resultado es un solo `dist/index.html` más la carpeta `dist/content/`.
- **El libro es texto en Markdown.** `scripts/build-book.mjs` convierte `resumen/resumen.md` en `public/content/book.json`: capítulos, notas al margen (**Intuición**, **Ojo**, **Hoy**), bloques de ecuación y la sección de cada página.
- **Las páginas se dibujan en un canvas** (`src/book/PageComposer.ts`) y se pegan como textura en hojas 3D que se curvan al pasar la página.
- **Escenas como dioramas de tinta.** Cada escena extiende `SceneBase` (`src/scenes/builders/a01.ts` … `a10.ts`; A-09 y A-10 comparten la red de `src/scenes/parts/network.ts`): contorno negro, rayado, llamadas manuscritas numeradas y partículas que muestran el flujo de los datos. Se crean al abrir la página y se liberan al cerrarla.
- **Aprendizaje de verdad, pero pequeño.** `src/ml/` calcula la regresión lineal y logística, el descenso del gradiente y una red 2-3-1 con retropropagación en el navegador, con datos sintéticos y una semilla fija: dos lecturas muestran lo mismo. No usa librerías de ML.
- **Contenido validado.** `scripts/check-content.mjs` comprueba que las secciones e IDs de `scenes.json` existan, y Vitest prueba los algoritmos; ambos detienen el build si fallan.
- **Paleta «Laboratorio claro»:** papel blanco frío, tinta grafito, índigo para los datos y naranja solo para el error.

La relación entre cada requisito y el código está en [`TRAZABILIDAD.md`](TRAZABILIDAD.md).

## Contenido

- `resumen/resumen.md`: texto original. Las fuentes que se usaron para comprobar los conceptos están al final, en «Fuentes».
- `public/content/scenes.json`: escenas, piezas, modos y fichas.
- `public/content/figures/*.svg`: ilustraciones originales en tinta.
- `public/content/glossary.json`: glosario.

## Créditos

Texto, ilustraciones y escenas 3D: originales de este libro. El lector 3D (libro, páginas, pop-up y llamadas) está basado en [Cómo funciona un motor](https://danieelrc.github.io/Libro_Funcionamiento_De_Un_Motor/), del mismo autor.
