# CONTEXT.md

Memoria técnica del repo: lo que se averiguó trabajando y que no se deduce
leyendo el código. Si algo de aquí se convierte en una decisión estructural, su
sitio es un ADR bajo [`docs/adr/`](docs/adr/) y aquí queda solo el enlace, para
no mantener dos copias del mismo porqué. Las decisiones que la plantilla **ya
trae tomadas** están todas escritas: la lista está al final de este índice.

**Este fichero es un índice, no la memoria.** Cada tema vive en su propio
fichero bajo [`docs/contexto/`](docs/contexto/). Lee el que te haga falta, no
todos: entero, esto son unos 20.000 tokens repartidos en **diez** temas, y
ningún trabajo necesita más de uno o dos.

La cuenta vive solo aquí, y eso es a propósito: estaba escrita también en
AGENTS.md y en CLAUDE.md, y las tres copias llevaban dos tickets desactualizadas
cuando se añadió la décima. Es el mismo bug que un dato del sitio repetido, solo
que en la documentación.

---

## Qué leer según lo que vayas a tocar

| Si vas a tocar… | Lee |
|---|---|
| `astro.config.mjs`, `package.json`, `.nvmrc`, `tsconfig.json`, o portar algo de pasito que vaya en Astro 5 | [`astro-7.md`](docs/contexto/astro-7.md) — qué cambió de 5.18.2 a 7.4.14 y qué muerde al adaptar |
| las opciones del `astro.config.mjs`: `compressHTML`, `trailingSlash`, imágenes, o el suelo de Node | [`esqueleto.md`](docs/contexto/esqueleto.md) — por qué cada valor es el que es; `compressHTML` y el suelo de Node son punteros a su ADR |
| `src/config.ts`, `BaseLayout.astro`, `Header`/`Footer`, metadatos de página, el icono del sitio | [`config-y-layout.md`](docs/contexto/config-y-layout.md) — la fuente única de verdad y qué deliberadamente no trae el layout |
| `.oxlintrc.json`, `.oxfmtrc.json`, los scripts de lint/formato/tipos/pruebas, o `pnpm check` por dentro | [`puerta-estatica.md`](docs/contexto/puerta-estatica.md) — lo que se midió al montarla, los puntos ciegos de cada capa y por qué las pruebas van donde van |
| `scripts/check.mjs`, sus pruebas, las rutas declaradas, los enlaces internos o el chequeo de dominio | [`chequeo-dist.md`](docs/contexto/chequeo-dist.md) — por qué el seam es `dist/`, qué no puede ver, y cómo se prueba |
| `wrangler.jsonc`, `public/_headers`, `public/_redirects`, `404.astro`, el dominio o el despliegue | [`cloudflare.md`](docs/contexto/cloudflare.md) — incluidas dos afirmaciones que no se sostuvieron al comprobarlas |
| `robots.txt.ts`, el sitemap, el JSON-LD, el Open Graph o la imagen de compartir | [`seo.md`](docs/contexto/seo.md) — los fallos que no rompen nada y solo te sacan de Google, y lo que se midió con `curl` contra el runtime de Workers |
| `.github/workflows/` o `.github/dependabot.yml`: qué puerta corre dónde, los secretos del despliegue, el guard de referencia a ticket, las reglas que protegen `main` o las actualizaciones de dependencias | [`ci.md`](docs/contexto/ci.md) — los dos fallos que el CI comete en silencio, el punto ciego que la puerta no puede tapar, y lo que un bump puede apagar sin ponerse rojo |
| las páginas legales, el texto de cookies, o meter analítica o un banner de consentimiento | [`legales.md`](docs/contexto/legales.md) — por qué «sin cookies» es una decisión y no un hueco, y el espacio de más que Astro imprime en la prosa |
| `contacto.astro`, la clave de Web3Forms, el consentimiento RGPD del formulario o las cláusulas de privacidad que cuelgan de él | [`formulario.md`](docs/contexto/formulario.md) — por qué la clave es pública, por qué sin ella no hay formulario, y lo que solo se comprueba enviando de verdad |

---

## Las decisiones están en `docs/adr/`

Si lo que buscas es **la decisión** y no el cómo se midió, está aquí. Los doce
son las decisiones que la plantilla ya trae tomadas, y cada uno dice **cuándo
dejaría de valer**, que es la mitad que suele faltar:

| ADR | Decide |
|---|---|
| [0001](docs/adr/0001-una-forma-canonica-por-url.md) | una sola forma canónica por URL: `trailingSlash` + `build.format` |
| [0002](docs/adr/0002-puerta-estatica-sobre-oxc.md) | la puerta estática sobre oxc, con los tipos de `astro check` |
| [0003](docs/adr/0003-el-arranque-es-una-checklist-y-no-un-script.md) | el arranque es una checklist y no un script |
| [0004](docs/adr/0004-hosting-cloudflare-workers-static-assets.md) | el hosting es Cloudflare Workers static assets |
| [0005](docs/adr/0005-sin-cms-el-contenido-vive-en-git.md) | sin CMS: el contenido vive en el repo, y **el cliente escribe, el desarrollador aplica** |
| [0006](docs/adr/0006-astro-7-como-version-de-partida.md) | Astro 7 es la versión de partida, no la 5 de la referencia |
| [0007](docs/adr/0007-compresshtml-true-contra-el-defecto-nuevo-de-astro-7.md) | `compressHTML: true`: la plantilla se queda donde Astro 7 dejó de estar |
| [0008](docs/adr/0008-node-24-una-lts-por-detras-a-proposito.md) | Node 24, una LTS por detrás: el techo lo pone el hosting |
| [0009](docs/adr/0009-el-formulario-lo-entrega-un-servicio-externo.md) | sin backend: el formulario lo entrega un servicio externo |
| [0010](docs/adr/0010-sin-cookies-y-por-tanto-sin-banner.md) | sin cookies y, por tanto, sin banner de consentimiento |
| [0011](docs/adr/0011-la-analitica-sin-cookies-se-declara-en-el-repo.md) | la analítica sin cookies se declara en el repo, y mueve los legales |
| [0012](docs/adr/0012-repo-publico-con-licencia-mit.md) | el repo es público con licencia MIT, y por eso `main` se puede proteger |

Si vas a usar esta plantilla para una web de un cliente, el que hay que leer
antes de decir sí es el **[0005](docs/adr/0005-sin-cms-el-contenido-vive-en-git.md)**:
dice para quién esta plantilla es la herramienta equivocada.

---

## Dónde escribir un hallazgo nuevo

En el fichero del tema que toque, no aquí. Este índice solo crece cuando nace un
tema que no encaja en ninguno de los diez —y entonces se añade una fila, no una
sección.
