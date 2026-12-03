# SEO: lo que se midió al montarlo

El SEO técnico de la plantilla —sitemap, `robots.txt`, `canonical`, Open Graph y
JSON-LD— tiene una característica que lo separa del resto del repo: **casi todo
lo que puede romperse aquí se rompe sin que nada falle**. El build pasa, las
páginas se ven bien, la puerta sale en verde, y lo único que ocurre es que Google
no encuentra el sitemap o que el enlace compartido sale sin tarjeta. Por eso este
fichero está escrito alrededor de los modos de fallar y no de las opciones.

## `/robots.txt` es un endpoint, y eso obliga a comprobarlo en el CDN

Hay dos decisiones encadenadas, y la segunda es la que sorprende.

La primera: `src/pages/robots.txt.ts` es un **endpoint**, no un fichero en
`public/`. El motivo es la línea `Sitemap:`, que necesita el dominio absoluto:
en `public/robots.txt` habría que escribirlo a mano, y eso es el dominio del
sitio por segunda vez. El modo de fallar de la versión estática no es dramático
pero es seguro: se estrena la plantilla, se rellena `SITE_URL`, y el robots se
queda señalando el sitemap de `ejemplo.com` para siempre.

La segunda: en Astro 6+ **los endpoints con extensión en el nombre se sirven
solo sin barra final**, y eso es independiente de `trailingSlash`
([`astro-7.md`](astro-7.md)). O sea que el sitio entero va con barra final y
`/robots.txt` es la única excepción. El riesgo real no está en Astro, que ya lo
hace así, sino en el CDN: `wrangler.jsonc` lleva
`html_handling: "force-trailing-slash"`, y si eso alcanzara a los ficheros con
extensión, `/robots.txt` llegaría redirigido a `/robots.txt/` y ningún
rastreador lo leería. El fichero estaría perfecto en `dist/` y la web entera
funcionaría.

### Medido, y no contra `dist/`

Esa comprobación **no se puede hacer mirando ficheros**, que es el seam de
`scripts/check.mjs`. Hace falta el runtime. Se midió con `npx wrangler@4 dev`
—que sirve `dist/` con el mismo router de assets que usa Cloudflare en
producción, leyendo este mismo `wrangler.jsonc`— y `curl` sin `-L`:

| Petición | Respuesta |
|---|---|
| `/robots.txt` | **200**, `text/plain` — sin redirección |
| `/robots.txt/` | 404 — no hay una segunda forma de la misma URL |
| `/sitemap-index.xml` | **200**, `application/xml` |
| `/sitemap-0.xml` | **200**, `application/xml` |
| `/contacto` | **307** → `/contacto/` |
| `/contacto/` | 200 |

La fila de `/contacto` es la que da valor a las demás: demuestra que
`force-trailing-slash` **estaba activo** durante la medición, así que el 200 de
`/robots.txt` no es el de una opción apagada. `html_handling` no alcanza a los
ficheros con extensión, y la excepción de Astro sobrevive al CDN.

Receta, para repetirla cuando se toque `wrangler.jsonc` o el endpoint:

```sh
pnpm build
npx --yes wrangler@4 dev --port 8791 &
curl -s -o /dev/null -D - http://127.0.0.1:8791/robots.txt   # 200, sin Location
curl -s -o /dev/null -D - http://127.0.0.1:8791/contacto     # 307, con Location
```

**Lo que esto no es**: un despliegue. Es el mismo runtime y la misma config, en
local. Queda una comprobación que solo se puede hacer con la web publicada —el
mismo `curl` contra el host de Workers o el dominio real— y es el último paso
del ritual de arranque, en el README. Lo que sí se agota aquí es la duda de
diseño: la forma de `/robots.txt` no depende de nada que cambie al desplegar.

### Y de paso, dos afirmaciones de `cloudflare.md` que estaban sin reproducir

El mismo montaje sirve para medir `public/_headers`, que hasta ahora era
inferencia (ver [`cloudflare.md`](cloudflare.md), «El `noindex` de staging»).
Con `curl -H "Host: ..."`:

| `Host` de la petición | `X-Robots-Tag` |
|---|---|
| `miproyecto.micuenta.workers.dev` | `noindex` |
| `ejemplo.com` (el dominio real) | **ausente** |
| `a.b.c.workers.dev` (tres etiquetas) | ausente |

Las dos primeras filas son el contrato entero de esa regla: el staging no se
indexa y el dominio real **no** hereda el `noindex` —que es el fallo caro, un
sitio publicado e invisible—. La tercera confirma el límite que allí se dejó
escrito como deducción: un `:placeholder` para en el punto, así que un host con
una etiqueta más no casa.

Nótese el matiz, porque la tabla de AGENTS.md sigue siendo cierta: esto no
**valida la sintaxis** de `_headers` —una línea basura sigue pasando en
silencio— sino que **observa su comportamiento**. Son cosas distintas, y la
segunda es la que de verdad se quería saber.

## El JSON-LD: un solo `@id`, y el tipo se elige

Dos cosas que la web de referencia resolvió y que conviene no redescubrir, y una
que hubo que generalizar.

**El `@id` es el mismo en todas las páginas** (`<SITE_URL>/#entidad`). Es lo que
le dice a Google que las veinte páginas hablan de un negocio y no de veinte. El
descuido fácil es componerlo con la URL de cada página, y entonces se publican
tantas entidades como páginas y ninguna acumula la autoridad de las demás. Por
eso la ficha la emite `BaseLayout` y no cada página.

**Un campo que no se sabe no se emite.** Un JSON-LD con campos vacíos es peor
que no tenerlo: `"telephone": ""` no es «no tengo teléfono», es una respuesta
mal dada. El mecanismo es que `JSON.stringify` descarta las propiedades
`undefined`, así que los campos sueltos se asignan y desaparecen solos. Lo que
**no** se puede dejar a eso son los objetos y las listas: `{ campo: undefined }`
sobrevive como `{}` y `[undefined]` como `[null]`. Esos se construyen aparte en
`src/datos-estructurados.ts`.

**Lo que hubo que generalizar es el tipo de entidad.** La referencia es un
`LocalBusiness` con dirección, coordenadas, `hasMap` y horario, porque es un
centro al que la gente va. **Un autónomo sin local no es un `LocalBusiness`**:
ese tipo es un negocio *en un sitio*, así que Google espera de él dirección
postal y horario de apertura — y publicar el domicilio es justo lo que quien
trabaja desde casa no quiere. Así que el tipo se elige en `TIPO_ENTIDAD`
(`Person`, `ProfessionalService` o `LocalBusiness`) y por defecto es
`ProfessionalService`, que es el que menos supone.

De ahí sale una regla que **filtra aunque el dato esté puesto**: coordenadas,
mapa, horario y `areaServed` solo se emiten si el tipo es un lugar a ojos de
schema.org, o sea nunca para `Person`. No es celo: el caso real es alguien que
rellenó el config entero y luego cambió `TIPO_ENTIDAD` a `Person`, y no tiene por
qué acordarse de ir a vaciar cuatro campos que ya no aplican.

**La dirección postal es la excepción**, y conviene saber por qué antes de
«arreglarla»: `address` sí es una propiedad válida de `Person`, y sobre todo la
dirección ya está publicada en el pie y en los legales en cuanto se rellena
`CONTACTO.direccion`. Callarla solo en el JSON-LD no protegería nada —sería
esconderle a Google un dato que está a la vista en todas las páginas— así que la
decisión de no publicar el domicilio se toma donde se puede tomar: dejando ese
campo sin rellenar, que es como viene la plantilla.

El `HORARIO` se portó como **lista de tramos** y no como el `{ dias, abre,
cierra }` plano de la referencia, porque con uno solo no se puede decir «de lunes
a viernes de 9 a 14 y los sábados por la mañana», que es el caso corriente. Y los
días van tipados en inglés (`"Monday"`) porque escribir «Lunes» no rompe nada:
Google descarta el horario entero sin decir nada.

## La imagen de compartir: el cableado sí, la imagen no

El #4 dejó esta decisión abierta y aquí se cierra: **la plantilla trae el
mecanismo y no la imagen** (el porqué largo está en la cabecera de
`src/imagen-og.ts`). Sin imagen no se emiten ni `og:image` ni `twitter:card`, y
la tarjeta sale con título y descripción, que se ve bien. Lo que se ve mal es un
`og:image` apuntando a un fichero que no existe: las redes pintan un hueco roto
en vez de ignorar la etiqueta, y una imagen de relleno que alguien se olvida de
sustituir se publica en el sitio donde más se ve.

Tres cosas que se midieron al cablearla:

- **Pasa por `astro:assets` (`getImage`), no por una copia en `public/`.** Así
  se optimiza y sale con hash en el nombre, que es lo que la hace cacheable para
  siempre por la regla de `/_astro/*` de `public/_headers` (comprobado: la
  respuesta trae `Cache-Control: ..., immutable`).
- **Solo se le pide el ancho.** Es la nota que dejó la referencia y sigue
  valiendo: si el original no da el alto, exigirlo obliga a recortar o a
  ampliar. Medido con un original de 1500 × 500 y `ANCHO_OG = 1200`: sale
  1200 × 400, sin recorte y sin ampliar.
- **Se pide en JPEG, que es la única imagen del repo donde no se quiere WebP.**
  Astro convierte a WebP por defecto, y para una imagen de la página es lo
  correcto; para una tarjeta social el riesgo es asimétrico —se ganan unos
  kilobytes que el visitante no llega a descargar y se puede perder la tarjeta
  entera— y el fallo no se ve desde la web. Con `layout: "none"` además sale
  **un** fichero: sin eso, Astro genera el juego de anchos de `image.layout` y
  emite seis variantes para una etiqueta que no tiene `srcset`.

## Lo que la puerta aprendió a ver (y lo que sigue sin ver nadie)

`scripts/check.mjs` ganó tres comprobaciones, las tres contra fallos silenciosos
y las tres verificadas sembrando el fallo:

| Comprobación | Fallo sembrado | Lo que sale |
|---|---|---|
| `og:image` resuelve en `dist/` | el hash cambiado a mano | `og:image apunta a un fichero que no existe en dist` |
| `robots.txt` existe y su `Sitemap:` también | `Sitemap: /sitemap.xml` (el error clásico, frente al `sitemap-index.xml` que emite `@astrojs/sitemap`) | `robots.txt declara un sitemap que no existe en dist` |
| el sitemap publica cada URL **en su forma canónica** | `/contacto` en vez de `/contacto/` | `El sitemap publica una URL que dist/ no sirve en esa forma` |

La tercera tiene letra pequeña que explica por qué es una función aparte y no una
llamada a `ficheroDeRuta`: ese ayudante **normaliza la barra final** —tiene que
hacerlo, porque compara rutas escritas a mano— así que da por bueno `/contacto`.
Para un enlace es correcto, el CDN redirige y el visitante llega; para un sitemap
no, porque lo que se le entrega a Google es una lista de 307. Es la segunda mitad
de [ADR-0001](../adr/0001-una-forma-canonica-por-url.md).

Y lo que sigue sin ver nadie, que es lo que hay que revisar a mano:

- **Si el JSON-LD dice la verdad.** Que no tenga campos vacíos se comprueba
  solo; que `TIPO_ENTIDAD` sea el que corresponde al negocio, no. Un
  `ProfessionalService` con la dirección de casa es válido y es un error.
- **El validador de Google.** La estructura se comprobó a mano para los tres
  tipos, con todos los opcionales puestos y con ninguno. Pasarlo por
  [Rich Results Test](https://search.google.com/test/rich-results) necesita una
  URL pública, así que es un paso del arranque y no de la puerta.
- **Que la tarjeta se vea bien.** El `og:image` existe y mide lo que debe; si la
  imagen es legible a tamaño de tarjeta es un juicio que ninguna puerta hace.
