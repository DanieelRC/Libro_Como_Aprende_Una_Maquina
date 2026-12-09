# Cómo aprende una máquina

<!--
Convenciones para scripts/build-book.mjs (RF-01):
  #   Título del libro
  ##  Capítulo (el texto tras «Capítulo N.» es el título)
  ### Sección; su id (slug) se toma del texto o de {#id} al final
  Párrafos que empiezan con **Hoy:** o **Nota:** son notas al margen (RF-04)
  Párrafos que empiezan con **Intuición:** o **Ojo:** son recuadros de apoyo
  Un bloque de código con la etiqueta «ecuacion» es una ecuación; va siempre después de la intuición (RF-IA-04)
  Las tablas GFM se conservan como tablas
  Un comentario HTML con la palabra «salto» fuerza un salto de página
-->

## Introducción

### Presentación {#presentacion}

Este libro explica cómo aprende una máquina. Parte de datos sencillos y llega, paso a paso, a modelos que se equivocan, se corrigen y mejoran. Cada idea llega con una analogía antes de cualquier fórmula.

Las páginas que explican un concepto traen una figura 3D. Tócala y se levanta del papel: puedes girarla, mover sus piezas y ver cómo cambia el resultado.

## Capítulo 2. Ajustar una recta

### Regresión lineal {#regresion-lineal}

Imagina una tabla con clavos dispersos. Quieres tensar un hilo recto que pase lo más cerca posible de todos. No puede tocarlos todos a la vez. Lo giras y lo subes o bajas hasta que ningún clavo queda demasiado lejos. La regresión lineal hace lo mismo con datos: busca la recta que mejor sigue a un grupo de puntos.

Cada punto es un dato con una entrada, x, y un valor real, y. La recta es el modelo: para cada x propone una predicción, ŷ. Dos números la definen. La pendiente, w, dice cuánto sube la recta por cada paso en x. El intercepto, b, dice a qué altura cruza el eje vertical.

El residuo es la distancia vertical entre un dato y la recta. Si el punto queda arriba, el residuo es positivo; si queda abajo, es negativo. Un residuo pequeño significa que el modelo casi acertó con ese dato.

Para juzgar la recta completa, se elevan al cuadrado todos los residuos y se promedian. Ese número es el error cuadrático medio. Al elevar al cuadrado, los signos ya no se cancelan y los errores grandes pesan mucho más que los pequeños. Entrenar es mover la pendiente y el intercepto, poco a poco, en la dirección que baja ese error.

**Intuición:** cada residuo tira del hilo hacia su clavo. Los clavos lejanos tiran más fuerte. La recta se detiene donde todos esos tirones se equilibran.

**Ojo:** una recta solo sirve si la relación entre x y y es más o menos recta. Si los datos forman una curva, la mejor recta posible seguirá fallando de forma sistemática, por mucho que se entrene.

```ecuacion
ŷ = w · x + b
ECM = (1/n) Σ (yᵢ − ŷᵢ)²
```

## Fuentes

### Fuentes {#fuentes}

- Por completar: las fuentes se agregan junto con cada capítulo.
