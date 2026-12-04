# ADR-0010 — Sin cookies y, por tanto, sin banner de consentimiento

Status: Accepted (2026-12-03)
Owner: desarrollador
Revisado por: [ADR-0011](0011-la-analitica-sin-cookies-se-declara-en-el-repo.md)
(2026-12-04), que cablea la analítica sin cookies y deja sin valer **una parte
de la «Verificación» de abajo**: con analítica enchufada sí hay un tercero
incrustado. La decisión de este ADR no cambia.

## Contexto

Toda web de escaparate acaba queriendo saber cuánta gente la visita, y el camino
por defecto del sector —analítica con cookies— arrastra consigo un banner de
consentimiento. Esta plantilla nace **sin cookies**, y por eso su política de
cookies es un texto corto que explica justo eso: que no hay ninguna.

Lo que hace de esto una decisión y no un hueco es **cuándo se toma**. El momento
de decidir que no hay cookies es *antes* de enchufar la analítica, no cuando
alguien pide el banner. Una vez puesta la analítica con cookies, el banner ya no
es opcional y lo que entra con él no es un ajuste:

- reescribir la política de cookies con la tabla de cookies, su finalidad y su
  caducidad;
- implementar el banner **y el bloqueo previo** — las cookies no pueden
  instalarse antes del consentimiento, que es la parte que casi todas las
  implementaciones caseras se saltan;
- y recoger el consentimiento de forma que se pueda **retirar igual de fácil**
  que darlo.

O sea: es un ticket, no una línea. Y mientras no esté bien hecho, lo que hay
publicado es un banner que no cumple, que es peor que no tener banner — porque
afirma un consentimiento que no se está recogiendo.

Enfrente hay una opción que el reflejo del sector no considera: **hay analítica
que no necesita nada de esto**. La que no escribe en el dispositivo ni crea
identificadores persistentes no requiere consentimiento, y para una web de cinco
páginas da exactamente la información que alguien va a mirar — cuántas visitas y
de dónde vienen.

## Decisión

**La plantilla no instala cookies. Ninguna. Y por tanto no lleva banner de
consentimiento.** La analítica, si una web la quiere, tiene que ser **sin
cookies**: sin escritura en el dispositivo y sin identificadores persistentes.

El orden de la frase es la decisión: **«sin banner» no es el objetivo, es la
consecuencia.** Lo que se decide es no instalar cookies; el banner desaparece
solo. Al revés —querer quitar el banner y arreglarlo por el lado del banner— es
lo que produce los avisos que no cumplen.

La política de cookies **existe igualmente** y dice que no hay cookies. No es un
fichero vacío por descuido: es la respuesta a la pregunta que un visitante tiene
derecho a hacer, y es lo que hace falsable esta decisión. Si una web mete
cookies y no toca ese texto, el texto queda mintiendo, y eso se nota.

## Consecuencias

### Lo que se renuncia, y por qué se puede renunciar

No hay sesiones, ni preferencias recordadas entre visitas, ni analítica por
usuario, ni atribución de campañas, ni carrito. Para una web de escaparate
ninguna de esas cosas se necesita: no hay nada que personalizar y no hay nada
que vender en el sitio. Si la web necesitara cualquiera de ellas, no es esta
plantilla lo que necesita.

### El visitante no ve ninguna advertencia, y eso es parte de la decisión

Las páginas legales no imprimen avisos al visitante sobre su propia posible
insuficiencia. Decirle que el texto «puede no ser válido» sería peor que no
tenerlo. La advertencia de que los textos legales no son asesoramiento jurídico
es para quien **estrena** la plantilla y vive en el
[README](../../README.md#la-capa-legal-es-un-punto-de-partida-no-asesoramiento).

### Esto es lo único que un visitante nota del conjunto de decisiones

Las demás decisiones de esta plantilla afectan a quien la mantiene. Esta cambia
lo que ve quien entra en la web: no hay nada que aceptar ni cerrar antes de
leer. Es, de paso, la única que mejora la página de forma visible para su
público.

### Hay un tercero recibiendo datos aunque no haya cookies

Lo dice el [ADR-0009](0009-el-formulario-lo-entrega-un-servicio-externo.md): el
formulario lo entrega un servicio externo, que es encargado del tratamiento.
«Sin cookies» no significa «sin tratamiento de datos personales» — significa que
no se rastrea al visitante en su dispositivo. Las dos cosas son distintas y las
dos están declaradas en privacidad.

## Cuándo deja de valer

El disparador no es querer analítica: es **necesitar algo que exija escribir en
el dispositivo del visitante**.

- **Cuando haga falta analítica con cookies** —atribución de campañas, embudos,
  usuarios recurrentes identificados— o **cualquier funcionalidad con estado en
  el navegador**. Entonces se reabre con un ADR, porque **cambia lo que la web
  promete al visitante**, y lo que entra es el ticket completo: política
  reescrita, banner con bloqueo previo, y retirada del consentimiento. No se
  empieza por el banner.
- **Cuando se incruste contenido de terceros que ponga cookies por su cuenta** —
  un vídeo, un mapa, un widget. Este es el que muerde sin avisar: nadie «decide»
  instalar cookies, llega con el `<iframe>`. Un `<iframe>` de un tercero puede
  dejar esta decisión incumplida sin que nadie la haya reabierto, y nada en el
  repo lo va a detectar.
- **Y no deja de valer por esto:** porque alguien quiera saber cuántas visitas
  tiene la web. Eso se resuelve con analítica sin cookies y sin tocar nada de
  esto.

## Verificación

Comprobable, y conviene comprobarlo porque es una afirmación sobre lo que la web
**no** hace: con el sitio construido y servido, **ninguna respuesta lleva
`Set-Cookie` y el almacenamiento del navegador queda vacío** tras recorrer todas
las páginas.

Lo que esta plantilla trae hoy lo hace cierto por construcción —no hay
analítica, ni terceros incrustados, ni código que escriba en el dispositivo—,
así que la comprobación es trivial ahora y deja de serlo en cuanto una web añada
algo. Es entonces cuando vale la pena correrla.

**Y ya hay un caso en el que deja de ser trivial, dentro de la propia
plantilla.** Desde el
[ADR-0011](0011-la-analitica-sin-cookies-se-declara-en-el-repo.md), una web
puede enchufar analítica sin cookies poniendo un token en `config.ts`, y
entonces hay analítica y hay un tercero incrustado: de las tres cosas que
hacían trivial esta comprobación solo queda la que de verdad la sostiene —que
**no se escribe nada en el dispositivo**—, y esa es justo la que hay que medir.
Con token puesto, esta verificación pasa de formalidad a trabajo.

El porqué de cada pieza de la capa legal, y el gotcha de espaciado que hay que
conocer antes de editar esos tres textos, en
[`docs/contexto/legales.md`](../contexto/legales.md).
