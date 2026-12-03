/*
 * `/robots.txt` — endpoint, no fichero estático en `public/`.
 *
 * La diferencia no es de estilo: la línea `Sitemap:` tiene que llevar el
 * dominio **absoluto**, y un fichero en `public/` obligaría a escribirlo ahí a
 * mano. Eso es el dominio del sitio por segunda vez, que es un bug según
 * AGENTS.md — y de los que no avisan: al estrenar la plantilla se rellena
 * `SITE_URL` y el robots se queda señalando el sitemap de `ejemplo.com`.
 *
 * Es `text/plain` a propósito y no la cabecera que Astro pondría por la
 * extensión: sin ella algunos rastreadores no lo parsean.
 *
 * ## Dos cosas que conviene saber antes de tocarlo
 *
 * **Se sirve sin barra final** —`/robots.txt`, nunca `/robots.txt/`— aunque el
 * resto del sitio vaya en `trailingSlash: "always"`. Es el comportamiento de
 * Astro 7 para los endpoints con extensión en el nombre, y es independiente de
 * esa opción (docs/contexto/astro-7.md). La excepción no se queda en Astro: el
 * CDN también tiene que servirla sin forzar la barra, y eso se comprueba con
 * `curl` contra el despliegue, no en `dist/` (docs/contexto/seo.md).
 *
 * **Abre el sitio entero a los rastreadores**, y el `noindex` del host de
 * staging no sale de aquí: es una cabecera `X-Robots-Tag` en `public/_headers`.
 * No se puede resolver en este fichero porque un robots.txt no distingue el
 * host desde el que se sirve, y un `Disallow: /` aquí dejaría también el
 * dominio real fuera de Google.
 */
import type { APIRoute } from "astro";
import { SITE_URL } from "../config";

export const GET: APIRoute = () => {
  // `sitemap-index.xml` y no `sitemap.xml`: es el nombre que emite
  // `@astrojs/sitemap`. El otro es el error clásico, y falla en silencio — por
  // eso `scripts/check.mjs` comprueba que esta URL exista de verdad en `dist/`.
  const cuerpo = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${SITE_URL}/sitemap-index.xml`,
    "",
  ].join("\n");

  return new Response(cuerpo, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
