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

## Capítulo 3. Bajar la cuesta del error

### Descenso del gradiente {#descenso-del-gradiente}

Imagina que estás en lo alto de un cerro y hay mucha niebla. Quieres llegar al fondo del valle, pero no ves nada. No tienes mapa. Lo único que puedes hacer es sentir el suelo con los pies.

Tanteas a tu alrededor y notas hacia dónde baja más el terreno. Das un paso hacia allá. Vuelves a tantear y das otro paso. Poco a poco llegas abajo, sin haber visto nunca el valle completo.

Un modelo aprende de la misma forma. El cerro es el error: qué tan lejos quedan sus predicciones de las respuestas correctas. Cada punto del terreno es una combinación de pesos, los números que el modelo puede ajustar. Arriba hay mucho error. En el fondo del valle, el mínimo, hay poco.

Sentir la pendiente con los pies es calcular el gradiente. El gradiente indica hacia dónde sube más rápido el error. El modelo da un paso justo en la dirección contraria. Por eso el método se llama descenso del gradiente.

En la figura de la derecha solo hay dos pesos, así que el terreno cabe sobre una mesa. Al pulsar Entrenar, la bola baja paso a paso y la gráfica anota el error de cada paso.

**Intuición:** El tamaño de cada paso es la tasa de aprendizaje. Con pasos muy cortos avanzas seguro, pero tardas muchísimo. Con pasos medianos llegas pronto al fondo.

**Ojo:** Un paso demasiado grande se pasa del valle. Caes en la ladera de enfrente, más arriba que antes, y cada salto te aleja más. Al final la bola puede salirse del valle. Si el error sube en vez de bajar, prueba una tasa más pequeña.

En símbolos, w es un peso, η (la letra griega eta) es la tasa de aprendizaje y ∂E/∂w es la pendiente del error en la dirección de ese peso. La misma regla se aplica a todos los pesos en cada paso:

```ecuacion
w ← w − η · ∂E/∂w
```

## Fuentes

### Fuentes {#fuentes}

- Por completar: las fuentes se agregan junto con cada capítulo.
