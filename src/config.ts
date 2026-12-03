/**
 * Fuente única de verdad del sitio.
 *
 * Por ahora solo vive aquí el dominio, que es lo que el esqueleto necesita para
 * construir. El ticket #4 trae el resto (contacto, navegación, titular) y es
 * también quien decide la forma definitiva de este fichero.
 *
 * Se importa desde astro.config.mjs, así que tiene que poder evaluarse en Node
 * sin pasar por Astro: nada de `astro:` ni de dependencias del runtime.
 */

/**
 * Dominio canónico, sin barra final.
 *
 * Es un marcador de posición: cada web que nazca de la plantilla lo sustituye
 * en el ritual de arranque. De aquí salen las URLs absolutas del sitemap y los
 * canonical, de modo que dejarlo sin tocar se nota en producción.
 */
export const SITE_URL = "https://ejemplo.com";

/**
 * Nombre del sitio, tal y como se lee.
 *
 * Vive aquí porque aparece en más de un sitio por naturaleza (el `<title>` y el
 * encabezado visible), y la convención del repo es que un dato del sitio no se
 * escriba dos veces. También es un marcador de posición.
 */
export const SITE_TITLE = "portfolio-template";
