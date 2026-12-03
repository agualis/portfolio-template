# CONTEXT.md

Memoria técnica del repo: lo que se averiguó trabajando y que no se deduce
leyendo el código. Si algo de aquí se convierte en una decisión estructural, su
sitio es un ADR bajo [`docs/adr/`](docs/adr/) y aquí queda solo el enlace, para
no mantener dos copias del mismo porqué. El resto de ADRs semilla —las
decisiones que la plantilla ya trae tomadas— los escribe el issue #12.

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
| las opciones del `astro.config.mjs`: `compressHTML`, `trailingSlash`, imágenes, o el suelo de Node | [`esqueleto.md`](docs/contexto/esqueleto.md) — por qué cada valor es el que es, y los dos que no son el de serie |
| `src/config.ts`, `BaseLayout.astro`, `Header`/`Footer`, metadatos de página | [`config-y-layout.md`](docs/contexto/config-y-layout.md) — la fuente única de verdad y qué deliberadamente no trae el layout |
| `.oxlintrc.json`, `.oxfmtrc.json`, los scripts de lint/formato/tipos, o `pnpm check` por dentro | [`puerta-estatica.md`](docs/contexto/puerta-estatica.md) — lo que se midió al montarla y los puntos ciegos de cada capa |
| `scripts/check.mjs`, las rutas declaradas, los enlaces internos o el chequeo de dominio | [`chequeo-dist.md`](docs/contexto/chequeo-dist.md) — por qué el seam es `dist/` y qué no puede ver |
| `wrangler.jsonc`, `public/_headers`, `public/_redirects`, `404.astro`, el dominio o el despliegue | [`cloudflare.md`](docs/contexto/cloudflare.md) — incluida una afirmación que no se sostuvo al comprobarla |
| `robots.txt.ts`, el sitemap, el JSON-LD, el Open Graph o la imagen de compartir | [`seo.md`](docs/contexto/seo.md) — los fallos que no rompen nada y solo te sacan de Google, y lo que se midió con `curl` contra el runtime de Workers |
| `.github/workflows/`, qué puerta corre dónde, los secretos del despliegue o el guard de referencia a ticket | [`ci.md`](docs/contexto/ci.md) — los dos fallos que el CI comete en silencio y el punto ciego que la puerta no puede tapar |
| las páginas legales, el texto de cookies, o meter analítica o un banner de consentimiento | [`legales.md`](docs/contexto/legales.md) — por qué «sin cookies» es una decisión y no un hueco, y el espacio de más que Astro imprime en la prosa |
| `contacto.astro`, la clave de Web3Forms, el consentimiento RGPD del formulario o las cláusulas de privacidad que cuelgan de él | [`formulario.md`](docs/contexto/formulario.md) — por qué la clave es pública, por qué sin ella no hay formulario, y lo que solo se comprueba enviando de verdad |

Si lo que buscas es **la decisión** y no el cómo se midió, está en un ADR:
[ADR-0001](docs/adr/0001-una-forma-canonica-por-url.md) (una forma canónica por
URL), [ADR-0002](docs/adr/0002-puerta-estatica-sobre-oxc.md) (la puerta estática
sobre oxc) y
[ADR-0003](docs/adr/0003-el-arranque-es-una-checklist-y-no-un-script.md) (el
arranque es una checklist y no un script).

---

## Dónde escribir un hallazgo nuevo

En el fichero del tema que toque, no aquí. Este índice solo crece cuando nace un
tema que no encaja en ninguno de los diez —y entonces se añade una fila, no una
sección.
