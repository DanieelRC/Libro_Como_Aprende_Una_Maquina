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

## Capítulo 1. Aprender de ejemplos

### Qué es aprender de datos {#aprender-de-datos}

Imagina que nunca has comprado mangos. Alguien te da una regla escrita: «si está más rojo que verde, ya está maduro». A veces funciona y a veces no. Ahora imagina que pasas una semana en un mercado. Ves cientos de mangos, los tocas y alguien te dice cuáles estaban maduros. Al final ya no necesitas la regla: aprendiste a reconocerlos viendo muchos.

Un programa común funciona como la regla escrita. Una persona piensa el problema y escribe las instrucciones paso a paso: si el color pasa de cierto punto, la fruta está madura. El programa solo sigue esas instrucciones. Si la regla está mal, el programa se equivoca siempre de la misma forma.

Aprender de ejemplos cambia el orden. Primero se reúnen datos: muchas frutas, cada una con su color y con la respuesta correcta, madura o no. Con esos datos se ajusta un modelo, una regla con números que la máquina acomoda sola. Después, el modelo hace una predicción con una fruta que nunca vio.

Tres nombres aparecen siempre juntos y caben uno dentro del otro, como círculos anidados. La inteligencia artificial es el círculo más grande: cualquier sistema que resuelve tareas que parecen pedir inteligencia. El aprendizaje automático está dentro: sistemas que aprenden esa tarea a partir de ejemplos. El aprendizaje profundo está dentro de este: aprendizaje automático con redes neuronales de muchas capas.

En la figura, cada esfera es una fruta. Más a la derecha significa más color. Las azules estaban maduras y las grises no. La placa vertical es la línea de corte: a su derecha, el modelo dice «madura».

**Intuición:** La regla escrita es la opinión de una persona. El modelo aprendido es lo que dicen los ejemplos. Si los ejemplos son buenos y muchos, el modelo pone la línea de corte donde de verdad cambian las frutas.

**Ojo:** Con pocos ejemplos el modelo aprende mal. Si solo viste tres mangos, cualquier línea de corte parece buena y la que elijas puede fallar con las frutas nuevas. Mueve el control a pocos ejemplos y mira cómo salta la placa.

**Hoy:** Muchos sistemas que usas aprenden de ejemplos: el filtro de correo no deseado, las sugerencias del teclado del celular o el reconocimiento de caras en las fotos.

## Capítulo 2. Ajustar una recta

### Regresión lineal {#regresion-lineal}

Imagina una tabla con clavos dispersos. Quieres tensar un hilo recto que pase lo más cerca posible de todos. No puede tocarlos todos a la vez. Lo giras y lo subes o bajas hasta que, en conjunto, los clavos quedan lo más cerca posible. La regresión lineal hace lo mismo con datos: busca la recta que mejor sigue a un grupo de puntos.

Cada punto es un dato con una entrada, x, y un valor real, y. La recta es el modelo: para cada x propone una predicción, ŷ. Dos números la definen. La pendiente, w, dice cuánto sube la recta por cada paso en x. El intercepto, b, dice a qué altura cruza el eje vertical.

El residuo es la diferencia vertical entre un dato y la recta. Si el punto queda arriba, el residuo es positivo; si queda abajo, es negativo. Un residuo pequeño significa que el modelo casi acertó con ese dato.

Para juzgar la recta completa, se elevan al cuadrado todos los residuos y se promedian. Ese número es el error cuadrático medio. Al elevar al cuadrado, los signos ya no se cancelan y los errores grandes pesan mucho más que los pequeños. Entrenar es mover la pendiente y el intercepto, poco a poco, en la dirección que baja ese error.

**Intuición:** Cada residuo tira del hilo hacia su clavo. Los clavos lejanos tiran más fuerte. La recta se detiene donde todos esos tirones se equilibran.

**Ojo:** Una recta solo sirve si la relación entre x y y es más o menos recta. Si los datos forman una curva, la mejor recta posible seguirá fallando de forma sistemática, por mucho que se entrene.

En símbolos, n es el número de datos e i numera cada uno: yᵢ es su valor real y ŷᵢ, la predicción de la recta. Σ suma los residuos al cuadrado de todos los datos y (1/n) saca el promedio:

```ecuacion
ŷ = w · x + b
ECM = (1/n) Σ (yᵢ − ŷᵢ)²
```

## Capítulo 3. Bajar la cuesta del error

### Descenso del gradiente {#descenso-del-gradiente}

Imagina que estás en lo alto de un cerro y hay mucha niebla. Quieres llegar al fondo del valle, pero no ves nada. No tienes mapa. Lo único que puedes hacer es sentir el suelo con los pies.

Tanteas a tu alrededor y notas hacia dónde baja más el terreno. Das un paso hacia allá. Vuelves a tantear y das otro paso. Poco a poco llegas abajo, sin haber visto nunca el valle completo.

Un modelo aprende de la misma forma. El cerro es el error: qué tan lejos quedan sus predicciones de las respuestas correctas. Cada punto del terreno es una combinación de pesos, los números que el modelo puede ajustar. Arriba hay mucho error. En el fondo del valle, el mínimo, hay poco.

Sentir la pendiente con los pies es calcular el gradiente. El gradiente indica hacia dónde sube más rápido el error. El modelo da un paso justo en la dirección contraria. Por eso el método se llama descenso del gradiente.

En la figura solo hay dos pesos, así que el terreno cabe sobre una mesa. Al presionar Entrenar, la bola baja paso a paso y la gráfica anota el error de cada paso.

**Intuición:** El tamaño de cada paso es la tasa de aprendizaje. Con pasos muy cortos avanzas seguro, pero tardas muchísimo. Con pasos medianos llegas pronto al fondo.

**Ojo:** Un paso demasiado grande se pasa del valle. Caes en la ladera de enfrente. Si es mucho más grande, pronto cada salto te deja más arriba que el anterior. Al final la bola puede salirse del valle. Si el error sube en vez de bajar, prueba una tasa más pequeña.

En símbolos, w es un peso, η (la letra griega eta) es la tasa de aprendizaje y ∂E/∂w es la pendiente del error en la dirección de ese peso. La misma regla se aplica a todos los pesos en cada paso:

```ecuacion
w ← w − η · ∂E/∂w
```

## Capítulo 4. Separar en dos grupos

### Regresión logística {#regresion-logistica}

Piensa en el filtro de tu correo. No dice «sí» o «no» de golpe. Primero calcula qué tan probable es que un mensaje sea basura: 10 %, 60 %, 95 %. Después una raya decide a partir de qué probabilidad el mensaje se aparta. Separar así en dos grupos se llama clasificación, y la regresión logística es una de las formas más sencillas de hacerlo.

El modelo empieza como la recta del capítulo 2. Multiplica cada dato de entrada por un peso, suma todo y añade un sesgo, el mismo papel que el intercepto del capítulo 2. El resultado puede ser cualquier número, grande o negativo. Para volverlo probabilidad pasa por la función sigmoide, una curva en forma de S. Los números muy negativos quedan cerca de 0; los muy positivos, cerca de 1; el cero queda justo en 0.5.

En la figura cada ejemplo tiene dos datos, así que vive en un plano. Sobre ese plano la probabilidad es una superficie: baja sobre las esferas grises y sube sobre las azules. Al entrenar, la superficie se empina: su escalón entre las dos nubes se vuelve cada vez más brusco.

La frontera de decisión es la línea del plano donde la probabilidad vale justo el umbral. De un lado el modelo dice «azul»; del otro, «gris». En la figura es una pared que corta la superficie a la altura del umbral.

El umbral es la raya del filtro. Con él aparecen dos tipos de error. Un falso positivo es una falsa alarma: el modelo dice «azul» y el dato era gris, como un correo bueno que termina en la basura. Un falso negativo es un caso perdido: el dato era azul y el modelo no lo vio, como la basura que llega a tu bandeja.

**Intuición:** El entrenamiento solo mueve la superficie. El umbral no cambia lo que el modelo aprendió; decide qué tan seguro debe estar para decir «azul». Por eso puedes moverlo después de entrenar.

**Ojo:** Bajar el umbral atrapa más casos, pero también trae más falsas alarmas. Subirlo hace lo contrario. Ningún umbral elimina los dos errores cuando las nubes se tocan; hay que elegir cuál cuesta más.

En símbolos, x₁ y x₂ son los dos datos de un ejemplo, w₁ y w₂ sus pesos y b el sesgo. σ es la sigmoide, e es el número de Euler (≈ 2.718) y p es la probabilidad de la clase azul. Para entrenar se usa la entropía cruzada: y vale 1 si el ejemplo es azul y 0 si es gris, log es el logaritmo natural y la suma recorre los n ejemplos:

```ecuacion
p = σ(w₁x₁ + w₂x₂ + b)
σ(z) = 1 / (1 + e⁻ᶻ)
L = −(1/n) Σ [y · log p + (1 − y) · log(1 − p)]
```

## Capítulo 5. La neurona y la red

### La neurona y la red {#red-neuronal}

Piensa en un comité que vota. Cada miembro escucha varias opiniones, pero no les da el mismo peso: a unas les cree mucho y a otras casi nada. Suma lo que oyó y decide si levanta la mano. Ese miembro del comité es una neurona.

Una neurona recibe números, las entradas. Multiplica cada entrada por su peso: un peso grande hace que esa entrada cuente mucho, y uno negativo hace que reste. Suma todo y le añade el sesgo, un número propio que la deja más o menos dispuesta a activarse. Al final pasa la suma por la función de activación, que la convierte en su respuesta. En las neuronas ocultas de la figura esa función es tanh: da cerca de 1 si la neurona se activa y cerca de −1 si se opone. La neurona de salida usa otra, la sigmoide, que da un número entre 0 y 1.

Una sola neurona decide poco. Por eso se agrupan en capas. Las neuronas de una capa reciben las mismas entradas, pero cada una con sus propios pesos, así que cada una se fija en algo distinto. Sus respuestas pasan a la capa siguiente como si fueran entradas nuevas. La capa de en medio se llama capa oculta, porque nadie ve sus respuestas desde fuera: solo la salida.

El dato viaja de izquierda a derecha: entra, cruza la capa oculta y llega a la salida. Ese recorrido se llama propagación hacia adelante. En la figura, la red tiene dos entradas, tres neuronas ocultas y una salida. Mueve la entrada x₁ y mira cómo se encienden las neuronas y cómo cambia el número de la salida.

**Intuición:** Una red es un comité de comités. La primera capa opina sobre los datos; la siguiente opina sobre esas opiniones. Los pesos dicen a quién escuchar y cuánto.

**Ojo:** Una neurona sola solo traza fronteras rectas: puede separar dos grupos con una línea, pero no con una curva. Al apilar capas, la red combina varias rectas y logra fronteras curvas.

**Hoy:** Las redes que se usan hoy tienen muchísimas capas y una cantidad enorme de pesos. La idea de cada neurona sigue siendo la misma que en la figura: sumar con pesos, añadir un sesgo y activarse.

En símbolos, x₁ y x₂ son las entradas, w₁ y w₂ sus pesos, b el sesgo y tanh la función de activación de cada neurona oculta; su respuesta es a. En la salida, vⱼ es el peso de la respuesta aⱼ de la neurona oculta j, c es el sesgo de la salida. Σ (sigma mayúscula) indica que se suman los términos vⱼ aⱼ de todas las neuronas ocultas, y σ (sigma minúscula) es la función sigmoide, que deja el resultado entre 0 y 1:

```ecuacion
a = tanh(w₁x₁ + w₂x₂ + b)
salida = σ(Σ vⱼ aⱼ + c)
```

## Capítulo 6. Corregir el error hacia atrás

### Retropropagación {#retropropagacion}

Imagina una cadena de cocineros. Uno pica, otro sazona, otro guisa y el último sirve. Si el platillo sale salado, la queja llega primero al último de la fila. Él la pasa hacia atrás, y cada cocinero corrige en proporción a cuánta sal puso. Quien no tocó el salero casi no cambia nada.

Una red neuronal aprende igual. Primero hace una pasada hacia adelante: el dato entra, cruza la capa oculta y sale una predicción. Esa predicción se compara con la respuesta correcta. La diferencia es el error en la salida. Al juntar el error de todos los datos en un solo número se obtiene la pérdida; la regla que hace esa cuenta se llama función de pérdida.

Luego viene la pasada hacia atrás. El error de la salida se reparte entre los pesos que llegan a ella: cada uno recibe una parte de la culpa según cuánto empujó la respuesta. Después la culpa sigue hacia atrás hasta la capa oculta y de ahí hasta los pesos de las entradas. Para repartirla se usa la regla de la cadena: la culpa de un peso de atrás es la culpa del que tiene delante multiplicada por cuánto influye uno en el otro. Este reparto se llama retropropagación.

Con la culpa de cada peso ya calculada, todos los pesos se ajustan a la vez. Cada uno da un pequeño paso en contra de su culpa, como en el descenso del gradiente del capítulo 3. La tasa de aprendizaje decide qué tan largo es ese paso.

Adelante, atrás y ajuste: eso es un paso. La red lo repite cientos de veces. Cada pasada completa por todos los datos se llama época; aquí cada paso usa los 24 datos, así que cada paso es una época. En la figura, los datos forman cuatro grupos en las esquinas, con el patrón llamado XOR («o exclusivo»): un dato es azul si x₁ y x₂ tienen signos distintos. Ninguna recta los separa, pero la red, con su capa oculta, sí puede doblar la frontera. Presiona Entrenar y mira cómo la placa cambia de color hasta separar los cuatro grupos.

**Intuición:** Retropropagar es repartir la culpa. El error se mide al final, viaja de regreso por los mismos tubos que usó el dato y cada peso se corrige según la parte que le toca.

**Ojo:** Si la tasa de aprendizaje es demasiado grande, cada ajuste se pasa de largo y la red no se calma: el error sube y baja sin asentarse. Este ejemplo es tan pequeño que la red se calma incluso con la tasa en 2; en otros problemas el límite puede estar mucho más abajo.

En símbolos, la salida es la probabilidad que da la red y y es la respuesta correcta (1 o 0). δ (delta) es la culpa: δ_salida es la de la neurona de salida y δⱼ la de la neurona oculta j. vⱼ es el peso que une la neurona oculta j con la salida, aⱼ es su respuesta y (1 − aⱼ²) mide qué tan sensible es tanh en ese punto. Por último, w es cualquier peso, η (eta) es la tasa de aprendizaje y «entrada» es el número que llega a ese peso. En la figura, cada ajuste se promedia sobre los 24 datos:

```ecuacion
δ_salida = salida − y
δⱼ = δ_salida · vⱼ · (1 − aⱼ²)
w ← w − η · δ · entrada
```

## Fuentes

### Fuentes {#fuentes}

- Google for Developers. Introduction to Machine Learning: What is Machine Learning? (aprender de datos; capítulo 1). https://developers.google.com/machine-learning/intro-to-ml/what-is-ml
- Google for Developers. Machine Learning Crash Course: Linear regression (capítulo 2). https://developers.google.com/machine-learning/crash-course/linear-regression
- Google for Developers. Machine Learning Crash Course: Linear regression: Loss (residuo, ECM; capítulo 2). https://developers.google.com/machine-learning/crash-course/linear-regression/loss
- Google for Developers. Machine Learning Crash Course: Linear regression: Gradient descent (capítulo 3). https://developers.google.com/machine-learning/crash-course/linear-regression/gradient-descent
- Google for Developers. Machine Learning Crash Course: Linear regression: Hyperparameters (tasa de aprendizaje; capítulo 3). https://developers.google.com/machine-learning/crash-course/linear-regression/hyperparameters
- Google for Developers. Machine Learning Crash Course: Logistic regression (sigmoide; capítulo 4). https://developers.google.com/machine-learning/crash-course/logistic-regression
- Google for Developers. Machine Learning Crash Course: Classification: Thresholds and the confusion matrix (umbral, falsos positivos y negativos; capítulo 4). https://developers.google.com/machine-learning/crash-course/classification/thresholding
- Google for Developers. Machine Learning Crash Course: Neural networks (neurona, capas, activación; capítulo 5). https://developers.google.com/machine-learning/crash-course/neural-networks
- Google for Developers. Machine Learning Crash Course: Neural networks: Training using backpropagation (retropropagación; capítulo 6). https://developers.google.com/machine-learning/crash-course/neural-networks/backpropagation
- scikit-learn. Documentación de LinearRegression (mínimos cuadrados ordinarios; capítulo 2). https://scikit-learn.org/stable/modules/generated/sklearn.linear_model.LinearRegression.html
