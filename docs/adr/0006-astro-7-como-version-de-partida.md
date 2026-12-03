# ADR-0006 — Astro 7 es la versión de partida, y no se hereda la 5 de la referencia

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

Casi todo lo que hay en este repo se extrajo de un proyecto real que va en
**Astro 5.18.2**. La plantilla podía nacer ahí —copiar y que funcione a la
primera— o nacer en la versión del día, **7.4.14**, y pagar la adaptación.

Lo que mueve la decisión es la asimetría del coste en el tiempo. Una plantilla
tiene una vida distinta de un proyecto: cada web que nazca de ella arranca en la
versión que la plantilla traiga, y **se queda ahí** hasta que alguien decida
actualizarla. Nacer dos *majors* por detrás no es empezar con deuda: es repartir
esa deuda a todas las webs que vengan, cada una con su propia actualización
pendiente. Y la actualización es más barata ahora, con una portada y cuatro
páginas, que dentro de dos años en cinco repos distintos con contenido real.

El coste de nacer en 7 es concreto y acotado: **lo que se extrae de la
referencia hay que adaptarlo, no copiarlo literal**, y hay que averiguar qué
cambió en dos *majors*. Esa averiguación se hace una vez; copiar literal la
aplaza y la multiplica.

## Decisión

**La plantilla va en Astro 7.4.14 (`astro@^7`), y lo averiguado al cruzar los
dos *majors* queda escrito para que nadie lo repita.**

Lo que esto obliga, como regla permanente del repo mientras exista el andamio de
la extracción:

> Lo que venga del proyecto de referencia **se adapta**. Un fichero copiado tal
> cual desde un repo en Astro 5 es sospechoso por defecto.

El inventario de los cambios 5 → 7, con el detalle de cada uno y de cómo se
verificó, vive en [`docs/contexto/astro-7.md`](../contexto/astro-7.md) y **no se
copia aquí**: es lo que convierte esta decisión en algo utilizable en vez de un
número de versión, y mantenerlo en dos sitios es garantizar que divergen.

Lo que sí pertenece a la decisión es el **índice de lo que rompe en silencio**,
porque es la lista que alguien tiene que haber leído antes de portar algo de la
referencia. Cada fila se amplía en ese fichero:

| Cambio | Qué implica aquí |
|---|---|
| `compressHTML` pasa de `true` a `'jsx'` | se fija explícitamente en `true`; es la única opción en la que Astro se movió y la plantilla se quedó, y tiene su propio ADR ([ADR-0007](0007-compresshtml-true-contra-el-defecto-nuevo-de-astro-7.md)) |
| Zod sale de `astro/zod`, y es **Zod 4** | afecta a cualquier web que defina colecciones; la plantilla no trae ninguna |
| **Desaparecidos** en v6: `Astro.glob()`, `emitESMImage()`, `<ViewTransitions />`, colecciones *legacy* | son los nombres que un ejemplo de internet o un agente con memoria de la 5 va a escribir |
| Endpoints con extensión en el nombre se sirven **solo sin barra final** | es la excepción documentada del [ADR-0001](0001-una-forma-canonica-por-url.md): `/robots.txt` no lleva `/` y **no es un fallo** |
| Compilador en Rust, más estricto | una etiqueta sin cerrar es error de build, y el anidamiento inválido ya no se autocorrige |
| Markdown por defecto es Sätteri, y `markdown.remarkPlugins`/`rehypePlugins` están **deprecadas** en los tipos de la propia 7.4.14 | si una web necesita plugins, la vía es `markdown.processor`, no las dos opciones viejas que usan todos los ejemplos |
| `src/fetch.ts` es un **nombre reservado** | no crear ese fichero |
| `image.responsiveStyles` sigue existiendo y sigue viniendo en `false` | no se volvió el comportamiento por defecto; y sola no hace nada sin `image.layout` |

El suelo de Node lo pone esta versión —`engines` de `astro@7.4.14` publicado en
npm dice `>=22.23.4`, que es la única fuente que lo dice con exactitud: las
guías de actualización no citan el suelo de 7—. El **techo** no lo pone Astro,
que no tiene: lo pone el hosting, y es otra decisión
([ADR-0008](0008-node-24-una-lts-por-detras-a-proposito.md)).

## Consecuencias

### El compilador estricto es una ventaja, no un peaje

Lo que en la referencia pasaba en silencio aquí rompe el build. Eso es
exactamente lo que esta plantilla quiere de todas sus capas: romper en CI y no
en producción. La contrapartida está medida: un `<div>` sin cerrar lo cazan tres
capas a la vez, una de ellas el propio compilador.

### Hay un camino que esta decisión deja sin probar

La referencia tiene cosas que esta plantilla no porta a propósito —colecciones
de contenido, su paleta, sus componentes de cliente—. Son justo las áreas donde
más cambió la 5 → 7 (Zod 4, el servicio de imágenes, el Markdown). Así que el
inventario de arriba **cubre lo que se portó, no todo lo que podría portarse**:
la primera web que defina colecciones va a encontrarse con la parte de Zod 4 sin
recorrer. Está dicho ahí, no se descubre.

### Las webs que nazcan de aquí heredan un `^7`

Con `^7` entran los *minors* y los parches, y los *majors* no. Actualizar de
*major* es trabajo de cada web, y es una decisión suya: esta plantilla no baja
mejoras a los repos que ya nacieron de ella (lo dice el
[README](../../README.md#lo-que-esta-plantilla-no-hace)).

## Cuándo deja de valer

- **Cuando salga Astro 8.** Entonces esta decisión no se renueva
  automáticamente: se repite el mismo razonamiento, y la respuesta por defecto
  para la **plantilla** es subir —con el inventario de cambios escrito, como se
  hizo aquí—. Para una web ya publicada la respuesta por defecto es la
  contraria: quedarse, y subir cuando haya un motivo.
- **Si una web necesita algo que solo existe en una versión anterior.** No se
  degrada la plantilla: esa web fija su versión y escribe su propio ADR
  explicando por qué se queda atrás.
- **Si el suelo de Node de una futura versión de Astro sube por encima de lo que
  preinstala el hosting.** Entonces manda el hosting y la versión de Astro queda
  limitada por él, no al revés — ver el
  [ADR-0008](0008-node-24-una-lts-por-detras-a-proposito.md), que es donde vive
  ese criterio.

## Verificación

- `pnpm check` en verde sobre el esqueleto completo en 7.4.14: lint, formato,
  tipos, build y el chequeo sobre `dist/`.
- El suelo de Node, comprobado con `npm view astro@latest engines` y no deducido
  de las guías.
- `image.responsiveStyles` y su dependencia de `image.layout`, verificadas en
  los tipos de la propia Astro (`astro/dist/types/public/config.d.ts`) y no por
  analogía con la referencia.
- El efecto de `compressHTML` reproducido en este repo con una página de prueba,
  mismo fuente y solo cambiando la opción — la tabla está en el
  [ADR-0007](0007-compresshtml-true-contra-el-defecto-nuevo-de-astro-7.md).

El resto del inventario está verificado **contra las guías oficiales** de
[v6](https://docs.astro.build/en/guides/upgrade-to/v6/) y
[v7](https://docs.astro.build/en/guides/upgrade-to/v7/), que es documentación y
no medición: lo que se ha reproducido a mano está marcado como tal en
`docs/contexto/astro-7.md` y lo que no, también.
