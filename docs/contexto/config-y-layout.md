# `config.ts` y el layout mínimo

## `config.ts`: tres sitios donde la referencia duplicaba un dato

La convención «ningún dato del sitio dos veces» (AGENTS.md) se aplicó al portar
`src/config.ts`, y al hacerlo salieron tres copias que en la referencia pasan
desapercibidas porque los dos valores coinciden. Quedan anotadas para que no se
«arreglen» de vuelta:

- **El teléfono estaba dos veces**, como `telefono` («692 622 220») y
  `telefonoLink` («+34692622220»): el mismo número en dos formatos. Aquí vive
  solo en `telefono`, y el enlace lo compone `hrefTelefono()` quitando lo que no
  es dígito y poniendo delante `prefijoPais` (España por defecto). El modo de
  fallar de la versión duplicada es el malo: se actualiza uno y no el otro, y el
  botón de llamar marca el número viejo durante meses sin que nada falle.
- **La ciudad estaba dos veces**, en `SITE.ciudad` y en `CONTACTO.ciudad`. Se
  queda en `SITE.ciudad` y de ahí la leen el `address` del pie y el `areaServed`
  del JSON-LD (#10). `CONTACTO` guarda solo lo que es propio de la dirección
  postal, calle y CP.
- **Las rutas legales estaban escritas en el pie**, no en la configuración. Van
  en `RUTAS_EXTRA`, que es a la vez la franja secundaria del pie y la lista de
  rutas fuera de `NAV` que #3 cuenta para la cobertura.

Y una decisión que no es de duplicación sino de **modo de fallar**: los campos
opcionales de `CONTACTO` se entregan **comentados**, no con un valor de ejemplo.
Un marcador que se olvida de borrar acaba publicado —«Calle Falsa 123» en una
web real—, y uno comentado simplemente no existe. Esto también hace que el
estado por defecto del repo sea el caso que el #4 pedía comprobar: el sitio
construye con `CONTACTO` reducido a solo `email`.

## La cabecera de la plantilla no lleva JavaScript

La de la referencia trae hamburguesa, submenús al hover, cierre con Escape y
clic fuera: unas 70 líneas de script y un *breakpoint* en 1160px **calculado a
mano para seis enlaces y un botón** concretos. Nada de eso se puede portar a una
plantilla, que no sabe cuántos enlaces va a tener: el mismo corte con nueve
enlaces deja la fila partida y con tres desperdicia el ancho.

Aquí la navegación es una lista anidada que se reparte en varias líneas cuando
no cabe (`flex-wrap`), con los hijos sangrados y siempre visibles. Funciona con
teclado, con lector de pantalla y sin JS, y se comporta igual con tres enlaces
que con doce. La primera web que necesite un menú plegable lo añade cuando ya
conoce su menú de verdad, que es cuando ese *breakpoint* se puede calcular.

## El layout no pone `og:image` por defecto

La referencia usa su ilustración de portada como imagen de respaldo al
compartir. La plantilla no trae imágenes, y un `og:image` apuntando a un fichero
que no existe es **peor** que no ponerlo: las redes sociales pintan un hueco
roto en vez de ignorar la etiqueta. Sin la prop `imagen`, `BaseLayout` no emite
ni `og:image` ni `twitter:card`. Quien estrene la plantilla (#11) es quien tiene
una imagen de verdad que poner.

**El #10 tenía que decidir si se genera una por defecto, y decidió que no**: se
entrega el cableado —`src/imagen-og.ts`, una línea que apunta a un fichero de
`src/assets/`— y no la imagen. Una de relleno que alguien se olvida de sustituir
se publica justo donde más se ve, que es la tarjeta de WhatsApp. El razonamiento
entero y lo que se midió al cablearla están en [`seo.md`](seo.md).

## El icono sí se entrega, y por eso vive en `public/` (#35)

La decisión del #35 es la contraria a la de la imagen de compartir, y los dos
ficheros del repo que las razonan dicen cosas opuestas a propósito. Lo que las
separa es **quién pide la URL**:

- La imagen de compartir la piden los servidores de WhatsApp o LinkedIn
  **después** de leer el `<head>`, así que puede llevar hash en el nombre: pasa
  por `astro:assets`, se optimiza y la cachea el CDN para siempre.
- El icono lo piden navegadores que a veces **no leen el HTML** (`/favicon.ico`
  se pide de oficio, y lo mismo hacen lectores de RSS y algún bot), y además no
  cambia casi nunca. Un nombre con hash es justo lo que no le conviene. Va en
  `public/`, que Astro copia tal cual, y la etiqueta del layout apunta a una
  ruta fija.

Y como se entrega **puesto**, el icono no puede repetir el truco de los
opcionales de `config.ts` —comentar la línea— ni el de `imagen-og.ts` —no
entregar el fichero—: un navegador sin icono no se queda sin icono, pinta el
suyo. De ahí el marcador con freno en la puerta, cuyo diseño está en
[`chequeo-dist.md`](chequeo-dist.md).

### La etiqueta va cableada, y lo que la protege es la puerta

`<link rel="icon">` no está condicionada a nada, al contrario que `og:image`.
Condicionarla no era posible sin salirse del modelo: `public/` no está en el
grafo de módulos de Astro, así que el layout no puede «saber» si el fichero
está sin ir al disco por su cuenta.

No hace falta. Un `<link>` a un fichero que no existe lo caza la comprobación de
enlaces internos de `check.mjs`, porque `href` es exactamente lo que mira.
Medido borrando `dist/favicon.svg` con la línea puesta: `pnpm check` sale con 1
y **seis** fallos, uno por página, diciendo en cuál está el enlace roto. Así que
el estado «sin icono» sigue siendo legítimo —se borran el fichero y la línea—,
pero no se puede llegar a él a medias.

### Nadie valida el SVG, y muerde a la primera

El marcador se escribió con la referencia a los colores puesta tal cual
(`--tinta`, `--fondo`) dentro del comentario de cabecera, y eso **invalida el
fichero**: un comentario XML no puede contener un doble guion. La puerta no
abre el SVG —ni `oxfmt` lo formatea, ni `check.mjs` lo mira más allá de buscar
la marca— y Astro lo copia de `public/` sin leerlo, así que el fallo habría
viajado hasta el navegador, que sí lo rechaza. Salió al renderizarlo con
`sharp` para verlo. Si tocas el fichero, ábrelo después.

### Qué `Cache-Control` le cae, medido

Un icono en `public/` no entra en la regla `/_astro/*` de `public/_headers`, y
la pregunta de si merece una propia se contestó midiendo, con
`npx wrangler@4 dev` y `curl` (el montaje de [`seo.md`](seo.md)):

| Petición | `Cache-Control` |
|---|---|
| `/favicon.svg` | `public, max-age=0, must-revalidate`, con `ETag` |
| `/_astro/…css` (contraste) | `public, max-age=31536000, immutable` |
| `/favicon.ico` | — **404**: no hay respaldo, y con el SVG declarado nadie moderno lo pide |

**No se le añade regla**, y la razón es la contraria a la de `/_astro/*`: el
nombre no lleva hash, así que un `immutable` dejaría el icono viejo cacheado un
año después de un cambio de marca — la misma trampa que la plantilla comentada
de `/fuentes/*` en `public/_headers`. Lo que cae por defecto es revalidación con
`ETag`: un 304 por visita, que para 779 bytes es el reparto correcto.
