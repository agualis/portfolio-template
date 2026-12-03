/**
 * La imagen con la que se comparte el sitio cuando una página no trae la suya.
 *
 * ## Por qué esto es un fichero y no un campo de `config.ts`
 *
 * Porque **no puede** estar ahí, y conviene saberlo antes de intentar moverlo:
 * `src/config.ts` se importa desde `astro.config.mjs` y desde
 * `scripts/check.mjs`, o sea que lo evalúa Node a secas, sin Astro delante. Un
 * `import og from "./assets/og.jpg"` en ese fichero rompería las dos cosas —
 * Node no sabe importar un `.jpg`— y el fallo saldría en la puerta de calidad,
 * lejos de la causa. Aquí no pasa: de este módulo solo tira `BaseLayout`, que
 * sí corre dentro del build.
 *
 * ## La plantilla nace **sin** imagen, y eso es la decisión
 *
 * El issue #10 tenía que decidirlo y lo decide así: se entrega el cableado, no
 * la imagen. Dos razones, y la segunda es la que pesa:
 *
 * - La plantilla no trae diseño (AGENTS.md), y una imagen de compartir es
 *   diseño: tipografía, color y un logotipo que todavía no existe.
 * - Una imagen de relleno que alguien se olvida de sustituir **se publica**, y
 *   se publica en el sitio donde más se ve: la tarjeta de WhatsApp y de
 *   LinkedIn, que es lo primero que mira quien recibe el enlace. Es el mismo
 *   criterio que los opcionales de `config.ts`, donde los marcadores van
 *   comentados en vez de rellenos.
 *
 * Sin imagen, `BaseLayout` **no emite ni `og:image` ni `twitter:card`**, y la
 * tarjeta sale con título y descripción. Eso se ve bien. Lo que se ve mal es un
 * `og:image` apuntando a un fichero que no existe: las redes pintan un hueco
 * roto en vez de ignorar la etiqueta, y por eso no hay un respaldo «por si
 * acaso» (está en docs/contexto/config-y-layout.md desde el #4).
 *
 * ## Cómo ponerla
 *
 * Deja el fichero en `src/assets/` —**no** en `public/`: lo que importa de
 * pasar por `src/` es que la imagen entra en el pipeline de `astro:assets`, se
 * optimiza y sale con hash en el nombre, que es lo que la hace cacheable para
 * siempre por la regla de `/_astro/*` de `public/_headers`— y cambia estas dos
 * líneas:
 *
 * ```ts
 * // import ogPorDefecto from "./assets/og.jpg";
 * export const IMAGEN_OG: ImageMetadata | undefined = undefined;
 * ```
 *
 * **Deja la anotación de tipo.** Sin ella el tipo de la constante cambia según
 * haya imagen o no, y la rama de `BaseLayout` que no se cumple pasa a ser
 * código muerto sin que nada avise — el mismo caso que
 * `WEB3FORMS_ACCESS_KEY`, explicado en `config.ts`.
 *
 * La medida de referencia es **1200 × 630**. Si solo hay una imagen más baja,
 * no se recorta ni se amplía: ver `ANCHO_OG`.
 */
// El tipo se importa en vez de usar el `ImageMetadata` global, y no es
// cosmético: ese global lo declara `.astro/types.d.ts`, que **lo genera el
// build**. Como `pnpm check` corre `lint` antes de `build`, en un árbol limpio
// —el CI— el tipo no existe todavía y oxlint para con «'ImageMetadata' is an
// 'error' type». En local pasa inadvertido porque `.astro/` ya está de un build
// anterior: es la clase de fallo que solo aparece en CI.
import type { ImageMetadata } from "astro";

// import ogPorDefecto from "./assets/og.jpg";
export const IMAGEN_OG: ImageMetadata | undefined = undefined;

/**
 * Ancho al que se pide la imagen por defecto. Es **lo único** que se le pide.
 *
 * No se pide el alto, y es una decisión heredada de la web de referencia que
 * conviene no redescubrir: si el original no llega a los 630 px de alto
 * «ideales», exigirlos obliga a recortar la imagen o a ampliarla, y ampliar es
 * perder nitidez justo en la única imagen que la gente va a ver antes de entrar
 * en la web. Pidiendo solo el ancho, la proporción se respeta y la tarjeta sale
 * algo más baja: eso las redes lo encajan sin quejarse.
 *
 * Con Astro 7 la parte de ampliar ya no depende de nosotros —su servicio de
 * imágenes **no amplía nunca** (docs/contexto/astro-7.md)—, así que pedir un
 * alto que el original no da ahora recortaría. Misma conclusión, un motivo más.
 */
export const ANCHO_OG = 1200;

/**
 * Formato en el que se emite la imagen de compartir.
 *
 * Es el único sitio del repo donde **no** se quiere el formato moderno. Astro
 * convierte a WebP por defecto, que es lo correcto para una imagen que se
 * pinta en la página; para una tarjeta social es un riesgo asimétrico: lo que
 * se gana son unos kilobytes en una imagen que el visitante no llega a
 * descargar —la piden los servidores de la red social, no el navegador— y lo
 * que se pierde, si el que la lee no entiende WebP, es la tarjeta entera. El
 * fallo además no se ve desde la web: todo correcto en `dist/`, y el enlace sale
 * sin imagen al pegarlo.
 *
 * JPEG lo entiende todo, es lo que llevan hoy las tarjetas de medio internet y
 * aquí el peso no decide nada.
 */
export const FORMATO_OG = "jpeg";
