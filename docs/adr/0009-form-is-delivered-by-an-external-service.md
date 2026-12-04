# ADR-0009 — Sin backend: el formulario de contacto lo entrega un servicio externo

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

Una web de escaparate necesita un formulario de contacto, y un formulario
necesita que alguien reciba el POST. Eso es lo único que impide que el sitio sea
enteramente estático, y por eso es una decisión del espinazo y no de cada web.

Las tres salidas, con su coste real:

- **Un backend propio** —una función, un endpoint, un `contacto.php`—. El coste
  no es escribirlo, que es una tarde: es lo que viene después. Actualizarlo,
  vigilarlo cuando deje de responder, pagarlo, y acordarse de que existe. Para
  un endpoint que recibe cuatro mensajes al mes.
- **Un servicio externo de entrega de formularios**: el navegador hace POST al
  endpoint del servicio y la ficha llega al correo con el que se dio de alta.
  Nada que mantener.
- **Solo un `mailto:`**. Funciona y no cuesta nada, pero pierde a quien usa
  webmail y no tiene cliente de correo configurado, que es casi todo el mundo.

Hay además una consecuencia de arrastre: un backend propio rompería la decisión
de hosting. Lo que sostiene el
[ADR-0004](0004-hosting-cloudflare-workers-static-assets.md) —y con él la
factura cercana a cero y la ausencia de mantenimiento— es que **no hay nada que
se ejecute por petición**. Añadir un endpoint no es ampliar la config: es
cambiar de categoría de proyecto.

## Decisión

**El formulario se resuelve con un servicio externo o no se resuelve. Nunca con
un servidor propio.** El transporte elegido es **Web3Forms**: gratis, sin
servidor, POST desde el navegador a su endpoint.

Y la segunda mitad de la decisión, que es la que evita el fallo caro: **sin
clave configurada no hay formulario.** `WEB3FORMS_ACCESS_KEY` nace sin rellenar
en `src/config.ts`. Con la clave puesta, `/contacto/` pinta el formulario; sin
ella pinta la invitación a escribir al correo y dice que está sin configurar.

Se descarta pintar el formulario con una clave de muestra. Era peor de la forma
que peor se nota: el formulario *parece* funcionar, acepta el envío, falla, y
quien escribe se queda creyéndose atendido mientras nadie recibe nada. Y una web
recién estrenada es exactamente cuando eso pasa.

Lo que queda acotado a propósito, para que cambiar de servicio no sea rehacer
nada: la URL del `action` y los campos ocultos de `contacto.astro`, y el nombre
del encargado del tratamiento en `privacidad.astro`.

## Consecuencias

### La clave es pública por diseño, y hay que escribirlo donde se vea

La *access key* **viaja en el HTML que sirve el navegador**. No hay forma de
esconderla y no hace falta: lo que la protege es que solo puede entregar en la
cuenta con la que se dio de alta. Quien la copie no puede leer mensajes ni
redirigir entregas; como mucho, mandar fichas al buzón de su dueño.

El fallo que esto previene es concreto y previsible: alguien ve una clave en el
HTML, la trata como un secreto filtrado y la mueve a un secreto de CI. Ahí **no
sirve de nada** —el build la inlinea igual, porque tiene que estar en el HTML
para que el formulario funcione— y encima queda un secreto más que mantener. Si
una clave llega a estorbar, se **revoca** en el panel del servicio. Por eso el
comentario vive pegado a la constante en `src/config.ts` y no solo en la
documentación.

### El consentimiento RGPD no puede depender del JavaScript

Esta es la parte donde la decisión «sin backend» tiene consecuencias legales, y
por eso va en el ADR y no solo en un comentario:

- **El `<form>` lleva `action` y `method` de verdad**, no solo un
  `addEventListener`. Sin JS el POST lo hace el navegador y el servicio responde
  con su propia página de gracias: se pierde el acabado, no el mensaje.
- **Y por eso el formulario no lleva `novalidate`.** Con la validación nativa
  puesta, el navegador bloquea el envío con la casilla de consentimiento sin
  marcar **también sin JS**. Con `novalidate`, el consentimiento obligatorio se
  iría con el script — y es justo la comprobación que no puede depender de que
  el script llegue.

El script solo intercepta para dar el estado sin recargar. Que el camino sin JS
siga entregando es lo que permite que la validación nativa sea la única guardia
y no haya que duplicarla.

### El texto de privacidad se parte en dos

Las cláusulas que hablan del formulario —la finalidad con sus campos, la casilla
de consentimiento, y el **encargado del tratamiento**— cuelgan de que haya
clave. Sin ella, el texto describe un solo tratamiento (quien escribe al correo)
y no menciona encargado alguno.

No es elegancia: un texto de privacidad que describe un formulario que el sitio
no tiene es **una declaración falsa publicada**. Y nombrar un encargado del
tratamiento es consecuencia directa de esta decisión — elegir un servicio
externo es meter a un tercero en el tratamiento de datos personales, y eso hay
que declararlo. Es el precio legal de no tener backend, y se paga con un
párrafo.

Consecuencia al revisar: `privacidad.astro` son **dos textos y al construir solo
se ve uno**.

### La puerta no construye el camino del formulario

`pnpm check` compila la rama sin clave, que es la de serie. Así que un error de
marcado dentro del `<form>` no lo caza nadie hasta que alguien pone una clave.
Al tocar esa rama hay que construirla a mano; la receta está en
[`formulario.md`](../contexto/formulario.md#cómo-se-revisa).

### Y hay un fallo que no se puede automatizar nunca

**Hay que mandar un mensaje de verdad por el formulario publicado y comprobar
que llega — y que no cae en spam.** Que el POST devuelva `success: true` solo
dice que el servicio lo aceptó. Que la ficha aterrice en la bandeja de entrada
depende del proveedor del buzón de destino, y es un fallo silencioso perfecto:
todo verde y nadie recibe nada. Está en el ritual de arranque del
[README](../../README.md#el-formulario-de-contacto) porque es el único paso del
alta que no se puede comprobar desde el repo.

## Cuándo deja de valer

- **Cuando el formulario tenga que hacer algo con los datos además de
  entregarlos**: guardarlos, consultar disponibilidad, cobrar, integrarse con
  una agenda. Entonces ya no es un formulario de contacto, y un servicio de
  entrega no da para eso. Reabre también el
  [ADR-0004](0004-hosting-cloudflare-workers-static-assets.md), porque el
  hosting estático se sostenía en que no había nada que ejecutar.
- **Cuando el volumen o la sensibilidad de los datos haga inaceptable al
  tercero.** Un formulario que recoja datos de salud, por ejemplo, exige mirar
  el contrato de encargado del tratamiento con otra lupa — y puede que la
  respuesta sea no usar un servicio gratuito.
- **Si el servicio cierra, empieza a cobrar o deja de entregar.** Eso **no**
  reabre esta decisión, solo el transporte: se cambia de servicio tocando los
  tres sitios acotados arriba. La decisión de fondo —ningún servidor propio—
  sigue en pie.
- **Y no deja de valer por esto:** porque la clave esté a la vista en el HTML.
  Ese es el diseño, no una fuga.

## Verificación

Comprobado con un navegador y una clave de muestra:

- con la casilla de consentimiento **sin marcar**, el navegador bloquea el envío
  y **no sale ninguna petición** al endpoint del servicio;
- con la casilla marcada, el POST sale;
- cuando la respuesta no es buena, el estado de error aparece a la vista y
  ofrece el correo de contacto como salida.

Y las dos ramas del sitio, construidas por separado: sin clave, `/contacto/` no
contiene ningún `<form>`; con clave, contiene uno. El detalle, las dos ramas del
texto de privacidad y el espaciado de la prosa que hay que revisar a mano están
en [`docs/contexto/formulario.md`](../contexto/formulario.md).

Lo que **no** está medido: un envío real contra una cuenta real. Es el paso del
arranque, no del repo.
