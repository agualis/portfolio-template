// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SITE_URL } from "./src/config.ts";

// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // El dominio no se escribe aquí: sale de src/config.ts, que es la única
  // fuente de verdad del sitio. Si aparece dos veces, es un bug.
  site: SITE_URL,

  // Decisión de pareja, no dos ajustes independientes: una sola forma canónica
  // de cada URL, la que acaba en "/". Con dos formas servibles, el sitemap, los
  // enlaces internos y el CDN discrepan entre sí y Google indexa duplicados.
  // De aquí cuelgan dos piezas posteriores: el html_handling de Cloudflare y la
  // normalización de rutas del chequeo determinista, que comparan rutas contra
  // dist/ y necesitan saber de antemano cuál es la forma buena.
  trailingSlash: "always",

  build: {
    // Cada ruta es un directorio con su index.html, lo que hace que el disco
    // tenga la misma forma que las URLs: /sobre-mi/ ↔ dist/sobre-mi/index.html.
    // Es lo que permite verificar el sitio mirando ficheros en vez de levantarlo.
    format: "directory",
  },

  // Astro 7 estrenó 'jsx' como valor por defecto: aplica las reglas de espacios
  // en blanco de JSX, y eso come el espacio entre dos elementos inline que estén
  // en líneas distintas (<em>uno</em>\n<em>dos</em> → "unodos"). En prosa
  // castellana con enlaces y negritas, el formateador parte esas líneas solo, y
  // el fallo no rompe el build: sale como un error visual que alguien tiene que
  // cazar a ojo. Volvemos a true, que comprime sin pérdida, a cambio de tener
  // que escribir {" "} nunca.
  compressHTML: true,

  integrations: [sitemap()],

  image: {
    // Sigue existiendo en 7 y sigue viniendo apagada: sin esto las imágenes
    // responsive se sirven con srcset pero sin los estilos que las hacen
    // encajar en su hueco. Se enciende salvo que la web estilice las imágenes
    // a mano.
    responsiveStyles: true,
  },
});
