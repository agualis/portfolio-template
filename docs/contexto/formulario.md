# El formulario de contacto

Lo que hay que saber antes de tocar `contacto.astro`, la clave de Web3Forms o
las cláusulas de privacidad que cuelgan de ella. El paso a paso para **dar de
alta** la cuenta no está aquí, está en el
[README](../../README.md#el-formulario-de-contacto), que es donde lo busca quien
estrena la plantilla.

## Nunca un servidor propio, y por qué eso es una decisión y no una limitación

Viene de pasito: **el formulario se resuelve con un servicio externo o no se
resuelve.** Una web de escaparate no justifica mantener un backend, y el coste
de tener uno no es escribirlo —eso es una tarde— sino lo que viene después:
actualizarlo, vigilarlo cuando deje de responder, y pagarlo. Para un endpoint
que recibe cuatro mensajes al mes.

El transporte elegido es **Web3Forms**: gratis, sin servidor, el navegador hace
POST a su endpoint y la ficha llega al correo con el que se dio de alta.

Si algún día se quiere cambiar de servicio, lo que hay que tocar está acotado a
propósito: la URL del `action` y los campos ocultos de `contacto.astro`, y el
nombre del encargado del tratamiento en `privacidad.astro`. Si se quiere un
backend propio, eso reabre la decisión y se reabre con un ADR.

→ La decisión vive en el
**[ADR-0009](../adr/0009-el-formulario-lo-entrega-un-servicio-externo.md)**, que
es el único sitio donde se razona. Lleva dentro una distinción que conviene
tener clara antes de tocar nada: **cambiar de servicio** no reabre la decisión
—son tres sitios acotados—, pero **montar un backend propio** sí, y reabre con
ella la del hosting ([ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md)),
que se sostiene en que no hay nada que se ejecute por petición.

## La clave es pública por diseño. No es un secreto filtrado

Esto es lo que más veces se va a «arreglar» mal, y por eso el comentario vive
pegado a la constante en [`src/config.ts`](../../src/config.ts) y no solo aquí.

La *access key* de Web3Forms **viaja en el HTML que sirve el navegador**. No hay
forma de esconderla y no hace falta: lo que la protege es que **solo puede
entregar en la cuenta con la que se dio de alta**. Quien la copie no puede leer
mensajes ni redirigir entregas; como mucho puede mandar fichas a tu propio
buzón.

El fallo que esto previene es concreto: alguien ve una clave en el HTML, la
trata como un secreto filtrado y la mueve a un secreto de CI. Ahí **no sirve de
nada** —el build la inlinea igual, porque tiene que estar en el HTML para que el
formulario funcione— y encima ahora hay un secreto más que mantener. Si una
clave llega a estorbar, lo que se hace es **revocarla** en el panel de
Web3Forms.

## Sin clave no hay formulario, y eso es deliberado

`WEB3FORMS_ACCESS_KEY` nace sin rellenar, como los opcionales de `CONTACTO`. Con
la clave puesta, `/contacto/` pinta el formulario; sin ella pinta la invitación
a escribir al correo y dice que está sin configurar.

La alternativa —pintar el formulario con una clave de muestra— era peor de la
forma que peor se nota: el formulario *parece* funcionar, acepta el envío,
falla, y quien escribe se queda creyéndose atendido mientras nadie recibe nada.
Una web recién estrenada es exactamente cuando eso pasa.

Esto tiene una contrapartida honesta: **el camino del formulario no se
construye en la puerta por defecto.** `pnpm check` compila la rama sin clave, así
que un error de marcado dentro del `<form>` no lo caza nadie hasta que alguien
pone una clave. Al tocar esa rama hay que construirla a mano (abajo, «Cómo se
revisa»).

## Dos cosas del formulario que parecen de más y sostienen el requisito legal

El consentimiento RGPD **obligatorio** es la mitad del ticket, y lo que lo hace
obligatorio de verdad no es el `required` a secas:

- **El `<form>` lleva `action` y `method` de verdad**, no solo un `addEventListener`.
  Sin JS el POST lo hace el navegador y Web3Forms responde con su página de
  gracias: se pierde el acabado, no el mensaje.
- **Y por eso el formulario no lleva `novalidate`** (pasito sí lo lleva). Con la
  validación nativa puesta, el navegador bloquea el envío con la casilla sin
  marcar **también sin JS**. Con `novalidate`, el consentimiento obligatorio se
  iría con el script, que es precisamente la comprobación que no puede
  depender de que el script llegue.

El `<script>` solo intercepta para dar el estado sin recargar. Que el camino sin
JS siga entregando es lo que permite que la validación nativa sea la única
guardia y no haya que duplicarla en JS.

La casilla viaja en la ficha (`name="consentimiento"`) para que en el correo
quede constancia de que se marcó.

## Las cláusulas de privacidad son condicionales

`privacidad.astro` tiene **dos textos** y al construir solo se ve uno: las
cláusulas que hablan del formulario —los campos del apartado 2, la casilla del
3, el encargado del 4— cuelgan de `WEB3FORMS_ACCESS_KEY`.

No es elegancia. Un texto de privacidad que describe un formulario que el sitio
no tiene es una declaración falsa publicada, y es el error que
[`legales.md`](legales.md) existe para evitar. Es la misma disciplina que el
domicilio opcional: la cláusula desaparece entera en vez de imprimir una media
verdad.

Consecuencia al revisar: **hay que leer los dos textos**, con clave y sin ella.

## El espacio delante de la coma que la receta de `legales.md` no caza

Medido en este ticket, y es una ampliación de lo que cuenta
[`legales.md`](legales.md), no una contradicción.

El apartado 4 de privacidad enlaza a Web3Forms con `EnlaceExterno`. Escrito de
la forma natural —el enlace y una coma detrás— se publica así:

> El envío del formulario lo gestiona Web3Forms **,** que actúa como encargado…

El HTML fuente está impecable (`</a>, que actúa`): el espacio lo pone el
**salto de línea que `EnlaceExterno` tiene dentro del `<a>`**, después de su
aviso `sr-only`. Cualquier signo de puntuación pegado a ese componente sale
separado.

Y lo importante: **la receta de comprobación de `legales.md` no lo detecta.** Su
regex es `.{40}\s[,.;:]` y `.` no casa saltos de línea, así que el espacio que
busca es justo el que no puede ver. Comprobado en los dos sentidos: con el
defecto presente, la receta vieja da 0 avisos.

Dos salidas, y la primera es la buena:

1. **No pegar puntuación a un `EnlaceExterno`.** Es lo que hace el apartado 4:
   detrás del enlace va « en calidad de encargado…». Misma regla que ya seguía
   el enlace de la AEPD, ahora con el motivo escrito.
2. Si alguna vez hace falta de verdad, el arreglo de fondo es quitarle el blanco
   interior a `EnlaceExterno`. Afecta a todos sus usos, así que no se hace de
   paso en un ticket de formulario.

Para cazarlo hay que mirar el texto **visible**: quitar los `sr-only` y colapsar
los blancos como hace el navegador.

**Eso es lo que hace la puerta desde el #25**, así que esto ya no se comprueba a
mano: `scripts/check.mjs` lo mira en todas las páginas de `dist/` y rompe
`pnpm check`. El detalle está en
[`legales.md`](legales.md#desde-el-25-esto-lo-comprueba-la-puerta); aquí queda
la medición de por qué la variante buena es esta y no la del grep.

Un matiz que salió al implementarlo: el caso concreto de `EnlaceExterno` se caza
**con el aviso `sr-only` dentro o fuera**, porque su salto de línea va *después*
del aviso y deja el blanco de todas formas. Quitar el `sr-only` hace falta para
la forma hermana —`Visible <span class="sr-only">aviso</span>, coma`—, que en
pantalla se lee `Visible , coma` y con el aviso dentro parece correcta.

## Cómo se revisa

La puerta no construye la rama del formulario ni opina sobre marcado, así que
esta parte es manual. Del espaciado de la prosa sí sabe desde el #25 — pero solo
del texto que el build emite, y el build por defecto no emite este.

```sh
# 1. Rama sin clave (la de serie): la invitación al correo, no un formulario.
pnpm build && grep -c "<form" dist/contacto/index.html   # → 0

# 2. Rama con clave: pon una clave cualquiera en config.ts y reconstruye.
pnpm build && grep -c "<form" dist/contacto/index.html   # → 1
```

El espaciado de la prosa ya no lleva guion: lo comprueba `pnpm check`. Lo que
hay que recordar es **reconstruir con cada combinación**, porque son cuatro
textos —opcionales de `CONTACTO` rellenos y vacíos × clave puesta y sin
poner— y cada build solo enseña uno.

```sh
# Con la clave puesta en config.ts, y luego otra vez con los opcionales:
pnpm check
```

## Lo que no se automatiza: el envío real

Esto viene de la experiencia de pasito y es el único punto del alta que no se
puede comprobar desde el repo: **hay que mandar un mensaje de verdad por el
formulario publicado y comprobar que llega — y que no cae en spam.**

Que el POST devuelva `success: true` solo dice que Web3Forms lo aceptó. Que la
ficha aterrice en la bandeja de entrada y no en el buzón de correo no deseado
depende del proveedor del buzón de destino, y es un fallo silencioso perfecto:
todo verde y nadie recibe nada.

La verificación que sí está hecha, con un navegador y una clave de muestra:

- con la casilla **sin marcar**, el navegador bloquea el envío y **no sale
  ninguna petición** a `api.web3forms.com`;
- con la casilla marcada, el POST sale;
- cuando la respuesta no es buena, el estado de error aparece a la vista y
  ofrece el correo de `CONTACTO.email` como salida.
