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

Nada lo caza. La puerta **no revisa marcado** (la tabla está en
[AGENTS.md](../../AGENTS.md#qué-revisa-cada-capa--y-qué-no-revisa-nadie)) y el
fichero fuente se lee perfecto.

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

Y la comprobación, que es de treinta segundos: construir y buscar un espacio
delante de un signo de puntuación en el HTML servido.

```sh
pnpm build
python3 -c "
import re
for f in ['dist/aviso-legal/index.html','dist/privacidad/index.html','dist/cookies/index.html']:
    cuerpo = open(f).read().split('<main',1)[1].split('</main>')[0]
    for m in re.finditer(r'.{40}\s[,.;:](?![0-9])', cuerpo):
        print(f, repr(m.group(0)))
"
```

Vale la pena correrla con los campos opcionales de `CONTACTO` **rellenos** y
**vacíos**: son dos textos distintos y solo uno de los dos se ve al construir.
Y desde el #9, también con `WEB3FORMS_ACCESS_KEY` puesta y sin poner, que es lo
que decide las cláusulas del formulario en privacidad (ver
[`formulario.md`](formulario.md)).

> **Esta receta tiene un punto ciego, medido en el #9: no caza el espacio
> cuando lo pone un salto de línea.** El regex usa `.`, y `.` no casa saltos
> —justo el caso del gotcha—. Con el defecto presente delante de un
> `EnlaceExterno`, da 0 avisos. La variante que sí lo caza mira el texto
> **visible** (quita los `sr-only` y colapsa los blancos como el navegador) y
> está en [`formulario.md`](formulario.md); es la que conviene portar al #25.

Y una pega que conviene no disimular: una regla que depende de que alguien se
acuerde de correr un comando es, a plazo, una regla que no existe —el mismo
argumento con el que `AGENTS.md` justifica el hook de la referencia—. El freno
mecánico es el
[issue #25](https://github.com/agualis/portfolio-template/issues/25): esta misma
comprobación dentro de `scripts/check.mjs`, cuyo seam ya es `dist/`. Mientras no
esté, esto es manual.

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
