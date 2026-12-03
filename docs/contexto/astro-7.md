# Astro: de la referencia (5.18.2) a la plantilla (7.4.14)

`pasito-web` va en **Astro 5.18.2** y esta plantilla nace en **7.4.14**. Son dos
*majors* de diferencia, así que **lo que se extrae de pasito se adapta, no se
copia literal**. Verificado contra las guías oficiales de
[v6](https://docs.astro.build/en/guides/upgrade-to/v6/) y
[v7](https://docs.astro.build/en/guides/upgrade-to/v7/) y, donde se indica,
reproducido a mano en este repo.

### Lo que ya está resuelto en el esqueleto

| Cambio | Cómo queda aquí |
|---|---|
| **Suelo de Node**: la guía de v6 pide ≥22.12.0; el `engines` de `astro@7.4.14` publicado en npm lo sube a **`>=22.23.4`** (comprobado con `npm view astro@latest engines`, que es la única fuente que lo dice con exactitud: las guías de actualización no citan el suelo de 7) | `.nvmrc` fija el *major* `24` y `engines.node` declara `>=22.23.4`. El techo no lo pone Astro, que no tiene: lo pone Cloudflare. Ver [«Por qué Node 24»](esqueleto.md#por-qué-node-24-y-no-la-lts-del-día). **Restricción para el #6**: el CI tiene que leer `.nvmrc` en vez de repetir el número a mano, porque son dos sitios editables por separado y hoy nada impide que divergan. Mientras el #6 no exista, la coherencia es una intención escrita aquí, no algo que el repo garantice. |
| **`compressHTML` pasa de `true` a `'jsx'`** | Fijado explícitamente en `true`: es la única opción en la que Astro se movió y la plantilla se quedó donde estaba. El porqué, en [ADR-0007](../adr/0007-compresshtml-true-contra-el-defecto-nuevo-de-astro-7.md). |
| **`image.responsiveStyles`** — había que comprobar si seguía existiendo en 7 o se había vuelto el comportamiento por defecto | **Sigue existiendo y sigue viniendo en `false`.** Lo que cambió en v6 es *cómo* se emiten esos estilos (antes se calculaban en runtime y se inyectaban en un atributo `style`; ahora se generan en un módulo virtual en tiempo de compilación), no la opción. Se mantiene encendida, **y acompañada de `image.layout`**: ver más abajo, porque sola no hace nada. |

### Lo que muerde cuando se porten los tickets siguientes

- **Zod sale de `astro/zod`**, no de `astro:content` ni de `astro:schema`: v6 los
  deprecó. Astro 7 trae **Zod 4**. Afecta a cualquier web que defina colecciones
  (la plantilla no trae ninguna, a propósito).
- **Desaparecidos en v6**: `Astro.glob()`, `emitESMImage()`,
  `<ViewTransitions />` y las colecciones de contenido *legacy*.
- **El servicio de imágenes ya no amplía** nunca, y recorta por defecto sin
  necesidad de `fit`.
- **Endpoints con extensión en el nombre** se sirven **solo sin barra final**, y
  eso es así *independientemente* de `trailingSlash`. Con
  `trailingSlash: "always"` en el resto del sitio queda una excepción que hay que
  tener presente en el SEO (#10) y en la normalización de rutas del chequeo (#3):
  `/robots.txt` no lleva `/` al final y **no es un fallo**. Afecta también a los
  ficheros que emite `@astrojs/sitemap` (`sitemap-index.xml` y `sitemap-0.xml`,
  no `sitemap.xml`), por si el chequeo acaba comprobándolos.
- **Compilador en Rust** por defecto en 7, más estricto: una etiqueta sin cerrar
  es error y el anidamiento inválido ya no se autocorrige. Al portar plantillas
  de pasito, lo que allí pasaba en silencio aquí rompe el build. Es una mejora:
  rompe en CI en vez de en producción.
- **Markdown por defecto es Sätteri**, no remark/rehype, y
  `@astrojs/markdown-remark` **ya no se instala solo**. Para usar plugins de
  remark/rehype hay que instalarlo e indicar `markdown: { processor: unified() }`.
  Las opciones `markdown.remarkPlugins` y `markdown.rehypePlugins` siguen
  funcionando y ahora exigen también ese paquete, pero **están marcadas como
  deprecadas** en los tipos de la propia 7.4.14 («will be removed in a future
  major version. Pass plugins to the configured `markdown.processor` instead»).
  O sea: si una web necesita plugins, la vía es `markdown.processor`, no esas dos
  opciones, aunque los ejemplos que se encuentren por ahí usen las viejas.
- **`src/fetch.ts` es un nombre reservado** en 7 (el enrutado avanzado viene
  activado). No crear ese fichero.
- **`@astrojs/db` ya no existe** y por debajo va **Vite 8**.

