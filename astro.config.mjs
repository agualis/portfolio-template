// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SITE_URL } from "./src/config.ts";

// El razonamiento largo de estas decisiones está en
// docs/contexto/esqueleto.md, con las
// comprobaciones que las respaldan. Aquí queda solo lo que hay que saber para
// no deshacerlas por error.
// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // El dominio no se escribe aquí: sale de src/config.ts, que es la única
  // fuente de verdad del sitio. Si aparece dos veces, es un bug.
  site: SITE_URL,

  // trailingSlash y build.format son una sola decisión, no dos ajustes
  // independientes: juntos dejan una única forma canónica de cada URL —la que
  // acaba en "/"— y hacen que el disco tenga la misma forma que las URLs
  // (/sobre-mi/ ↔ dist/sobre-mi/index.html). Eso es lo que permite verificar el
  // sitio mirando ficheros en vez de levantarlo, y es lo que hay que replicar
  // en el CDN para que no sirva una segunda forma de cada URL. Si se toca una
  // de las dos, hay que revisar el chequeo (#3) y Cloudflare (#5).
  trailingSlash: "always",
  build: {
    format: "directory",
  },

  // Astro 7 estrenó 'jsx' como valor por defecto, que aplica las reglas de
  // espacios en blanco de JSX y se come el espacio entre dos elementos inline
  // separados por un salto de línea (<em>uno</em>⏎<em>dos</em> → "unodos").
  // El formateador parte esas líneas por su cuenta, así que el fallo se
  // introduce solo, y no rompe el build: sale como un error visual que alguien
  // tiene que cazar leyendo la página. Con true no hace falta sembrar {" "} a
  // mano; el precio es renunciar a las reglas de JSX, que aquí no hacen falta.
  compressHTML: true,

  integrations: [sitemap()],

  image: {
    // Las dos opciones van juntas a la fuerza: responsiveStyles no hace nada
    // si no hay un layout ("constrained", "full-width" o "fixed"), ni en la
    // configuración ni en la prop del componente. Encenderla sola —como está
    // en la web de referencia— deja un ajuste inerte que parece activo.
    // "constrained" es el que corresponde a un sitio de escaparate: la imagen
    // se adapta a su hueco sin pasar de su tamaño original, que es justo lo
    // que evita el servir imágenes enormes a pantallas pequeñas.
    layout: "constrained",
    responsiveStyles: true,
  },
});
