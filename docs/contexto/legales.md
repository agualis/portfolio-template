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
actual.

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

**No hay que correr nada a mano: `pnpm check` falla** si en el texto de
cualquier página de `dist/` hay un blanco delante de `,`, `.`, `;` o `:`. Vive
en `scripts/check.mjs`, cuyo seam ya era `dist/`, y rompe en los dos modos
—regresión incluida— porque es un defecto determinista y baratísimo de medir.

Dos cosas de la implementación que importan al editar estos textos:

- **Mira el texto visible, no el marcado.** Se quitan `<script>`, `<style>` y
  los atributos (se van con su etiqueta), y también el texto `sr-only`, que en
  pantalla no ocupa nada. Y **los blancos se colapsan antes de buscar**, que es
  lo que la receta manual de aquí no hacía: su regex usaba `.`, que no casa
  saltos de línea — justo el carácter del gotcha—, y por eso daba 0 avisos ante
  el defecto que hay medido en [`formulario.md`](formulario.md).
- **Las cifras se descartan por el dígito de la derecha**, así que un `3 .5`
  partido no molesta. `1 . 2`, con blanco a los dos lados, sí se marca — está
  roto en pantalla igual.

Lo que la puerta **no** puede hacer por ti es construir los cuatro textos: estos
ficheros son condicionales y cada build enseña uno. Siguen haciendo falta las
dos pasadas de siempre, ahora como builds y no como grep: con los campos
opcionales de `CONTACTO` **rellenos** y **vacíos**, y con
`WEB3FORMS_ACCESS_KEY` puesta y sin poner, que es lo que decide las cláusulas
del formulario en privacidad (ver [`formulario.md`](formulario.md)).

```sh
pnpm check   # y otra vez tras cambiar los opcionales y la clave en config.ts
```

Las cuatro combinaciones se comprobaron en verde al implementar el #25, así que
lo que caza una segunda pasada es lo que *tú* acabas de escribir.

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
