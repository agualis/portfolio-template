# ADR-0005 — Sin CMS: el contenido vive en el repo, versionado en git

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

Es la decisión más silenciosa de esta plantilla y la que más condiciona para
quién sirve. No aparece en ninguna línea de configuración: aparece en lo que
**no** hay — ni panel de administración, ni base de datos, ni editor visual, ni
usuarios. El contenido de la web son ficheros del repo, y cambiarlo es un
commit.

Una plantilla que no escribe esto se la encuentra el primer proyecto que la use
**como resultado y no como razonamiento**, y entonces hace una de dos cosas, las
dos malas: la cambia por una corazonada —«esto necesita un CMS»— o la mantiene
sin entenderla y le vende a un cliente una web que no puede editar.

El público de esta plantilla es una web de escaparate de autónomo o de un
negocio pequeño: unas pocas páginas, contenido que cambia dos o tres veces al
año, y una persona al otro lado que no es técnica y que **no tiene tiempo
sobrante**. El CMS que se le ofrecería —headless con su panel, o WordPress—
tiene un coste que no se paga una vez:

- **Hosting con estado**: ya no basta un CDN. Hay un servicio que mantener
  encendido, con su plan de pago y su factura mensual.
- **Mantenimiento perpetuo**: actualizaciones de seguridad que no se pueden
  posponer, y una superficie de ataque donde antes había ficheros estáticos.
- **Y el coste que de verdad decide: nadie lo usa.** Un panel que se visita dos
  veces al año no se aprende. Lo que pasa en la práctica es que el cliente
  escribe el texto en un correo y pide que se lo cambien — exactamente lo que
  habría hecho sin CMS, pero pagando el CMS.

Y hay una ventaja del lado contrario que no se nombra lo suficiente: con el
contenido en git, **el contenido entra por la misma puerta que el código**. La
puerta de calidad ([ADR-0002](0002-puerta-estatica-sobre-oxc.md)) y el chequeo
sobre `dist/` revisan los enlaces internos, el dominio y el SEO de cada cambio
de texto. Un CMS publica directo: un enlace roto escrito en el panel sale a
producción sin que nada lo mire.

## Decisión

**No hay CMS. El contenido vive en el repo —Markdown y `.astro`—, versionado en
git, y se publica con un push a `main`.** `src/config.ts` es la fuente única de
verdad de los datos del sitio; el contenido largo, cuando una web lo necesite,
va en colecciones de Astro que **cada web define** (la plantilla no trae
ninguna, a propósito).

Y la consecuencia se declara como parte de la decisión, no se deja implícita:

> **El modelo de edición es «el cliente escribe, el desarrollador aplica».**

No es un efecto secundario que haya que disimular: es el contrato. El cliente
manda el texto por el canal que le resulte natural —un correo, un mensaje— y
quien mantiene la web lo aplica en un commit. Con los tiempos de respuesta que
eso implica y la dependencia que eso crea.

## Consecuencias

### Cuándo esta plantilla es la herramienta equivocada

Esto es lo que hay que leer antes de usarla, y es la mitad útil de este ADR.
**No la uses** si:

- **El cliente quiere publicar él, sin intermediario.** Es un requisito legítimo
  y aquí no se puede cumplir. Prometer que «ya le pasas los textos» a quien
  pidió autonomía es vender otra cosa.
- **El contenido cambia a menudo o es urgente.** Precios que se mueven cada mes,
  disponibilidad, horarios de temporada, un blog con cadencia. Cada cambio es un
  commit de otra persona: si la web necesita cambiar hoy y esa persona está de
  vacaciones, la web no cambia.
- **Hay varias personas editando**, o alguien que no es quien construyó la web.
  Sin panel no hay permisos ni revisión; hay acceso al repo o nada.
- **La relación con el cliente se va a terminar.** Una web que solo puede
  mantener su desarrollador es una web que muere con la relación — a menos que
  se diga por adelantado y el cliente lo acepte a ojos abiertos. Decirlo es
  parte del trabajo, no letra pequeña.

Si cualquiera de esos cuatro aplica, el camino es un CMS, y esta plantilla no es
el punto de partida: es el punto de partida equivocado.

### Lo que se gana, para no contar solo el coste

Factura de hosting cercana a cero, nada que actualizar por seguridad, ninguna
superficie de ataque con estado, y un historial de git donde **cada cambio de
texto tiene fecha, autor y la posibilidad de revertirse**. Más la puerta de
calidad pasando por delante de cada cambio de contenido, que es lo que ningún
panel ofrece.

### La plantilla no trae modelo de contenido, y eso es coherente con esto

No hay colecciones ni esquemas. Las colecciones se tallan a medida de lo que
publica cada web, y una plantilla que trajera las de su primer proyecto estaría
imponiendo la forma de ese proyecto a los siguientes. Está declarado en
[`AGENTS.md`](../../AGENTS.md) entre lo que el repo deliberadamente no trae y en
la primera sección del [README](../../README.md#lo-que-esta-plantilla-no-hace).

### El cliente tiene que enterarse antes de decir sí

Consecuencia operativa, no técnica: el modelo de edición se explica **antes** de
empezar, no cuando llega la primera petición de cambio. Es la conversación que
evita la única forma seria de que esta decisión salga mal, que es un cliente
descubriendo en el mes tres que no puede tocar su propia web.

## Cuándo deja de valer

El disparador no es el tamaño del sitio ni el número de páginas: es **quién
necesita editar**.

- **Cuando el cliente pida publicar él y eso sea un requisito y no un deseo.**
  Entonces se reabre con un ADR, y la salida natural no es tirar la plantilla:
  es un CMS *git-backed* —un editor que commitea en este mismo repo— que
  conserva el hosting estático, la puerta de calidad y el historial, y solo
  añade el panel. Es la migración barata, y existe precisamente porque el
  contenido estaba en git.
- **Cuando el contenido pase a cambiar varias veces al mes.** El umbral útil es
  ese: a esa frecuencia, el coste de «el cliente escribe, el desarrollador
  aplica» supera el de mantener un panel.
- **Cuando editen varias personas**, porque entonces hacen falta permisos y
  revisión, y eso no se improvisa sobre accesos al repo.
- **Y no deja de valer por esto:** porque el sitio crezca a treinta páginas, ni
  porque haya que añadir un blog. Las dos cosas se resuelven con colecciones de
  Astro y contenido en Markdown, sin reabrir nada.

## Verificación

No hay nada que medir: es una decisión de alcance, no una configuración. Lo que
sí se puede comprobar es que el repo la respeta —ningún servicio con estado,
ninguna dependencia de base de datos, ninguna colección de contenido— y que lo
que la decisión promete está escrito donde lo lee quien estrena la plantilla: la
primera sección del README, antes de la lista de virtudes.
