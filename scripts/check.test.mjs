// @ts-check
/**
 * Quién vigila a la puerta de calidad.
 *
 * `check.mjs` es el único trozo de lógica de verdad del repo, y su modo de
 * fallar es el malo: si una comprobación deja de detectar lo que detectaba, la
 * puerta **sale en verde**. No hay error, no hay aviso: hay una red que ya no
 * está. Y esa red se copia en cada web que se clone de la plantilla.
 *
 * De ahí la forma de estas pruebas: para cada comprobación, **el par que
 * importa** —un caso que debe fallar y uno que debe pasar—. El segundo es el
 * que se olvida y el que caza los falsos positivos: el `.clase` de un CSS en
 * línea, el `3 .5` de una cifra, el `data-href` que no es un enlace.
 *
 * ## Cómo funciona el arnés
 *
 * `revisa()` monta un `dist/` de mentira en un directorio temporal a partir de
 * un mapa de «ruta → contenido», y le pasa ese directorio a `revisaDist()`,
 * que devuelve los fallos y los avisos. Se parte siempre de `distSano()` —un
 * sitio que pasa las dos puertas con cero fallos y cero avisos— y cada prueba
 * siembra **un** defecto encima: `null` quita un fichero, una cadena lo
 * sustituye. Así el número de fallos que sale es exactamente el de lo sembrado,
 * y una comprobación que empiece a disparar de más rompe estas pruebas.
 *
 * Nada de esto lanza un proceso ni parsea texto de salida, y nada toca la red:
 * el seam de `check.mjs` es un directorio en disco, así que el de sus pruebas
 * es un directorio temporal.
 *
 * ## Lo que estas pruebas NO cubren
 *
 * Las dos precondiciones que viven en la cáscara de `check.mjs` —que `dist/`
 * exista y que `SITE_URL` se pueda parsear— se quedan fuera: son `console` y
 * `process.exit`, y comprobarlas exigiría el proceso que este arnés existe para
 * no lanzar. Se verifican a mano; lo sembrado está en
 * docs/contexto/chequeo-dist.md.
 *
 * El dominio y las rutas declaradas salen de `src/config.ts` igual que en el
 * script, y los casos se **derivan** de ellos (el typo es el host del sitio con
 * una letra menos) en vez de escribir `ejemplo.com` a mano: así renombrar el
 * dominio de la plantilla no deja aquí una prueba mintiendo.
 *
 * ## Por qué cada prueba lleva `void` delante
 *
 * `test()` de `node:test` devuelve una promesa que **espera el propio ejecutor**
 * —registrar la prueba es todo lo que hay que hacer—, y la regla con tipos
 * `no-floating-promises` de oxlint la marca como promesa sin atender. El `void`
 * es la forma que la regla misma propone de decir «esta sí, a propósito».
 *
 * Se silencia caso por caso en vez de apagar la regla para los ficheros de
 * prueba, que es la otra salida: en un fichero de pruebas, un `await` olvidado
 * delante de un ayudante asíncrono es un bug de los de verdad, y apagar la regla
 * aquí dejaría de cazarlo.
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { NAV, RUTAS_EXTRA, SITE_URL } from "../src/config.ts";
import { revisaDist } from "./check.mjs";

const HOST = new URL(SITE_URL).hostname;

/**
 * Las mismas rutas que mira el script, derivadas aquí a propósito y no
 * importadas de él: si su `flatMap` dejara de recorrer los hijos de `NAV`, una
 * lista compartida no lo notaría.
 */
const RUTAS_DECLARADAS = [
  ...NAV.flatMap((item) => [item.href, ...(item.hijos ?? []).map((hijo) => hijo.href)]),
  ...RUTAS_EXTRA.map((enlace) => enlace.href),
];

/**
 * Una de las rutas declaradas, para sembrar sobre ella. Cuál sea da igual —se
 * coge la última para no tropezar con `/`, que es la única con forma propia—.
 */
const RUTA_SEMBRADA = RUTAS_DECLARADAS[RUTAS_DECLARADAS.length - 1];

const SITEMAP_INDICE = "sitemap-index.xml";
const SITEMAP_PAGINAS = "sitemap-0.xml";
const IMAGEN_OG = "/og.png";

/** La marca que `check.mjs` busca dentro del icono de la plantilla. */
const ICONO_DE_PLANTILLA = '<svg viewBox="0 0 32 32"><!-- ICONO SIN SUSTITUIR --></svg>';
const ICONO_SUSTITUIDO = '<svg viewBox="0 0 32 32"><circle r="16" /></svg>';

/**
 * El fichero que `dist/` tiene que contener para servir una ruta, en la forma
 * que emite Astro con `build.format: "directory"`.
 *
 * @param {string} href
 */
const ficheroDe = (href) => {
  const limpia = href.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!limpia) return "index.html";
  return /\.[a-z0-9]+$/i.test(limpia) ? limpia : `${limpia}/index.html`;
};

/**
 * Una página servida. Cada cosa que una comprobación mira es un parámetro, y
 * pasarle la cadena vacía omite la etiqueta entera — que es lo que hace falta
 * para probar el caso de «la etiqueta no está».
 *
 * @param {object} [partes]
 * @param {string} [partes.ruta] Qué ruta dice ser, para el canonical y el `og:url`.
 * @param {string} [partes.canonical]
 * @param {string} [partes.ogUrl]
 * @param {string} [partes.ogImage]
 * @param {string} [partes.cabeza] Marcado extra dentro del `<head>`.
 * @param {string} [partes.cuerpo]
 */
const pagina = ({
  ruta = "/",
  canonical = `${SITE_URL}${ruta}`,
  ogUrl = `${SITE_URL}${ruta}`,
  ogImage = `${SITE_URL}${IMAGEN_OG}`,
  cabeza = "",
  cuerpo = "<p>Una frase corriente.</p>",
} = {}) =>
  '<!doctype html><html lang="es"><head><title>Página</title>' +
  (canonical ? `<link rel="canonical" href="${canonical}">` : "") +
  (ogUrl ? `<meta property="og:url" content="${ogUrl}">` : "") +
  (ogImage ? `<meta property="og:image" content="${ogImage}">` : "") +
  `${cabeza}</head><body>${cuerpo}</body></html>`;

/**
 * El sitemap de páginas que emitiría `@astrojs/sitemap`.
 *
 * @param {string[]} [rutas]
 * @param {string} [base] Para sembrar un sitemap que publica otro dominio.
 */
const sitemapDePaginas = (rutas = RUTAS_DECLARADAS, base = SITE_URL) =>
  '<?xml version="1.0" encoding="UTF-8"?><urlset>' +
  rutas.map((ruta) => `<url><loc>${base}${ruta}</loc></url>`).join("") +
  "</urlset>";

/** @param {string} [ruta] */
const sitemapIndice = (ruta = `/${SITEMAP_PAGINAS}`) =>
  `<?xml version="1.0" encoding="UTF-8"?><sitemapindex><sitemap><loc>${SITE_URL}${ruta}</loc></sitemap></sitemapindex>`;

/** @param {string} [sitemap] La cadena vacía deja el fichero sin línea `Sitemap:`. */
const robots = (sitemap = `${SITE_URL}/${SITEMAP_INDICE}`) =>
  "User-agent: *\nAllow: /\n" + (sitemap ? `\nSitemap: ${sitemap}\n` : "");

/**
 * Un `dist/` que pasa las dos puertas sin un fallo ni un aviso. Es la base
 * sobre la que cada prueba siembra su defecto, y que esté sano es lo que
 * permite contar: un fallo que salga de más es una comprobación disparando
 * donde no debe.
 *
 * @returns {Record<string, string | null>}
 */
const distSano = () => ({
  ...Object.fromEntries(RUTAS_DECLARADAS.map((href) => [ficheroDe(href), pagina({ ruta: href })])),
  [SITEMAP_INDICE]: sitemapIndice(),
  [SITEMAP_PAGINAS]: sitemapDePaginas(),
  "robots.txt": robots(),
  "favicon.svg": ICONO_SUSTITUIDO,
  // No es un PNG de verdad, y a este chequeo no le hace falta: solo comprueba
  // que el fichero esté.
  "og.png": "bytes de mentira",
});

/**
 * Monta un `dist/` temporal y lo revisa.
 *
 * @param {import("node:test").TestContext} t Para borrar el directorio al salir.
 * @param {Record<string, string | null>} [cambios] Lo que se siembra sobre
 *   `distSano()`: una cadena sustituye el fichero, `null` lo quita.
 * @param {{ release?: boolean }} [opciones]
 */
const revisa = (t, cambios = {}, { release = false } = {}) => {
  const dist = mkdtempSync(join(tmpdir(), "chequeo-dist-"));
  t.after(() => rmSync(dist, { recursive: true, force: true }));
  for (const [relativa, contenido] of Object.entries({ ...distSano(), ...cambios })) {
    if (contenido === null) continue;
    const destino = join(dist, relativa);
    mkdirSync(dirname(destino), { recursive: true });
    writeFileSync(destino, contenido);
  }
  return revisaDist({ dist, release });
};

/**
 * El único fallo de la pasada, y ni un aviso. Que exija **uno** es la mitad del
 * valor de estas pruebas: cuenta lo sembrado y nada más.
 *
 * @param {ReturnType<typeof revisaDist>} resultado
 */
const unicoFallo = (resultado) => {
  assert.deepEqual(resultado.avisos, [], "no se esperaba ningún aviso");
  assert.equal(
    resultado.fallos.length,
    1,
    `se esperaba un solo fallo y salieron ${resultado.fallos.length}: ${JSON.stringify(resultado.fallos, null, 2)}`,
  );
  return resultado.fallos[0];
};

/**
 * Ni un fallo ni un aviso: el caso que tiene que pasar.
 *
 * @param {ReturnType<typeof revisaDist>} resultado
 */
const nadaQueDecir = (resultado) => {
  assert.deepEqual(resultado.fallos, [], "no se esperaba ningún fallo");
  assert.deepEqual(resultado.avisos, [], "no se esperaba ningún aviso");
};

// --- El arnés, antes de fiarse de él ---------------------------------------

void test("el dist/ sano del arnés pasa las dos puertas", (t) => {
  nadaQueDecir(revisa(t));
  nadaQueDecir(revisa(t, {}, { release: true }));
});

void test("el resultado cuenta las páginas que recorrió, que es lo que sale en el informe", (t) => {
  assert.equal(revisa(t).paginas, RUTAS_DECLARADAS.length);
});

// --- 1. Cobertura de rutas -------------------------------------------------

void test("1. cobertura: una ruta declarada y sin construir avisa en regresión y rompe en publicación", (t) => {
  // El sitemap también pierde su URL, que es lo que haría Astro al no construir
  // la página; si no, el defecto sembrado dispararía además la comprobación 9.
  const sinConstruir = {
    [ficheroDe(RUTA_SEMBRADA)]: null,
    [SITEMAP_PAGINAS]: sitemapDePaginas(RUTAS_DECLARADAS.filter((r) => r !== RUTA_SEMBRADA)),
  };

  const regresion = revisa(t, sinConstruir);
  assert.deepEqual(regresion.fallos, [], "una ruta pendiente no debe romper el commit");
  assert.deepEqual(regresion.avisos, [
    `Ruta declarada en config.ts sin página en dist → ${RUTA_SEMBRADA}`,
  ]);

  const publicacion = revisa(t, sinConstruir, { release: true });
  assert.deepEqual(publicacion.avisos, []);
  assert.deepEqual(publicacion.fallos, [
    `Ruta declarada en config.ts sin página en dist → ${RUTA_SEMBRADA}`,
  ]);
});

void test("1. cobertura: con todas las rutas declaradas construidas, la puerta de publicación pasa", (t) => {
  nadaQueDecir(revisa(t, {}, { release: true }));
});

// --- 2. Enlaces internos ---------------------------------------------------

void test("2. enlaces: un enlace a una ruta que nadie ha declarado rompe", (t) => {
  const fallo = unicoFallo(
    revisa(t, { "index.html": pagina({ cuerpo: '<a href="/sobre-mí/">Sobre mí</a>' }) }),
  );
  assert.match(fallo, /Enlace a una ruta que no existe ni está declarada/);
  assert.match(fallo, /\/sobre-mí\//, "lo accionable es qué enlace está mal escrito");
});

void test("2. enlaces: los enlaces a rutas que sí existen no dicen nada", (t) => {
  // `/robots.txt` va ahí a propósito: se sirve **sin** barra final aunque el
  // sitio vaya con ella, y la normalización del script tiene que dejar pasar las
  // dos formas de una ruta que existe. El `#` y el host ajeno, por lo mismo: no
  // son rutas del sitio y la comprobación ni los mira.
  nadaQueDecir(
    revisa(t, {
      "index.html": pagina({
        cuerpo:
          `<a href="/">Inicio</a><a href="${RUTA_SEMBRADA}">Una página</a>` +
          `<a href="/robots.txt">robots</a><a href="#contenido">Saltar</a>` +
          `<a href="https://www.instagram.com/alguien/">Instagram</a>`,
      }),
    }),
  );
});

void test("2. enlaces: un `data-href` no es un enlace", (t) => {
  // El `\s` delante de la alternativa de atributos es lo único que separa
  // `href` de `data-href`. Sin esta prueba, quitarlo no rompería nada visible.
  nadaQueDecir(
    revisa(t, {
      "index.html": pagina({ cuerpo: '<div data-href="/no-existe/">No soy un enlace</div>' }),
    }),
  );
});

void test("2. enlaces: el enlace a una ruta declarada y sin construir se calla, y lo cuenta la cobertura", (t) => {
  const resultado = revisa(t, {
    [ficheroDe(RUTA_SEMBRADA)]: null,
    [SITEMAP_PAGINAS]: sitemapDePaginas(RUTAS_DECLARADAS.filter((r) => r !== RUTA_SEMBRADA)),
    "index.html": pagina({ cuerpo: `<a href="${RUTA_SEMBRADA}">Aún no escrita</a>` }),
  });
  assert.deepEqual(
    resultado.fallos,
    [],
    "repetir el pendiente por cada página que lo enlaza es ruido",
  );
  assert.equal(resultado.avisos.length, 1);
});

// --- 3. Coherencia de dominio ---------------------------------------------

void test("3. dominio: las URLs que deberían ser nuestras y no lo son rompen", (t) => {
  /** El host del sitio con una letra menos: distancia de edición 1. */
  const conTypo = HOST.slice(1);
  /** @type {[string, RegExp][]} */
  const sospechosas = [
    [`https://${conTypo}/`, /tiene pinta de typo/],
    [`https://www.${HOST}/`, /comparte dominio con/],
    ["https://plantilla-sin-renombrar.pages.dev/", /dominio de previsualización/],
    ["http://localhost:4321/", /host de desarrollo/],
    [`http://${HOST}:4321/`, /puerto explícito/],
  ];
  for (const [url, esperado] of sospechosas) {
    const resultado = revisa(t, {
      "index.html": pagina({ cuerpo: `<a href="${url}">Un enlace</a>` }),
    });
    assert.match(unicoFallo(resultado), esperado, `no cazó ${url}`);
  }
});

void test("3. dominio: un host ajeno con nombre propio pasa sin decir nada", (t) => {
  // Es la mitad que de verdad importa: una web enlaza a redes sociales, y una
  // regla de «ningún host distinto de SITE_URL» rompería el primer enlace.
  nadaQueDecir(
    revisa(t, {
      "index.html": pagina({
        cuerpo:
          '<a href="https://www.instagram.com/alguien/">Instagram</a>' +
          `<a href="${SITE_URL}${RUTA_SEMBRADA}">Nosotros, en absoluto</a>`,
      }),
    }),
  );
});

// --- 4. Autorreferencias ---------------------------------------------------

void test("4. autorreferencia: un canonical a otro dominio rompe aunque el dominio no se parezca", (t) => {
  // El caso donde más caro sale —le dice a Google que indexe el otro— y el
  // único chequeo que lo caza: la heurística de hosts deja pasar un dominio con
  // nombre propio, a propósito.
  const resultado = revisa(t, {
    "index.html": pagina({ canonical: "https://otro-negocio-cualquiera.net/" }),
  });
  assert.match(unicoFallo(resultado), /Autorreferencia \(canonical\/og:url\) a un host que no es/);
});

void test("4. autorreferencia: un og:url a otro dominio rompe igual", (t) => {
  const resultado = revisa(t, {
    "index.html": pagina({ ogUrl: "https://otro-negocio-cualquiera.net/" }),
  });
  assert.match(unicoFallo(resultado), /Autorreferencia/);
});

void test("4. autorreferencia: apuntando a nuestro dominio no dice nada", (t) => {
  nadaQueDecir(
    revisa(t, {
      "index.html": pagina({
        canonical: `${SITE_URL}${RUTA_SEMBRADA}`,
        ogUrl: `${SITE_URL}${RUTA_SEMBRADA}`,
      }),
    }),
  );
});

// --- 5. Imagen de compartir ------------------------------------------------

void test("5. og:image: un fichero que no está rompe, escrito como ruta o como URL nuestra", (t) => {
  for (const valor of ["/no-esta.png", `${SITE_URL}/no-esta.png`]) {
    const resultado = revisa(t, { "index.html": pagina({ ogImage: valor }) });
    assert.match(unicoFallo(resultado), /og:image apunta a un fichero que no existe en dist/);
  }
});

void test("5. og:image: una imagen alojada fuera no se busca en dist", (t) => {
  // Incluida la forma protocol-relative, que empieza por barra y **no** es una
  // ruta nuestra: tratarla como tal buscaba el fichero bajo un directorio con
  // el nombre del host, y era un falso positivo.
  for (const valor of [
    "//imagenes.servicio-ajeno.net/og.png",
    "https://imagenes.servicio-ajeno.net/og.png",
  ]) {
    nadaQueDecir(revisa(t, { "index.html": pagina({ ogImage: valor }) }));
  }
});

void test("5. og:image: el fichero del sitio que sí está no dice nada", (t) => {
  nadaQueDecir(revisa(t, { "index.html": pagina({ ogImage: IMAGEN_OG }) }));
});

// --- 6. Espaciado de la puntuación ----------------------------------------

void test("6. puntuación: el espacio que Astro deja entre una etiqueta y el signo siguiente rompe", (t) => {
  // El gotcha del #25: el salto de línea entre `</a>` y la coma se emite como
  // espacio de verdad, así que la página publica «el formulario , por favor».
  const fallo = unicoFallo(
    revisa(t, {
      "index.html": pagina({
        cuerpo: '<p>Escribe por <a href="/">el formulario</a>\n, por favor.</p>',
      }),
    }),
  );
  assert.match(fallo, /Espacio delante de un signo de puntuación/);
  assert.match(fallo, /el formulario ,/, "el contexto es lo que lleva al sitio en el .astro");
});

void test("6. puntuación: el defecto que solo se ve quitando el texto sr-only", (t) => {
  // En pantalla se lee «Visible , coma»: el aviso para lectores de pantalla no
  // ocupa sitio, así que lo que precede a la coma es el espacio.
  const resultado = revisa(t, {
    "index.html": pagina({
      cuerpo: '<p>Visible <span class="sr-only">se abre en una ventana nueva</span>, coma</p>',
    }),
  });
  assert.match(unicoFallo(resultado), /Visible ,/);
});

void test("6. puntuación: una cifra partida no es un defecto, pero con blanco a los dos lados sí", (t) => {
  nadaQueDecir(revisa(t, { "index.html": pagina({ cuerpo: "<p>Mide 3 .5 metros.</p>" }) }));

  // El residuo que se decidió no tapar: en pantalla está igual de roto, y la
  // forma de que aparezca es exactamente el gotcha de Astro.
  const resultado = revisa(t, { "index.html": pagina({ cuerpo: "<p>Mide 1 . 2 metros.</p>" }) });
  assert.match(unicoFallo(resultado), /Espacio delante de un signo de puntuación/);
});

void test("6. puntuación: el CSS y el JS en línea no son prosa y no cuentan", (t) => {
  // Un selector o una cadena de métodos partida por el formateador es,
  // literalmente, un blanco delante de un punto. Si `textoVisible` dejara de
  // quitar `<style>` y `<script>`, esta prueba se pone roja.
  nadaQueDecir(
    revisa(t, {
      "index.html": pagina({
        cabeza: "<style>\n.boton { color: red }\n</style>",
        cuerpo: "<p>Prosa intacta.</p><script>\nfetch(u)\n.then(leer)\n</script>",
      }),
    }),
  );
});

void test("6. puntuación: la prosa correcta no dice nada", (t) => {
  nadaQueDecir(
    revisa(t, {
      "index.html": pagina({
        cuerpo: "<p>Una frase con comas, puntos y dos puntos: todo pegado a su palabra.</p>",
      }),
    }),
  );
});

// --- 7. Sitemap ------------------------------------------------------------

void test("7. sitemap: si falta, rompe — y arrastra al robots.txt que lo declaraba", (t) => {
  const resultado = revisa(t, { [SITEMAP_INDICE]: null });
  assert.deepEqual(resultado.fallos, [
    "Falta sitemap-index.xml en dist",
    `robots.txt declara un sitemap que no existe en dist: ${SITE_URL}/${SITEMAP_INDICE}`,
  ]);
});

void test("7. sitemap: una URL de otro host rompe", (t) => {
  const resultado = revisa(t, {
    [SITEMAP_PAGINAS]: sitemapDePaginas(["/"], "https://otro-negocio-cualquiera.net"),
  });
  assert.match(unicoFallo(resultado), /El sitemap publica una URL de otro host/);
});

void test("7. sitemap: emitido y con nuestro dominio no dice nada", (t) => {
  nadaQueDecir(revisa(t));
});

// --- 8. robots.txt ---------------------------------------------------------

void test("8. robots.txt: si falta, rompe", (t) => {
  assert.equal(unicoFallo(revisa(t, { "robots.txt": null })), "Falta robots.txt en dist");
});

void test("8. robots.txt: sin línea `Sitemap:` rompe, que es para lo que existe el fichero", (t) => {
  assert.match(unicoFallo(revisa(t, { "robots.txt": robots("") })), /no declara ningún `Sitemap:`/);
});

void test("8. robots.txt: un `Sitemap:` de otro host rompe", (t) => {
  const resultado = revisa(t, {
    "robots.txt": robots(`https://otro-negocio-cualquiera.net/${SITEMAP_INDICE}`),
  });
  assert.match(unicoFallo(resultado), /robots.txt declara un sitemap de otro host/);
});

void test("8. robots.txt: un `Sitemap:` al nombre que no emite Astro rompe", (t) => {
  // La forma real del fallo: `@astrojs/sitemap` emite `sitemap-index.xml`, y
  // quedó escrito `/sitemap.xml`. Nada se rompe navegando; Google no lo
  // encuentra.
  const resultado = revisa(t, { "robots.txt": robots(`${SITE_URL}/sitemap.xml`) });
  assert.match(unicoFallo(resultado), /declara un sitemap que no existe en dist/);
});

void test("8. robots.txt: apuntando al sitemap que de verdad está no dice nada", (t) => {
  nadaQueDecir(revisa(t, { "robots.txt": robots(`${SITE_URL}/${SITEMAP_INDICE}`) }));
});

// --- 9. Forma canónica de las URLs del sitemap ----------------------------

void test("9. forma canónica: una página sin la barra final rompe aunque la URL resuelva", (t) => {
  // Resuelve —el CDN redirige— y justo eso es el defecto: al sitemap se le
  // entrega una lista de 307 en vez de páginas. Es la segunda mitad de ADR-0001.
  const sinBarra = RUTA_SEMBRADA.replace(/\/+$/, "");
  const resultado = revisa(t, { [SITEMAP_PAGINAS]: sitemapDePaginas([sinBarra]) });
  assert.match(
    unicoFallo(resultado),
    /El sitemap publica una URL que dist\/ no sirve en esa forma/,
  );
});

void test("9. forma canónica: un endpoint con extensión y con barra final rompe", (t) => {
  // Las dos formas legítimas, sin intercambiarlas: la página con barra, el
  // endpoint sin ella.
  const resultado = revisa(t, { [SITEMAP_INDICE]: sitemapIndice(`/${SITEMAP_PAGINAS}/`) });
  assert.match(unicoFallo(resultado), /no sirve en esa forma/);
});

void test("9. forma canónica: páginas con barra y endpoints sin ella no dicen nada", (t) => {
  nadaQueDecir(
    revisa(t, {
      [SITEMAP_INDICE]: sitemapIndice(`/${SITEMAP_PAGINAS}`),
      [SITEMAP_PAGINAS]: sitemapDePaginas(),
    }),
  );
});

// --- 10. El icono de la plantilla -----------------------------------------

void test("10. icono: el de la plantilla avisa en regresión y frena la publicación", (t) => {
  const sinSustituir = { "favicon.svg": ICONO_DE_PLANTILLA };

  const regresion = revisa(t, sinSustituir);
  assert.deepEqual(regresion.fallos, []);
  assert.match(regresion.avisos.join(""), /El icono sigue siendo el de la plantilla/);

  const publicacion = revisa(t, sinSustituir, { release: true });
  assert.deepEqual(publicacion.avisos, []);
  assert.match(publicacion.fallos.join(""), /El icono sigue siendo el de la plantilla/);
});

void test("10. icono: sustituido no dice nada, y borrado tampoco", (t) => {
  nadaQueDecir(revisa(t, { "favicon.svg": ICONO_SUSTITUIDO }));
  // Un sitio puede decidir no tener icono. Si borra el fichero y se deja el
  // `<link>`, lo caza la comprobación de enlaces internos, no esta.
  nadaQueDecir(revisa(t, { "favicon.svg": null }));
});

// --- El contrato entre las dos puertas ------------------------------------

void test("las dos puertas: los pendientes cambian de lado, los fallos no", (t) => {
  const pendientes = {
    [ficheroDe(RUTA_SEMBRADA)]: null,
    [SITEMAP_PAGINAS]: sitemapDePaginas(RUTAS_DECLARADAS.filter((r) => r !== RUTA_SEMBRADA)),
    "favicon.svg": ICONO_DE_PLANTILLA,
  };

  const regresion = revisa(t, pendientes);
  assert.deepEqual(regresion.fallos, [], "dos pendientes no bloquean un commit");
  assert.equal(regresion.avisos.length, 2);

  const publicacion = revisa(t, pendientes, { release: true });
  assert.deepEqual(publicacion.avisos, [], "en publicación no quedan avisos: todos son fallos");
  assert.equal(publicacion.fallos.length, 2);

  // La otra mitad del contrato: un fallo de verdad no cambia de lado ni se
  // suaviza en regresión.
  const roto = { "robots.txt": null };
  assert.deepEqual(revisa(t, roto).fallos, revisa(t, roto, { release: true }).fallos);
});
