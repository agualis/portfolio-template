#!/usr/bin/env node
// @ts-check
/**
 * Chequeo determinista del sitio construido.
 *
 * El seam es `dist/`, no el código fuente: se comprueba lo que de verdad se va
 * a servir. Un enlace puede estar perfecto en el `.astro` y romperse por la
 * ruta que Astro acabó emitiendo.
 *
 * ## Dos puertas, dos varas
 *
 *   node scripts/check.mjs            → REGRESIÓN (segura por commit)
 *
 *       Falla solo ante lo que nunca debe pasar: un enlace interno a una ruta
 *       que nadie ha declarado (o sea, un typo), una URL que apunta a un host
 *       que debería ser el nuestro y no lo es, un `og:image` que señala un
 *       fichero inexistente, un espacio delante de un signo de puntuación en
 *       el texto servido, y las tres formas de romper el SEO en silencio
 *       —sitemap ausente, `robots.txt` ausente o apuntando a un sitemap que no
 *       está, y un sitemap que publica URLs en una forma que el sitio no
 *       sirve—. Lo que es trabajo de arranque pendiente **avisa, no rompe**:
 *       una ruta declarada pero aún sin construir, y el icono de la plantilla
 *       sin sustituir.
 *
 *   node scripts/check.mjs --release  → COBERTURA (puerta de publicación)
 *
 *       Lo anterior y además exige que **todas** las rutas declaradas en `NAV`
 *       y `RUTAS_EXTRA` existan en `dist/`. Los avisos pasan a ser fallos, así
 *       que aquí el icono de la plantilla sin sustituir frena la publicación.
 *
 * La separación es el punto, no un detalle de implementación: una web en
 * construcción no se puede medir con la vara de una web publicada. Declarar en
 * `config.ts` las páginas que se quieren antes de escribirlas es la forma de
 * planificar que esta plantilla propone, y con una sola puerta eso dejaría el
 * repo en rojo desde el primer día — que es como se aprende a ignorar una
 * puerta.
 *
 * Los corren `pnpm check` y `pnpm check:release`, que construyen antes.
 *
 * ## Sin dependencias y en un solo fichero
 *
 * A propósito: esto lo hereda cada web que nazca de la plantilla, y es de lo
 * primero que alguien va a tener que leer y tocar.
 *
 * La lista de rutas declaradas tampoco se mantiene aquí: sale de
 * `src/config.ts`, que se **importa de verdad** (Node le quita los tipos al
 * vuelo; medido en docs/contexto/chequeo-dist.md). Eso impone una condición a
 * `config.ts`: solo
 * sintaxis **borrable**. Valen las anotaciones de tipo, `interface` y
 * `export type`; no valen `enum`, `namespace` ni las propiedades declaradas en
 * el constructor. Si se cuela una, Node para con
 * `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` y la línea exacta.
 *
 * ## El seam para probarlo: módulo primero, programa después
 *
 * Quien revisa es `revisaDist({ dist, release })`, que recibe el directorio
 * **desde fuera** y **devuelve** los fallos y los avisos en vez de imprimirlos.
 * Al final del fichero está la cáscara de línea de órdenes: le pasa el `dist/`
 * del repo, imprime el informe y elige el código de salida.
 *
 * Ese corte es lo que hace probable el script sin lanzar un proceso ni parsear
 * su salida de texto: las pruebas de `check.test.mjs` montan un `dist/` de
 * mentira en un directorio temporal y leen el resultado. Y es también la razón
 * del guard del final — sin él, importar el módulo pondría a revisar el `dist/`
 * del repo.
 *
 * Dos precondiciones se quedan en la cáscara, porque no son comprobaciones del
 * sitio sino de que haya algo que comprobar: que `dist/` exista, y que
 * `SITE_URL` se pueda parsear.
 *
 * ## Lo que este chequeo NO puede ver
 *
 * Importa tanto como lo que sí ve, porque es lo que hay que revisar a mano:
 *
 * - **Un typo en `SITE_URL`.** Es la definición de «nuestro dominio», así que
 *   no hay nada contra lo que contrastarlo. Lo que sí caza es que el resto del
 *   HTML no concuerde con él, que es la forma habitual del accidente.
 * - **Un dominio de pruebas que no se parezca al nuestro**, tipo
 *   `otro-nombre.net`. La comprobación de hosts no puede prohibir los dominios
 *   ajenos —una web enlaza a redes sociales— así que solo marca los que
 *   *deberían* ser el nuestro: los parecidos, los subdominios y los de
 *   previsualización. Uno con nombre propio pasa sin decir nada.
 * - **Enlaces relativos** (`../algo/`) y **enlaces externos rotos**: los
 *   primeros no se usan aquí (las rutas internas son absolutas del sitio) y los
 *   segundos exigirían red, y entonces el chequeo deja de ser determinista.
 * - **Casi nada de la plantilla**: a11y, `<img>` sin `alt`. La única excepción
 *   es el espaciado de la puntuación, y está aquí porque el defecto solo se ve
 *   en el HTML emitido: el `.astro` se lee perfecto. Ver la tabla de AGENTS.md,
 *   que es donde se mantiene el reparto por capas.
 * - **Si el CDN sirve de verdad lo que hay en `dist/`.** El seam es el disco, y
 *   `/robots.txt` es el caso donde eso no basta: existe como fichero y aun así
 *   podría llegar redirigido a `/robots.txt/`. Eso se mide con `curl` contra
 *   Workers, y la receta está en docs/contexto/seo.md.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { NAV, RUTAS_EXTRA, SITE_URL } from "../src/config.ts";

/**
 * Hosts externos que el sitio enlaza a propósito y que el chequeo marcaría por
 * parecerse demasiado al propio: un subdominio tuyo alojado en otra parte
 * (`tienda.ejemplo.com` en una plataforma de comercio) es, visto desde `dist/`,
 * indistinguible de un dominio de pruebas olvidado. La diferencia está en la
 * intención, y la intención se declara aquí.
 *
 * Es una válvula, no un cajón: cada host debería llevar al lado su motivo. Una
 * lista que crece sin razones escritas no es una excepción legítima, es el
 * chequeo apagado poco a poco.
 */
const HOSTS_EXTERNOS_PERMITIDOS = /** @type {string[]} */ ([]);

/**
 * Sufijos de los dominios de previsualización del stack (Cloudflare) y hosts de
 * desarrollo. Que uno aparezca en `dist/` significa que una URL de pruebas se
 * quedó escrita: el accidente que peor se nota, porque la web funciona para
 * quien la escribió.
 */
const SUFIJOS_NO_PUBLICABLES = [".workers.dev", ".pages.dev"];
const HOSTS_DE_DESARROLLO = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "::1"]);

/**
 * Ediciones hasta las que dos hosts se consideran el mismo dominio mal escrito.
 *
 * Dos es lo que cubre los typos reales —una letra que falta, dos que bailan—
 * sin acercarse a dominios ajenos: `ejemplo.com` e `instagram.com` están a 10.
 *
 * La contrapartida, por si alguien ve un falso positivo raro: cuanto **más
 * corto** sea el dominio del sitio, más cerca le caen los demás (con `ab.co`,
 * `ab.io` está a 1). Para eso está `HOSTS_EXTERNOS_PERMITIDOS`; bajar el umbral
 * a 1 dejaría pasar la mitad de los typos, que es el caso que de verdad ocurre.
 */
const UMBRAL_TYPO = 2;

/**
 * Marca que lleva dentro el icono que se entrega con la plantilla. Ver la
 * comprobación 10, al final de `revisaDist`.
 */
const MARCA_DEL_ICONO_DE_PLANTILLA = "ICONO SIN SUSTITUIR";

/**
 * `SITE_URL` es el valor que más manos toca de todo el repo, así que su fallo
 * se explica en vez de salir como una excepción de `new URL`. Devuelve el
 * mensaje a imprimir, o `null` si el valor sirve.
 *
 * Vive aquí y no dentro de `revisaDist` porque no es una comprobación del
 * sitio: sin un dominio canónico legible no hay nada contra lo que contrastar
 * `dist/`, así que no es un fallo que se acumule, es una precondición que para
 * el programa.
 *
 * @returns {string[] | null}
 */
export const problemaDeSiteUrl = () =>
  URL.canParse(SITE_URL)
    ? null
    : [
        `✗ SITE_URL no es una URL válida en src/config.ts: ${JSON.stringify(SITE_URL)}`,
        "  Se espera el dominio con esquema y sin barra final: https://ejemplo.com",
      ];

const hostsPermitidos = new Set(HOSTS_EXTERNOS_PERMITIDOS.map((host) => host.toLowerCase()));

// --- Rutas declaradas: las que el sitio dice que va a servir ----------------
// No hay lista que mantener aparte de la navegación, que es el motivo de que
// `config.ts` sea la fuente única de verdad. `NAV` puede traer un nivel de
// hijos; `RUTAS_EXTRA` son las que el sitio sirve fuera del menú (los legales).
const rutasDeclaradas = [
  ...NAV.flatMap((item) => [item.href, ...(item.hijos ?? []).map((hijo) => hijo.href)]),
  ...RUTAS_EXTRA.map((enlace) => enlace.href),
];

/**
 * Forma canónica de una ruta para compararla: sin query ni fragmento y sin
 * barras de más a ningún lado.
 *
 * Normalizar la barra final es lo que permite comparar `/sobre-mi/` con
 * `/sobre-mi` sin decidir cuál es «la buena»: eso ya lo decidió ADR-0001 para
 * las URLs que se publican, y aquí solo hace falta que dos escrituras de la
 * misma ruta caigan en la misma clave.
 *
 * El efecto secundario es el que interesa: los endpoints con extensión
 * (`/robots.txt`), que en Astro 7 se sirven **sin** barra final aunque el resto
 * del sitio vaya con ella, quedan igual y no hay que tratarlos aparte. Esa
 * excepción de Astro no es un fallo (ver docs/contexto/astro-7.md).
 *
 * @param {string} url
 */
const canonica = (url) => "/" + url.split(/[?#]/)[0].replace(/^\/+/, "").replace(/\/+$/, "");

const declaradas = new Set(rutasDeclaradas.map(canonica));

/**
 * Valores de unos atributos concretos en un HTML, sin repetidos.
 *
 * El `\s` del principio no es decorativo, y por eso esta extracción vive en un
 * solo sitio: sin él la alternativa casa también a mitad de palabra, y un
 * `data-href="/algo/"` —que no es un enlace— entraría como tal. En HTML los
 * atributos van separados por espacios, así que exigir uno delante es
 * exactamente la frontera que hace falta.
 *
 * @param {string} html
 * @param {string[]} atributos
 */
const valoresDeAtributos = (html, atributos) => {
  const patron = new RegExp(`\\s(?:${atributos.join("|")})\\s*=\\s*["']([^"']+)["']`, "g");
  return new Set([...html.matchAll(patron)].map((coincidencia) => coincidencia[1]));
};

/**
 * Una ruta interna: empieza por `/` y no es protocol-relative (`//host`, que es
 * una URL a otro sitio con el esquema heredado).
 *
 * @param {string} url
 */
const esRutaDelSitio = (url) => url.startsWith("/") && !url.startsWith("//");

/**
 * Host y puerto de una URL absoluta —tolerando las protocol-relative—, o `null`
 * si no se puede leer. El puerto sale aparte porque un puerto explícito en el
 * HTML construido es por sí mismo una fuga del servidor de desarrollo.
 *
 * @param {string} url
 */
const hostYPuerto = (url) => {
  try {
    const { hostname, port } = new URL(url.startsWith("//") ? "https:" + url : url);
    return { host: hostname.toLowerCase(), port };
  } catch {
    return null;
  }
};

/**
 * Distancia de edición (Levenshtein) entre dos cadenas: cuántas inserciones,
 * borrados o sustituciones de un carácter hacen falta para pasar de una a otra.
 *
 * Es lo que distingue un typo de un dominio ajeno, y son doce líneas sin
 * ninguna dependencia, que es lo que esta plantilla puede permitirse.
 *
 * @param {string} a
 * @param {string} b
 */
function distanciaDeEdicion(a, b) {
  let fila = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const siguiente = [i];
    for (let j = 1; j <= b.length; j++) {
      const sustituir = fila[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      siguiente[j] = Math.min(fila[j] + 1, siguiente[j - 1] + 1, sustituir);
    }
    fila = siguiente;
  }
  return fila[b.length];
}

/**
 * Las etiquetas `<link>` y `<meta>` de una página, enteras.
 *
 * Enteras y no por atributo para no depender del orden en que se escribieron
 * `rel`/`href` ni `property`/`content`: lo que identifica a una etiqueta y lo
 * que lleva su valor son dos atributos distintos, y hay que leerlos juntos.
 *
 * @param {string} html
 */
const etiquetasDeMetadatos = (html) => html.match(/<(?:link|meta)\b[^>]*>/gi) ?? [];

/**
 * El texto tal y como lo ve quien mira la página: sin marcado, sin lo que no se
 * pinta, y con los blancos colapsados como los colapsa el navegador.
 *
 * Mirar el texto y no el marcado es lo que hace utilizable la comprobación de
 * espaciado, y lo que se quita se quita por algo:
 *
 * - **los atributos** se van con su etiqueta, y con ellos las rutas y las URLs,
 *   que están llenas de puntos y de dos puntos.
 * - **el texto `sr-only`**: ocupa sitio en el HTML y ninguno en la pantalla, así
 *   que dejarlo dentro daría por «lo que precede a la coma» algo que nadie ve.
 *   Qué forma del defecto depende de esto y cuál no, medido, en
 *   docs/contexto/chequeo-dist.md. Solo se quita el aviso **sin marcado
 *   dentro** (`[^<]*`): uno con una etiqueta anidada se queda, y entonces esta
 *   comprobación deja de ver *su* caso. Es deliberado — el patrón que admitía
 *   anidamiento cerraba en el `</span>` equivocado y se comía texto de
 *   alrededor, y un chequeo que se calla es mejor que uno que miente.
 * - **`<script>` y `<style>`**, de forma preventiva y conviene decirlo así: hoy
 *   no cambian el veredicto de este sitio —medido; el único script en línea es
 *   el JSON-LD y Astro empaqueta los demás a un `.js` aparte—, pero su
 *   contenido no es prosa y el patrón sí le dispararía. Una cadena de métodos
 *   partida por el formateador (`fetch(x)` y `.then(…)` en la línea siguiente)
 *   es exactamente un blanco delante de un punto.
 *
 * Que la etiqueta se borre **sin dejar un espacio en su sitio** es lo que mide
 * esto y no otra cosa: el blanco que interesa es el que hay *entre* etiquetas,
 * porque es el que Astro emite como espacio de verdad.
 *
 * @param {string} html
 */
const textoVisible = (html) =>
  html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<span\b[^>]*\bclass\s*=\s*["'][^"']*\bsr-only\b[^"']*["'][^>]*>[^<]*<\/span>/gi, "")
    .replace(/<[^>]*>/g, "")
    // `&nbsp;` se deshace porque es un blanco, y un blanco delante de una coma
    // cuenta igual que si lo hubiera puesto el formateador. Las demás entidades
    // no cambian el veredicto, así que no hay aquí medio descodificador de HTML.
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ");

/**
 * Lo que una pasada del chequeo encontró. Devolverlo en vez de imprimirlo es
 * todo el seam: la cáscara de abajo lo convierte en informe y en código de
 * salida, y una prueba lo mira tal cual.
 *
 * @typedef {object} Resultado
 * @property {string[]} fallos Rompen la puerta en los dos modos.
 * @property {string[]} avisos Trabajo de arranque pendiente: solo rompe en `--release`. En `release` esta lista va siempre vacía, porque sus mensajes se han ido a `fallos`.
 * @property {number} paginas Cuántos `.html` se recorrieron. Va en el informe de éxito.
 */

/**
 * Revisa un directorio construido y devuelve lo que encontró.
 *
 * Precondiciones, las dos comprobadas por la cáscara de abajo porque no son
 * comprobaciones del sitio: `dist` existe y `SITE_URL` se puede parsear
 * (`problemaDeSiteUrl()`).
 *
 * @param {{ dist: string, release?: boolean }} opciones `dist` es el directorio
 *   a inspeccionar —el `dist/` del repo cuando corre la puerta, y uno temporal
 *   cuando corre una prueba—. `release` es la vara de publicación: los avisos
 *   pasan a fallos y la cobertura de rutas se exige entera.
 * @returns {Resultado}
 */
export function revisaDist({ dist, release = false }) {
  /** Rompen la puerta en los dos modos. */
  const fallos = /** @type {string[]} */ ([]);
  /** Trabajo de arranque pendiente: solo rompe en `--release`. */
  const avisos = /** @type {string[]} */ ([]);
  /** @param {string} mensaje */
  const falla = (mensaje) => fallos.push(mensaje);
  /** @param {string} mensaje */
  const anotaPendiente = (mensaje) => (release ? fallos : avisos).push(mensaje);

  // El dominio se lee aquí y no al cargar el módulo para que un `SITE_URL`
  // ilegible salga por el mensaje de la cáscara —que explica qué forma se
  // espera— y no como una excepción de `new URL` al importar el fichero.
  const hostDelSitio = new URL(SITE_URL).hostname.toLowerCase();

  /**
   * Por qué un host **debería** ser el del sitio y no lo es, o `null` si es un
   * host ajeno legítimo.
   *
   * Generaliza lo que la web de referencia comprobaba a mano: un typo heredado
   * concreto de su dominio, buscado como cadena en `config.ts`. Aquí no hay
   * ningún nombre propio; el script no sabe cuál es el dominio correcto, sabe
   * cuál dice `SITE_URL` que es y comprueba que el HTML concuerde. El mismo
   * mecanismo caza el typo, el dominio de pruebas y el `localhost`.
   *
   * @param {string} host
   * @returns {string | null}
   */
  const motivoSospechoso = (host) => {
    if (host === hostDelSitio || hostsPermitidos.has(host)) return null;
    if (HOSTS_DE_DESARROLLO.has(host)) return "es un host de desarrollo";
    if (SUFIJOS_NO_PUBLICABLES.some((sufijo) => host.endsWith(sufijo))) {
      return "es un dominio de previsualización del stack, no el dominio público";
    }
    // Subdominio nuestro, o nosotros subdominio suyo: `www.ejemplo.com` cuando
    // el canónico es `ejemplo.com` es el caso más común, y sirve la misma web en
    // dos sitios, que es lo que ADR-0001 existe para evitar.
    if (host.endsWith("." + hostDelSitio) || hostDelSitio.endsWith("." + host)) {
      return `comparte dominio con ${hostDelSitio} pero no es él`;
    }
    if (distanciaDeEdicion(host, hostDelSitio) <= UMBRAL_TYPO) {
      return `se parece demasiado a ${hostDelSitio}: tiene pinta de typo`;
    }
    return null;
  };

  /**
   * Fichero que `dist/` tiene que contener para servir una ruta, o `null` si no
   * está. Las dos formas posibles son `ruta/index.html` (páginas, por
   * `build.format: "directory"`) y `ruta` a secas (endpoints como `robots.txt`).
   *
   * @param {string} href
   * @returns {string | null}
   */
  const ficheroDeRuta = (href) => {
    const limpia = href.split(/[?#]/)[0];
    if (limpia === "/" || limpia === "") return join(dist, "index.html");
    const relativa = limpia.replace(/^\/+/, "").replace(/\/+$/, "");
    const comoDirectorio = join(dist, relativa, "index.html");
    if (existsSync(comoDirectorio)) return comoDirectorio;
    const comoFichero = join(dist, relativa);
    if (existsSync(comoFichero) && statSync(comoFichero).isFile()) return comoFichero;
    return null;
  };

  // --- 1. Cobertura de rutas (avisa por commit, obligatoria en --release) -----
  for (const href of rutasDeclaradas) {
    if (!ficheroDeRuta(href)) {
      anotaPendiente(`Ruta declarada en config.ts sin página en dist → ${href}`);
    }
  }

  // --- Inventario de lo que se ha servido ------------------------------------
  const paginas = /** @type {string[]} */ ([]);
  const xmls = /** @type {string[]} */ ([]);
  (function recorre(directorio) {
    for (const nombre of readdirSync(directorio)) {
      const ruta = join(directorio, nombre);
      if (statSync(ruta).isDirectory()) recorre(ruta);
      else if (nombre.endsWith(".html")) paginas.push(ruta);
      else if (nombre.endsWith(".xml")) xmls.push(ruta);
    }
  })(dist);

  /** @param {string} ruta */
  const relativaADist = (ruta) => ruta.slice(dist.length + 1);

  // --- Las cinco comprobaciones que leen una página -------------------------

  /**
   * Enlaces internos: un typo rompe, una ruta declarada se calla.
   *
   * Un enlace interno que no resuelve es una de dos cosas, y la diferencia es
   * justo la que separa las dos puertas:
   *
   * - A una ruta declarada en `config.ts`: trabajo pendiente, y ya lo ha contado
   *   la cobertura una sola vez. Aquí se calla a propósito; repetirlo por cada
   *   página que la enlaza convierte un pendiente en doce líneas de ruido, y el
   *   ruido es lo que enseña a no leer la salida.
   * - A una ruta que nadie ha declarado: un typo. Esos sí se listan por página,
   *   porque lo accionable es dónde está escrito el enlace mal, no la ruta.
   *
   * @param {string} html
   * @param {string} donde
   */
  const revisaEnlacesInternos = (html, donde) => {
    for (const url of valoresDeAtributos(html, ["href", "src"])) {
      if (url.startsWith("#") || !esRutaDelSitio(url)) continue;
      if (ficheroDeRuta(url) || declaradas.has(canonica(url))) continue;
      falla(`Enlace a una ruta que no existe ni está declarada en config.ts: ${url} (en ${donde})`);
    }
  };

  /**
   * Coherencia de dominio en las URLs absolutas de la página.
   *
   * Se miran también los `content` porque ahí viven `og:url` y compañía; el texto
   * de una `meta description` no pasa el filtro de «parece una URL».
   *
   * @param {string} html
   * @param {string} donde
   */
  const revisaHostsAbsolutos = (html, donde) => {
    const absolutas = [...valoresDeAtributos(html, ["href", "src", "content"])].filter((url) =>
      /^(?:https?:)?\/\//i.test(url),
    );
    for (const url of absolutas) {
      const partes = hostYPuerto(url);
      if (!partes) continue;
      const motivo = motivoSospechoso(partes.host);
      if (motivo) falla(`URL a un host que ${motivo}: ${url} (en ${donde})`);
      else if (partes.port && partes.host === hostDelSitio) {
        falla(
          `URL del sitio con puerto explícito (fuga del servidor de desarrollo): ${url} (en ${donde})`,
        );
      }
    }
  };

  /**
   * Autorreferencias: tienen que ser nuestro dominio, sin excepción.
   *
   * `canonical` y `og:url` no son enlaces: son la página diciendo cuál es su
   * propia dirección. Ahí un host distinto nunca es legítimo, así que no pasa por
   * la heurística ni por `HOSTS_EXTERNOS_PERMITIDOS`. Y es donde más caro sale:
   * un canonical a otro dominio le dice a Google que indexe el otro.
   *
   * @param {string} html
   * @param {string} donde
   */
  const revisaAutorreferencias = (html, donde) => {
    for (const etiqueta of etiquetasDeMetadatos(html)) {
      const esAutorreferencia =
        /\brel\s*=\s*["']canonical["']/i.test(etiqueta) ||
        /\b(?:property|name)\s*=\s*["']og:url["']/i.test(etiqueta);
      if (!esAutorreferencia) continue;
      const [valor] = valoresDeAtributos(etiqueta, ["href", "content"]);
      const host = valor ? hostYPuerto(valor)?.host : undefined;
      if (host && host !== hostDelSitio) {
        falla(
          `Autorreferencia (canonical/og:url) a un host que no es ${hostDelSitio}: ${valor} (en ${donde})`,
        );
      }
    }
  };

  /**
   * La imagen de compartir existe de verdad.
   *
   * Un `og:image` que apunta a un fichero que no está es **peor** que no ponerlo:
   * las redes sociales pintan un hueco roto en vez de ignorar la etiqueta
   * (docs/contexto/seo.md). Y no lo caza ninguna de las otras comprobaciones: no
   * es un `href` ni un `src`, así que los enlaces internos no lo miran, y el host
   * es el correcto, así que la coherencia de dominio lo deja pasar.
   *
   * Solo se exige para las imágenes **del sitio**: una alojada en otro dominio es
   * una decisión de quien la pone, y comprobarla necesitaría red.
   *
   * @param {string} html
   * @param {string} donde
   */
  const revisaImagenDeCompartir = (html, donde) => {
    for (const etiqueta of etiquetasDeMetadatos(html)) {
      if (!/\b(?:property|name)\s*=\s*["']og:image["']/i.test(etiqueta)) continue;
      const [valor] = valoresDeAtributos(etiqueta, ["content"]);
      if (!valor) continue;
      // El orden de estas dos preguntas importa, y lo que las separa es
      // `esRutaDelSitio`: una URL protocol-relative empieza por una barra y **no**
      // es una ruta nuestra. Tratarla como tal buscaba el fichero bajo un
      // directorio con el nombre del host, y daba un falso positivo. Medido
      // sembrándolo.
      const ruta = esRutaDelSitio(valor)
        ? valor
        : hostYPuerto(valor)?.host === hostDelSitio
          ? new URL(valor.startsWith("//") ? "https:" + valor : valor).pathname
          : undefined;
      if (ruta && !ficheroDeRuta(ruta)) {
        falla(`og:image apunta a un fichero que no existe en dist: ${valor} (en ${donde})`);
      }
    }
  };

  /**
   * Ningún signo de puntuación separado de lo que lo precede.
   *
   * Es el freno al gotcha de Astro que `docs/contexto/legales.md` explica: el
   * salto de línea entre una etiqueta y lo que sigue **se emite como espacio de
   * verdad**, no se colapsa como en JSX. Así que `</a>` y una coma en la línea
   * siguiente publican `hola@ejemplo.com ,`. Lo peor del defecto es quién lo
   * escribe: no lo escribe nadie — aparece al formatear, cuando `oxfmt` parte una
   * línea que ha crecido, *después* de que la frase estuviera bien.
   *
   * Por eso vive aquí y no en el lint: el `.astro` se lee perfecto y el único
   * sitio donde el defecto existe es el HTML emitido, que es el seam de este
   * script. Hasta el #25 era una comprobación a mano de treinta segundos, o sea,
   * una que se corría cuando alguien se acordaba.
   *
   * En prosa castellana un blanco delante de `,`, `.`, `;` o `:` es siempre un
   * error tipográfico, con una excepción: **las cifras**. Un `3 .5` partido por
   * la mitad no es lo que se persigue, y se descarta mirando el dígito de la
   * derecha, que es lo que hacía la comprobación manual. Ojo con el residuo que
   * eso deja: `1 . 2`, con blanco a los dos lados, sí se marca — y está bien que
   * se marque, porque en pantalla está igual de roto.
   *
   * @param {string} html
   * @param {string} donde
   */
  const revisaEspaciadoDePuntuacion = (html, donde) => {
    const texto = textoVisible(html);
    // Se busca solo el defecto y el contexto se recorta aparte, por `index`. Con
    // los 40 caracteres metidos en el patrón, dos defectos a menos de 40 se
    // solapaban y `matchAll` reportaba uno: el contexto se comía el siguiente.
    // Y el contexto no es adorno — lo accionable es la frase, no el signo: con
    // ella se encuentra el sitio en el `.astro` de una pasada.
    for (const defecto of texto.matchAll(/\s[,.;:](?![0-9])/g)) {
      const desde = Math.max(0, defecto.index - 40);
      const fragmento = texto.slice(desde, defecto.index + 2).trim();
      falla(`Espacio delante de un signo de puntuación: «…${fragmento}» (en ${donde})`);
    }
  };

  // --- 2, 3, 4, 5 y 6: una sola pasada por las páginas -----------------------
  // Cada fichero se lee una vez. Cuatro bucles con su propio `readFileSync` eran
  // el mismo recorrido escrito cuatro veces, y la tentación de añadir un quinto,
  // que llegó en el #25.
  for (const pagina of paginas) {
    const html = readFileSync(pagina, "utf8");
    const donde = relativaADist(pagina);
    revisaEnlacesInternos(html, donde);
    revisaHostsAbsolutos(html, donde);
    revisaAutorreferencias(html, donde);
    revisaImagenDeCompartir(html, donde);
    revisaEspaciadoDePuntuacion(html, donde);
  }

  // --- 7. Sitemap: emitido y apuntando a nuestro dominio ---------------------
  // Siempre obligatorio: sin sitemap el sitio sigue funcionando, y por eso nadie
  // se da cuenta de que se rompió. El nombre es `sitemap-index.xml` y no
  // `sitemap.xml` porque es el que emite `@astrojs/sitemap`
  // (docs/contexto/astro-7.md).
  if (existsSync(join(dist, "sitemap-index.xml"))) {
    for (const fichero of xmls) {
      const xml = readFileSync(fichero, "utf8");
      for (const [, url] of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
        const host = hostYPuerto(url)?.host;
        if (host && host !== hostDelSitio) {
          falla(
            `El sitemap publica una URL de otro host (${host} en vez de ${hostDelSitio}): ${url} (en ${relativaADist(fichero)})`,
          );
        }
      }
    }
  } else {
    falla("Falta sitemap-index.xml en dist");
  }

  // --- 8. robots.txt: emitido, y su `Sitemap:` apunta a algo que existe ------
  // El fallo que esto caza es el peor de los silenciosos: no rompe el build, no
  // rompe ninguna página y nadie lo nota navegando — simplemente Google no
  // encuentra el sitemap. Y tiene dos formas, las dos vistas en proyectos reales:
  // el endpoint que se borró o se renombró, y el `Sitemap:` que quedó apuntando a
  // `/sitemap.xml` cuando `@astrojs/sitemap` emite `sitemap-index.xml`.
  //
  // No se comprueba la barra final de `/robots.txt`: el endpoint se sirve **sin**
  // ella aunque el sitio vaya en `trailingSlash: "always"`, y eso no es un fallo
  // (docs/contexto/astro-7.md). Lo que hay que verificar de esa excepción es que
  // el CDN tampoco la fuerce, y eso no se ve en `dist/`: se mide con `curl`
  // contra Workers (docs/contexto/seo.md).
  const robots = join(dist, "robots.txt");
  if (existsSync(robots)) {
    const sitemapsDeclarados = [
      ...readFileSync(robots, "utf8").matchAll(/^[ \t]*Sitemap:[ \t]*(\S+)/gim),
    ].map(([, url]) => url);
    if (sitemapsDeclarados.length === 0) {
      falla("robots.txt no declara ningún `Sitemap:`, que es para lo que existe el fichero");
    }
    for (const url of sitemapsDeclarados) {
      const host = hostYPuerto(url)?.host;
      if (host !== hostDelSitio) {
        falla(
          `robots.txt declara un sitemap de otro host (${host} en vez de ${hostDelSitio}): ${url}`,
        );
      } else if (!ficheroDeRuta(new URL(url).pathname)) {
        falla(`robots.txt declara un sitemap que no existe en dist: ${url}`);
      }
    }
  } else {
    falla("Falta robots.txt en dist");
  }

  /**
   * Si una ruta está escrita **en la forma en que el sitio la sirve**, y no solo
   * en una que resuelva.
   *
   * Es más estricta que `ficheroDeRuta` a propósito, y es justo la diferencia que
   * importa en un sitemap: `ficheroDeRuta` normaliza la barra final —tiene que
   * hacerlo, porque compara rutas escritas a mano— y por eso da por bueno
   * `/contacto` cuando lo que existe es `dist/contacto/index.html`. Para un
   * enlace eso es correcto: el CDN redirige y el visitante llega. Para un sitemap
   * no, porque lo que se le entrega a Google es una lista de 307 en vez de
   * páginas, y es la segunda mitad de ADR-0001: una sola forma canónica por URL.
   *
   * Las dos formas legítimas son las mismas de siempre, pero sin intercambiarlas:
   * una página va con barra final (`/contacto/`) y un endpoint con extensión va
   * sin ella (`/sitemap-0.xml`).
   *
   * @param {string} pathname
   */
  const esFormaCanonica = (pathname) => {
    if (/\.[a-z0-9]+$/i.test(pathname)) {
      const fichero = join(dist, pathname.replace(/^\/+/, ""));
      return existsSync(fichero) && statSync(fichero).isFile();
    }
    return (
      pathname.endsWith("/") && existsSync(join(dist, pathname.replace(/^\/+/, ""), "index.html"))
    );
  };

  // --- 9. El sitemap publica cada URL en su forma canónica -------------------
  // Que la URL exista no basta: si está escrita sin la barra final que lleva el
  // sitio (`trailingSlash: "always"`), el sitemap manda a Google a coleccionar
  // las redirecciones 307 de Workers (wrangler.jsonc) en vez de páginas. No lo
  // caza nada más: la comprobación de enlaces internos no mira dentro del XML, y
  // la de dominio solo mira el host.
  for (const fichero of xmls) {
    const xml = readFileSync(fichero, "utf8");
    for (const [, url] of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      if (hostYPuerto(url)?.host !== hostDelSitio) continue;
      if (!esFormaCanonica(new URL(url).pathname)) {
        falla(
          `El sitemap publica una URL que dist/ no sirve en esa forma: ${url} (en ${relativaADist(fichero)})`,
        );
      }
    }
  }

  // --- 10. El icono: se entrega un marcador y así no se publica -------------
  // Es el único marcador de posición del repo con freno, porque es el único que
  // se entrega **puesto**: comentarlo no es posible y no entregarlo tampoco sirve
  // —un navegador sin icono no se queda sin icono, pinta el suyo—. Por qué la
  // marca es un comentario dentro del SVG y no el hash del fichero, con lo
  // sembrado y sus límites, en docs/contexto/chequeo-dist.md.
  //
  // Que el fichero **no esté** no se comprueba: un sitio puede decidir no tener
  // icono, borrando el fichero y la línea de `BaseLayout`. Si borra solo una de
  // las dos, lo caza la comprobación de enlaces internos, que además dice en qué
  // página quedó el `<link>` roto.
  const icono = join(dist, "favicon.svg");
  if (existsSync(icono) && readFileSync(icono, "utf8").includes(MARCA_DEL_ICONO_DE_PLANTILLA)) {
    anotaPendiente(
      "El icono sigue siendo el de la plantilla (public/favicon.svg) → README, «El icono del sitio»",
    );
  }

  return { fallos, avisos, paginas: paginas.length };
}

// --- La cáscara de línea de órdenes ----------------------------------------
// Lo que separa el módulo del programa: comprobar las dos precondiciones,
// imprimir el informe y elegir el código de salida. Nada de esto se prueba —es
// `console` y `process.exit`—, y por eso está aquí y no dentro de `revisaDist`.

/**
 * Si este fichero se está ejecutando como programa y no importándose como
 * módulo. Sin este guard, `import` desde una prueba pondría el chequeo a
 * revisar el `dist/` del repo y a llamar a `process.exit`.
 *
 * Se compara la ruta en vez de usar `import.meta.main`, que no existe en todo
 * el rango de Node que declara `package.json` (`>=22.23.4`).
 */
const esElProgramaPrincipal = () =>
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (esElProgramaPrincipal()) {
  const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const DIST = join(RAIZ, "dist");
  const RELEASE = process.argv.includes("--release");

  if (!existsSync(DIST)) {
    console.error("✗ No existe dist/. Ejecuta `pnpm build` primero (o usa `pnpm check`).");
    process.exit(1);
  }
  const problemaDelDominio = problemaDeSiteUrl();
  if (problemaDelDominio) {
    for (const linea of problemaDelDominio) console.error(linea);
    process.exit(1);
  }

  const { fallos, avisos, paginas } = revisaDist({ dist: DIST, release: RELEASE });

  if (avisos.length) {
    console.log(
      `\nℹ ${avisos.length} pendiente(s) — no bloquean el commit; se exigen en \`pnpm check:release\`:`,
    );
    for (const aviso of avisos) console.log("  · " + aviso);
  }
  if (fallos.length) {
    console.error(`\n✗ ${fallos.length} problema(s)${RELEASE ? " (modo release)" : ""}:\n`);
    for (const fallo of fallos) console.error("  - " + fallo);
    console.error("");
    process.exit(1);
  }
  const puerta = RELEASE ? "release: cobertura completa" : "regresión";
  console.log(
    `\n✓ OK [${puerta}] — ${paginas} página(s); enlaces, dominio, imagen de compartir, espaciado de la puntuación, sitemap y robots.txt correctos.`,
  );
}
