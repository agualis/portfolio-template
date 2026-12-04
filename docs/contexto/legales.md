# Las páginas legales

Lo que hay que saber antes de tocar `aviso-legal.astro`, `privacidad.astro`,
`cookies.astro` o `PaginaLegal.astro`. La advertencia para quien **usa** la
plantilla no está aquí, está a la vista en el
[README](../../README.md#la-capa-legal-es-un-punto-de-partida-no-asesoramiento).

## Sin cookies es el camino por defecto, y es una decisión

La plantilla nace con **analítica sin cookies → sin banner de consentimiento**,
y por eso la política de cookies es un texto corto que explica justo eso. Viene
de pasito, donde está marcada como decisión que no se cambia a la ligera.

Lo que importa de esta decisión es **cuándo se toma**: el momento de decidir que
no hay cookies es *antes* de enchufar la analítica, no cuando alguien pida el
banner. Si una web futura mete analítica con cookies, lo que entra con ella no
es un ajuste:

- reescribir `cookies.astro` con la tabla de cookies, su finalidad y su
  caducidad,
- implementar el banner **y el bloqueo previo**: las cookies no pueden
  instalarse antes del consentimiento, que es la parte que casi todas las
  implementaciones caseras se saltan,
- y recoger el consentimiento de forma que se pueda retirar igual de fácil.

O sea: es un ticket, no una línea. Si se va a reabrir, se reabre con un ADR,
porque cambia lo que la web promete al visitante.

→ La decisión vive en el
**[ADR-0010](../adr/0010-sin-cookies-y-por-tanto-sin-banner.md)**, que es el
único sitio donde se razona, y lleva dentro el disparador que la reabriría —
incluido el que muerde sin avisar: un `<iframe>` de un tercero que ponga cookies
por su cuenta.

Hay analítica que no necesita nada de esto (la que no escribe en el dispositivo
ni crea identificadores persistentes). Esa es la que encaja con la decisión
actual, y **desde el #36 viene cableada**: abajo.

## La analítica sin cookies, y por qué toca estos textos

Está enchufada con un token en `config.ts` (`CLOUDFLARE_ANALYTICS_TOKEN`) y la
decide el **[ADR-0011](../adr/0011-la-analitica-sin-cookies-se-declara-en-el-repo.md)**,
que es donde se razona: qué servicio, por qué el token se declara en el repo y
no solo en el panel de Cloudflare, y por qué eso revisa una parte del ADR-0010.
Lo que hace falta saber **al editar estos textos** es esto:

**Los legales nunca dijeron «sin cookies»: decían «sin medición de
audiencia».** Es una afirmación más fuerte, estaba en dos sitios y en plano, y
es lo que convierte esto en más que un interruptor:

- `cookies.astro` decía «tampoco emplea herramientas de analítica o de medición
  de audiencia que requieran almacenar información en tu dispositivo» — con la
  coletilla del almacenamiento, así que leída con lupa aguanta;
- `privacidad.astro`, apartado 7, decía «Esta web no utiliza cookies ni
  herramientas de medición de audiencia» — **sin coletilla, y eso no aguanta**.

Una web midiendo con el apartado 7 intacto publica un legal falso. No rompe
nada, no sale en la puerta y puede vivir años, que es el perfil del fallo que
esta capa existe para evitar.

De ahí la forma que tiene ahora: **los párrafos cuelgan del mismo token que
emite el fragmento de medición**, igual que las cláusulas del formulario cuelgan
de la clave de Web3Forms. No se verifica la coherencia: se construye, porque las
dos cosas salen de una sola constante.

Y son **tres** párrafos, no dos. El tercero no estaba en el ticket y salió al
revisar: el **apartado 2** de privacidad decía «los únicos datos que se tratan
son los que tú facilitas voluntariamente», que es una afirmación de ausencia
colada en una frase que habla de otra cosa. Con analítica es falsa, porque la
medición trata datos técnicos de cada visita sin que nadie facilite nada. Si
editas estos textos, **la afirmación a cazar no es la palabra «analítica»: es
cualquier «solo», «únicos» o «ninguno»**, que es donde se esconde.

### Al redactar con analítica: lo que Cloudflare documenta y lo que no

Esto es lo que más cuidado pide, y no se deduce leyendo sus páginas por encima.
**Que Cloudflare Web Analytics no use cookies no está en la documentación
técnica.** Comprobado página por página al implementar el #36:

| Dónde | Qué dice sobre cookies |
|---|---|
| `developers.cloudflare.com/web-analytics/` y su FAQ | **nada** |
| `.../web-analytics/data-metrics/data-origin-and-collection/` | **nada**; lo que sí dice es qué recoge: métricas de tiempos vía `performance.getEntriesByType('navigation')`, y que «Cloudflare does not track individual end users across our customers' Internet properties» |
| `www.cloudflare.com/web-analytics/` (producto) | «does not use any client-side state, such as cookies or localStorage» y que no hacen *fingerprinting* por IP o *User Agent* |
| `blog.cloudflare.com/privacy-first-web-analytics/` | lo mismo, y cómo cuentan una visita: por la web de procedencia, no por IP |

Y de ahí la regla de redacción: **la prosa legal lo atribuye, no lo afirma en
nombre propio.** Dice «Cloudflare declara que para hacerlo no utiliza
cookies…», porque lo que sostiene la frase es una página de marketing y un
blog, no una especificación. La diferencia importa el día que alguien pida la
fuente.

Dos cosas que la prosa **no** dice, y es deliberado:

- **No afirma nada sobre la dirección IP.** Ninguna página de Cloudflare dice si
  se guarda, se trunca o se descarta. Afirmar que no se guarda sería poner en un
  texto legal un dato sin comprobar — la misma disciplina que la cláusula de
  Web3Forms, que no dice qué hace con los envíos.
- **No promete anonimato.** Promete lo que de verdad decide el banner: que no se
  almacena ni se accede a información en el dispositivo.

### El servicio va con nombre y apellido en los dos textos

A propósito: «una herramienta de analítica» sin decir cuál no cumple lo que el
RGPD pide, y por lo mismo se **enlaza su política de privacidad** y no solo su
página de producto — es la misma regla que sigue la cláusula de Web3Forms. El
coste es que cambiar de servicio toca cinco sitios —la constante, la etiqueta
del layout y los tres párrafos— y está escrito en el ADR-0011 para que no se
descubra a mitad.

### Lo que no tiene red, y hay que saberlo antes de enchufarlo

**Si en el panel de Cloudflare se deja la inyección automática** —que es como
viene al dar de alta un sitio proxeado— el fragmento lo mete Cloudflare al
servir, no la plantilla. Mide igual, y entonces **los legales niegan una
medición que existe sin que nada pueda detectarlo**: el fragmento no está en
`dist/`, aparece al servir, así que el seam de la puerta no lo alcanza ni en
principio. El README dice elegir la instalación manual, y el comentario de la
constante dice por qué.

## Ningún dato del titular escrito en los textos

Los tres legales se rellenan desde `TITULAR` (nombre, nombre comercial, NIF) y
`CONTACTO` (email, teléfono, domicilio) de [`src/config.ts`](../../src/config.ts).
No es elegancia: el fallo clásico al copiar textos legales de otra web es
actualizar el NIF en uno de los tres ficheros y dejar los otros dos mintiendo
durante años. Con un solo origen, o están los tres bien o están los tres mal.

Dos consecuencias prácticas:

- **El domicilio y el teléfono son opcionales.** Quien trabaja desde casa no
  publica su dirección, así que las cláusulas que los mencionan se **componen**
  y desaparecen enteras si el dato falta. No se imprime un hueco, y desde luego
  no se imprime «domicilio en undefined».

  La composición vive en `config.ts` y no en las plantillas: `domicilioPostal()`
  da la forma de una línea que piden los legales y `localidadPostal()` la segunda
  línea que pinta el pie, hermanas de `hrefTelefono()`. Escrita en la plantilla,
  esa misma línea acababa copiada en tres ficheros y cambiar el formato de la
  dirección era editar los tres.
- **El nombre comercial solo se menciona si difiere del fiscal.** Viene igualado
  a `SITE.nombre` por defecto, y «X, que opera bajo el nombre comercial X» no
  informa de nada.

## El gotcha: en Astro, el salto de línea es un espacio

Esto costó un rato y no se deduce leyendo el `.astro`. En una plantilla de
Astro, el salto de línea entre una etiqueta (o una expresión) y lo que sigue
**se emite como espacio de verdad**; no se colapsa como en JSX. Así que esto:

```astro
<strong>{TITULAR.nombre}</strong>
{nombreComercial && <>, que opera bajo el nombre comercial «{nombreComercial}»</>}
```

publica `Nombre Apellido , que opera…`, con un espacio antes de la coma. Y el
salto de línea no lo pones tú: lo pone `oxfmt` al partir una línea larga, así
que aparece *después* de escribir la frase, al formatear.

Leyendo el código no lo caza nada: la puerta **no revisa marcado** (la tabla
está en
[AGENTS.md](../../AGENTS.md#qué-revisa-cada-capa--y-qué-no-revisa-nadie)) y el
fichero fuente se lee perfecto. Lo que lo caza, desde el #25, es la puerta
mirando el HTML emitido — abajo.

De ahí la regla de estas tres páginas:

> **La puntuación no puede quedar separada de lo que la precede por un salto de
> línea.** Como el salto lo mete el formateador y no tú, la regla se cumple
> comprobando el HTML construido *después* de `pnpm format`, no leyendo el
> `.astro`.

En la práctica:

- las cláusulas con condicionales se componen en el *frontmatter*, puntuación
  final incluida, y se imprimen como una sola expresión (`identificacion` en
  `aviso-legal.astro`, `responsable` en `privacidad.astro`);
- si una frase acabaría en un enlace, se reescribe para que el enlace quede en
  medio: «ante la autoridad de control, que en España es la *AEPD*, y atiende
  reclamaciones…» en vez de «… ante la *AEPD*.».

### Desde el #25 esto lo comprueba la puerta

**No hay que correr ningún comando a mano: `pnpm check` falla** si en el texto
de cualquier página de `dist/` hay un blanco delante de `,`, `.`, `;` o `:`.
Está en `scripts/check.mjs`, cuyo seam ya era `dist/`, y rompe también en
regresión. Cómo mira el texto y qué descarta —las cifras, entre otras cosas— es
tema del chequeo y vive en
[`chequeo-dist.md`](chequeo-dist.md#la-única-comprobación-que-lee-el-texto-y-no-el-marcado-25).

Lo que la puerta **no** puede hacer por ti es construir todas las versiones de
estos textos: los ficheros son condicionales y cada build enseña una. Así que la
pasada sigue siendo múltiple, solo que ahora es un `pnpm check` y no un grep.
Son **tres** interruptores independientes:

| Interruptor | Qué mueve |
|---|---|
| los campos opcionales de `CONTACTO`, **rellenos** y **vacíos** | el domicilio y el teléfono en los tres textos |
| `WEB3FORMS_ACCESS_KEY`, puesta y sin poner | las cláusulas del formulario en privacidad ([`formulario.md`](formulario.md)) |
| `CLOUDFLARE_ANALYTICS_TOKEN`, puesto y sin poner | los párrafos de medición de audiencia en cookies y en privacidad (#36) |

No hay que correr las ocho combinaciones por cada edición: **se corren las dos
del interruptor que has tocado.** Las cuatro del `CONTACTO` y Web3Forms salieron
en verde en el #25, y las dos del token en el #36, así que lo que caza una
segunda pasada es lo que *tú* acabas de escribir.

Y un detalle que se midió en el #36 y conviene no volver a averiguar: **el host
del fragmento de Cloudflare pasa la puerta sin tocar
`HOSTS_EXTERNOS_PERMITIDOS`.** La comprobación de dominio solo marca los hosts
que *deberían* ser el del sitio —los parecidos, los subdominios, los de
previsualización—, y `static.cloudflareinsights.com` no se parece a nada. La
válvula sigue vacía, que es donde debe estar.

También se midió lo contrario, que es el criterio de aceptación del #36: **sin
token, `dist/` sale idéntico** al de antes de cablear nada. Idéntico de
contenido, no byte a byte: las únicas diferencias son blancos entre etiquetas
—un `</footer>   </body>` donde antes había uno— que ningún navegador
distingue y que `compressHTML` ya no colapsa más.

## Las rutas están declaradas, y eso las hace obligatorias

Las tres van en `RUTAS_EXTRA` de `config.ts`, así que el pie las enlaza y
`pnpm check:release` **exige** que existan en `dist/` (ver
[`chequeo-dist.md`](chequeo-dist.md)). Además se citan entre sí, de modo que
quitar una de `RUTAS_EXTRA` sin borrar su página deja `pnpm check` en rojo por
enlace interno a una ruta no declarada. Que cueste es el punto.

## Lo que estos textos no hacen

- **No llevan `noindex`.** Son información obligatoria del sitio y se indexan.
- **No imprimen ninguna advertencia al visitante.** Decirle que el texto «puede
  no ser válido» sería peor que no tenerlo; la advertencia es para quien estrena
  la plantilla y vive en el README.
- **No hablan de un formulario que el sitio no tenga.** Esto es lo que más fácil
  se hace mal, y desde el #9 la regla se cumple de una forma que hay que
  conocer antes de editar `privacidad.astro`: **las cláusulas del formulario son
  condicionales**. La finalidad con sus campos (apartado 2), la casilla de
  consentimiento (3) y el encargado del tratamiento (4) cuelgan de
  `WEB3FORMS_ACCESS_KEY`, que es lo que de verdad decide si `/contacto/` pinta un
  formulario.

  Sin clave no hay formulario, así que el texto vuelve a describir un solo
  tratamiento —quien escribe al correo— y no menciona encargado alguno. Es la
  misma disciplina que el domicilio opcional: la cláusula desaparece entera en
  vez de imprimir una media verdad. Un texto que describiera un formulario
  inexistente no sería una plantilla rellenable: sería una declaración falsa
  publicada.

  Consecuencia al revisar: **ese fichero son dos textos y al construir solo se
  ve uno.** El detalle, en [`formulario.md`](formulario.md).
