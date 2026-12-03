# ADR-0007 — `compressHTML: true`: la plantilla se queda donde Astro 7 dejó de estar

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

Astro 7 cambió el valor por defecto de `compressHTML` de `true` a `'jsx'`, que
aplica las reglas de espacios en blanco de JSX al comprimir el HTML. Reproducido
en este repo con una página de prueba, mismo fuente y cambiando solo la opción:

```astro
<p>
  <em>uno</em>
  <em>dos</em>
</p>
```

| `compressHTML` | Sale |
|---|---|
| `'jsx'` (por defecto en 7) | `<p><em>uno</em><em>dos</em></p>` → **«unodos»** |
| `true` (lo que usamos) | `<p> <em>uno</em> <em>dos</em> </p>` → «uno dos» |

`'jsx'` conserva el espacio solo si los dos elementos están en la **misma
línea**; si el separador es un salto de línea, se lo come.

Y aquí está lo que convierte un detalle de formato en una decisión estructural:
**el salto de línea no lo pone quien escribe la frase, lo pone el formateador**.
`oxfmt` parte las líneas largas por su cuenta al correr `pnpm format`, así que
el defecto se introduce **después** de escribir el texto, en prosa que ya estaba
bien. En castellano con enlaces y negritas —que es justo lo que hay en una web
de escaparate y en sus páginas legales— eso ocurre solo.

El modo de fallar es el peor de los posibles: **no rompe el build**. Ninguna
capa de la puerta de calidad lo ve —la puerta no opina sobre marcado— y el
fichero fuente se lee perfecto. Sale como un error visual que alguien tiene que
cazar leyendo la página publicada, palabra por palabra.

## Decisión

**`compressHTML: true`, fijado explícitamente en `astro.config.mjs` con el
porqué al lado.**

Esta plantilla se sale del valor por defecto de Astro en cinco opciones
—`trailingSlash` y `build.format` son el [ADR-0001](0001-una-forma-canonica-por-url.md),
e `image.layout` con `image.responsiveStyles` van juntas y su porqué está en
[`esqueleto.md`](../contexto/esqueleto.md#imageresponsivestyles-no-hace-nada-sin-imagelayout)—,
pero `compressHTML` es la única donde **Astro se movió y nosotros nos
quedamos**: las otras cuatro eligen un valor sobre un defecto que nunca
cambió. Esa diferencia es lo que le da ADR propio en vez de una línea de
comentario, porque es la que crea el riesgo: un valor que contradice el defecto
**nuevo** es exactamente lo que alguien «arregla» más adelante —un agente que
normaliza la configuración, o una persona leyendo las notas de la versión—
devolviéndolo al defecto sin saber qué estaba comprando.

Se descarta la alternativa real, que existe: dejar `'jsx'` y sembrar `{" "}` a
mano donde haga falta. Exige acordarse en cada párrafo de cada página, para
siempre, en un repo cuyo contenido lo va a escribir gente que no ha leído este
documento.

## Consecuencias

### Lo que se renuncia, dicho claro

Las reglas de espacios de JSX. No se pueden usar, y con ellas se va la
posibilidad de controlar el espaciado colocando los elementos en la misma línea
o no. Aquí no hacen falta: no hay JSX en este repo, y `true` comprime sin
pérdida.

### Esto no tapa el otro problema del espaciado, que es distinto

Conviene no confundirlos, porque los dos son «un espacio donde no debería».
`compressHTML: 'jsx'` **quita** un espacio que hacía falta. El gotcha de la
prosa en Astro —documentado en [`legales.md`](../contexto/legales.md) y ampliado
en [`formulario.md`](../contexto/formulario.md)— **añade** uno delante de un
signo de puntuación, porque en una plantilla de Astro el salto de línea se emite
como espacio de verdad.

`compressHTML: true` es la causa de que el segundo exista: el espacio se
conserva. Son la misma moneda y hay que aceptar las dos caras. La cara buena —no
perder espacios en la prosa— paga mejor que la mala, porque el espacio de más se
puede cazar con una comprobación sobre el HTML construido y el espacio de menos
no se distingue de una palabra compuesta. Esa comprobación está camino de ser
mecánica en el [issue
#25](https://github.com/agualis/portfolio-template/issues/25).

### Si una web quiere el comportamiento de JSX

Es un cambio de una línea en `astro.config.mjs`. Lo que no es de una línea es lo
que viene detrás: revisar la prosa de todas las páginas buscando palabras
pegadas, y adquirir la costumbre de los `{" "}`. Por eso no se deja como «ajusta
esto si quieres» sino como una decisión que se reabre.

## Cuándo deja de valer

- **Cuando Astro deje de ofrecer `true`** y `'jsx'` sea el único comportamiento.
  Entonces esto no se puede sostener y lo que entra es la disciplina de los `{"
  "}`, con una comprobación sobre `dist/` que busque palabras pegadas — que es
  trabajo nuevo y no una línea de config.
- **Cuando el espaciado de la prosa deje de depender del formateador.** Si algún
  día `oxfmt` dejara de partir líneas dentro de párrafos, o la documentación y
  el contenido dejaran de pasar por él, el argumento central —«el defecto lo
  introduce el formateador, no el autor»— se cae y la decisión se puede reabrir
  sin coste.
- **Y no deja de valer por esto:** porque alguien note que `'jsx'` es el defecto
  del framework y que ir contra el defecto es raro. Ese es el motivo por el que
  este ADR existe, no un argumento para revisarlo.

## Verificación

Reproducido en este repo, no deducido de la documentación: la tabla de arriba
sale de construir la misma página de prueba con las dos opciones y leer el HTML
emitido. Esa medición es toda la que hay, y vive aquí — `esqueleto.md` tenía la
suya y se redujo a un puntero a este ADR para no mantener dos copias.

El otro lado del espaciado —el espacio que **sobra** delante de un signo de
puntuación, que esta decisión hace posible— está medido en
[`legales.md`](../contexto/legales.md) y en
[`formulario.md`](../contexto/formulario.md), con la receta para cazarlo.
