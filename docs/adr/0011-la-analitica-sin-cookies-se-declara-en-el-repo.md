# ADR-0011 — La analítica sin cookies se declara en el repo, y mueve los legales

Status: Accepted (2026-12-04)
Owner: desarrollador
Revisa: [ADR-0010](0010-sin-cookies-y-por-tanto-sin-banner.md), cuya sección
«Verificación» daba por hecho que la plantilla no incrusta terceros.

## Contexto

El [ADR-0010](0010-sin-cookies-y-por-tanto-sin-banner.md) decidió que la
analítica, si una web la quiere, tiene que ser **sin cookies**, y dejó dicho que
querer saber cuántas visitas hay **no** reabre la decisión. Lo que no dejó es
una sola línea de código: el dato que un cliente pide la primera semana no tenía
camino en la plantilla, así que la primera web lo iba a resolver a mano y la
segunda de otra manera.

Y había algo peor que un hueco. Los tres legales no dicen «sin cookies»: dicen
**sin medición de audiencia**, en plano y en dos sitios.

- `cookies.astro`: «tampoco emplea herramientas de analítica o de medición de
  audiencia que requieran almacenar información en tu dispositivo», y la
  `descripcion` de la página afirmaba lo mismo sin matices.
- `privacidad.astro`, apartado 7: «Esta web no utiliza cookies ni herramientas
  de medición de audiencia».

La primera frase aguanta leída con lupa si la analítica no escribe en el
dispositivo. **La segunda no.** Una web con analítica enchufada y ese apartado
publicado está publicando un legal falso — y es la clase de fallo que no rompe
nada, no sale en la puerta de calidad y puede vivir años.

### Qué se comprobó antes de añadir un script

La pregunta previa era si hacía falta tocar el HTML, porque el hosting ya es
Cloudflare ([ADR-0004](0004-hosting-cloudflare-workers-static-assets.md)) y un
panel que ya cuenta peticiones sería la mejor versión de esto: documentación y
nada más. **No sirve**, y por dos motivos distintos:

- **Las analíticas de zona del panel no responden la pregunta en el plan
  gratuito.** Cloudflare documenta que el plan Free da *Requests*, *Bandwidth* y
  *Unique Visitors*; **«Page views», «Visits» y el filtro por «Path» están en
  Pro, Business y Enterprise**. «Peticiones» no es «visitas»: cuenta cada hoja
  de estilo, cada imagen y cada bot, y no se puede desglosar por página.
- **Las métricas de Workers no cubren este caso, y los docs no lo niegan: lo
  callan.** Un sitio de solo assets sirve los ficheros *sin ejecutar* el Worker
  («without invoking Worker code», dicen los docs de static assets), y la página
  de métricas de Workers no dice en ningún sitio si esas peticiones aparecen.
  No es una medición nuestra, es un silencio de la documentación — y sobre un
  silencio no se construye.

Así que medir exige un fragmento en el cliente. Lo que quedaba por decidir no
era *si* hay script, sino **quién lo escribe**.

### Las dos instalaciones de Cloudflare Web Analytics, y por qué da igual para la privacidad

Cloudflare ofrece dos caminos, y el reflejo es pensar que el automático es más
limpio porque no toca el repo. No lo es:

| | Automática (inyección en el borde) | Manual (en el layout) |
|---|---|---|
| Quién mete el fragmento | Cloudflare, al servir | esta plantilla, al construir |
| De dónde carga el script | `static.cloudflareinsights.com` | `static.cloudflareinsights.com` |
| A dónde reporta | `tudominio.com/cdn-cgi/rum` | `cloudflareinsights.com/cdn-cgi/rum` |
| Visible en `dist/` | **no** | sí |
| Exige la zona proxeada | sí | no |

La fila que decide es la segunda: **el script lo descarga el navegador del mismo
tercero en los dos casos**, porque así lo documenta Cloudflare («The Web
Analytics performance beacon loads from
`https://static.cloudflareinsights.com/beacon.min.js`»). La inyección automática
no evita el tercero; solo hace primera-parte el *reporte*. Así que no compra
privacidad: compra invisibilidad.

## Decisión

**La analítica sin cookies se enchufa con un token en `src/config.ts`
(`CLOUDFLARE_ANALYTICS_TOKEN`), el servicio es Cloudflare Web Analytics, y el
mismo token que emite el fragmento es el que reescribe los párrafos legales que
afirman que no hay medición.**

Tres partes, y cada una resuelve algo distinto:

1. **Un token y no un booleano**, porque el token *causa* la medición. Un
   interruptor que solo dijera «esta web mide» sería una afirmación sin
   falsar: podría estar puesto sin medir, o quitado midiendo. El token no: con
   él se mide, sin él no se emite nada.
2. **Instalación manual y no automática.** Es la decisión que no se ve, y va
   contra el camino por defecto del panel, que viene en automático al dar de
   alta un sitio proxeado. Se elige la manual porque **el repo tiene que poder
   ver que esta web mide**: es lo único que mantiene atados el fragmento y la
   prosa legal. Con la inyección automática la medición vive solo en un panel,
   `dist/` no la contiene, y nada —ni la puerta, ni una revisión, ni un `grep`—
   puede notar que los legales la están negando.
3. **Los legales cuelgan del mismo token.** No es una comodidad: es lo que hace
   imposible el fallo que origina este ADR. Con un solo origen, o están la
   medición y su texto, o no está ninguna de las dos.

   Son **tres** los sitios que cambian, y el tercero es el que no estaba en el
   ticket y apareció revisando: además del párrafo de `cookies.astro` y del
   apartado 7 de `privacidad.astro`, el **apartado 2** de privacidad afirmaba de
   pasada que «los únicos datos que se tratan son los que tú facilitas», y eso
   deja de ser verdad en cuanto la web mide. Es el mismo fallo escrito sin
   darse cuenta, y es el argumento de que esto no era un interruptor: una
   afirmación de ausencia se cuela en cualquier frase.

Dicho al revés, que es como se entiende: **lo que no se declara en el repo no
existe para los legales**, así que lo que mide tiene que estar declarado en el
repo.

## Consecuencias

### Entra un tercero en el HTML, y eso revisa al ADR-0010

El [ADR-0010](0010-sin-cookies-y-por-tanto-sin-banner.md) decía en
«Verificación» que la plantilla hace cierta su promesa por construcción porque
no hay «ni analítica, ni terceros incrustados, ni código que escriba en el
dispositivo». Con un token puesto, **dos de esas tres cosas dejan de ser
verdad**: hay analítica y hay un tercero incrustado.

La tercera —la que sostiene la decisión— sigue en pie: **no se escribe nada en
el dispositivo.** Y es la única que importa para el banner, porque lo que exige
consentimiento es almacenar o acceder a información en el equipo del visitante.
Así que el ADR-0010 **no queda revocado, queda revisado**: su decisión aguanta
intacta y su verificación pasa de trivial a necesaria. Lo que hay que
comprobar, abajo.

Dos cosas que este ADR **no** autoriza, para que no se lea como una puerta
abierta:

- **Analítica con cookies sigue fuera.** Ese disparador es el del ADR-0010 y
  arrastra el banner con bloqueo previo. No ha cambiado.
- **Incrustar terceros en general sigue fuera.** Lo que entra es un fragmento
  de medición que no escribe en el dispositivo. Un `<iframe>` de un vídeo o de
  un mapa pone cookies por su cuenta y sigue siendo el disparador que muerde
  sin avisar.

### La puerta no comprueba esto, y no debería

La coherencia entre la medición y la prosa **no se verifica, se construye**:
las dos salen de la misma constante, así que no pueden divergir. Una
comprobación en `scripts/check.mjs` que buscase la frase «no utiliza cookies
ni herramientas de medición de audiencia» en `dist/` no añadiría ninguna
garantía y sí una fragilidad: cambiar una palabra del legal dejaría la puerta
en rojo por un motivo que no es un fallo. Se decidió no añadirla.

Lo que sí queda sin red, y no se puede tapar desde aquí:

- **La inyección automática activada en el panel sin token en el repo.** Mide,
  y los legales lo niegan. El fragmento no está en `dist/` —aparece al
  servir—, así que la puerta no puede verlo ni en principio. Vive como aviso en
  el comentario de la constante y en el README.
- **Las dos instalaciones a la vez.** Cuenta cada visita dos veces. Tampoco se
  ve desde el repo.

### Hoy no hay CSP, y el día que la haya el fragmento necesita dos líneas

Comprobado al implementarlo: `public/_headers` no declara ninguna
`Content-Security-Policy`, así que nada bloquea el fragmento. Si alguna web
añade una —y es una buena idea—, el beacon necesita
`static.cloudflareinsights.com` en `script-src` y, en instalación manual,
`cloudflareinsights.com` en `connect-src`. Queda escrito aquí porque el síntoma
de olvidarlo es el peor de los posibles: la web funciona, el panel no recibe
nada, y el único rastro está en la consola del navegador de quien visita.

### Cambiar de servicio es cambiar tres sitios, y está escrito

El servicio está nombrado en los dos legales a propósito: un texto que dijera
«una herramienta de analítica» sin decir cuál no cumple lo que el RGPD pide. Si
una web se va a Plausible o a Umami, lo que se toca es la constante, la etiqueta
del layout y los tres párrafos. Son cinco sitios y no uno, y es el precio de que
los legales digan la verdad en vez de una generalidad.

## Cuándo deja de valer

- **Cuando Cloudflare deje de servir el beacon desde su propio dominio** y
  pase a inyectarlo como primera parte también en instalación manual. Entonces
  desaparece la única desventaja de este camino y conviene revisar la tabla de
  arriba.
- **Cuando el plan de la web incluya las HTTP Analytics de pago.** Con *Page
  views*, *Visits* y filtro por *Path* en el panel, la pregunta «cuántas visitas
  tengo» se responde **sin fragmento y sin tercero**, y entonces lo correcto es
  quitar el token y dejar los legales en su versión sin medición. Es la versión
  de esto que hoy no está disponible gratis.
- **Cuando haga falta medir algo que exija estado en el navegador** —embudos,
  usuarios recurrentes, atribución de campañas—. Ese disparador no es de este
  ADR: es el del [ADR-0010](0010-sin-cookies-y-por-tanto-sin-banner.md), y lo
  que entra con él es el ticket del banner completo.

## Verificación

Lo que afirma este ADR es comprobable, y conviene comprobarlo en **los dos
estados**, porque son dos sitios distintos:

- **Sin token.** Lo medido al implementarlo: `dist/` sale idéntico al de antes
  del cambio en los seis ficheros servidos —idéntico de contenido; las únicas
  diferencias son blancos entre etiquetas que ningún navegador distingue— y no
  queda ni una aparición de `cloudflareinsights` en todo `dist/`.
- **Con token.** El fragmento aparece una vez por página en las seis, los dos
  apartados legales describen la medición en vez de negarla, y `pnpm check` y
  `pnpm check:release` siguen en verde. Las **dos puertas en los dos estados**
  —cuatro pasadas— se corrieron al implementar el #36.
- **Y lo que solo se ve publicado:** que el panel de Cloudflare recibe visitas
  y que **ninguna respuesta lleva `Set-Cookie`** ni deja nada en el
  almacenamiento del navegador. Esa es la comprobación del ADR-0010 que dejó de
  ser trivial, y está entre las que el
  [README](../../README.md#lo-que-solo-se-comprueba-con-la-web-publicada) deja
  para cuando la web está en pie.

Una advertencia sobre las fuentes, porque afecta a un texto legal: que Cloudflare
Web Analytics no use cookies ni almacenamiento del navegador **no está en la
documentación técnica**. Está en su web de producto y en el blog del
lanzamiento, y la prosa legal de la plantilla lo atribuye —«Cloudflare
declara que…»— en vez de afirmarlo en nombre propio. El detalle de qué página
dice qué, en [`docs/contexto/legales.md`](../contexto/legales.md).
