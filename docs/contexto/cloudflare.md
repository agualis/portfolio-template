# Cloudflare: lo que se midió al montar el despliegue

La decisión —**Workers static assets y no Pages**— es estructural y vive en el
**[ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md)**; el
resumen operativo está en la cabecera de
[`wrangler.jsonc`](../../wrangler.jsonc), junto a la config que describe. Aquí quedan
las comprobaciones, y sobre todo **qué está documentado y qué no**: varias de
las afirmaciones que sostienen esta config se escribieron primero de memoria, y
al contrastarlas **dos no se sostuvieron** — el orden de evaluación de
`_redirects` y, más caro, lo de que los nameservers no se mueven. Las dos están
abajo con lo que sí dicen los docs.

### `wrangler` 4.x acepta la config sin decir nada… y no mira `_redirects`

Verificado con `wrangler@4.170.0` y `wrangler deploy --dry-run` (no necesita
credenciales): lee `wrangler.jsonc`, resuelve `assets.directory`, reporta
*«Read 6 files from the assets directory»* y sale sin un solo aviso. Ni
`html_handling` ni `not_found_handling` le parecen raros, y no echa de menos un
`main`: un proyecto de solo assets es un caso soportado, no un apaño.

Desde el #38 ese «4.x» ya no es un blanco móvil: la versión está fijada exacta
en `devDependencies`, así que el comando es `pnpm exec wrangler deploy --dry-run`
y cuál se está usando se lee en `package.json`. El porqué y lo que cuesta, en
[`ci.md`](ci.md).

Lo valioso es el límite que salió al comprobarlo. **El *dry run* no valida
`_redirects` ni `_headers`.** Medido sembrando una línea basura en
`dist/_redirects`:

```
esto no es una regla valida 999 extra
```

wrangler sale con la **misma** salida de éxito, sin avisar. O sea: esos dos
ficheros son los únicos del repo cuya sintaxis **nadie comprueba** —ni la puerta
de calidad, ni el *dry run*—. Los errores de parseo los reporta Cloudflare en la
salida del despliegue real, con la web ya publicándose. Está en la tabla de
AGENTS.md, en la fila de lo que no revisa nadie, porque es donde se busca.

### El `noindex` de staging se pudo dejar **activo**, y eso mejora la referencia

Es el hallazgo que más cambia respecto a pasito. Allí la regla lleva el host
literal (`https://pasito-web.dadentaku.workers.dev/*`), que es correcto para un
proyecto y **inservible para una plantilla**: exige el nombre del proyecto y el
subdominio de la cuenta, que no se conocen hasta el primer despliegue. La
primera versión de aquí la dejó comentada por eso, con lo que toda web nacida de
la plantilla arrancaba con su staging indexable y una tarea manual que nadie
recuerda.

No hace falta. `_headers` admite **placeholders en el host** (`:nombre`), y la
documentación de Cloudflare trae esta receta exacta bajo *«Prevent your
workers.dev URLs showing in search results»*:

```
https://:proyecto.:subdominio.workers.dev/*
  X-Robots-Tag: noindex
```

Un `:placeholder` «matches all characters apart from the delimiter, which when
part of the host, is a period (`.`)», así que cada uno cubre una etiqueta y la
regla casa con cualquier `<algo>.<algo>.workers.dev` sin nada que rellenar. El
`.workers.dev` es literal, así que sigue sin viajar al dominio real.

Lo que está documentado y lo que es inferencia, porque el límite importa:
Cloudflare publica el patrón de dos placeholders y dice que sirve para
`*.*.workers.dev`; **no** dice que un host con una etiqueta más no case. Por la
regla del delimitador no debería, y así está escrito en `_headers`.

**Reproducido después, en el #10**, y las tres filas salieron como se esperaba:
con `wrangler dev` sirviendo `dist/` y `curl -H "Host: ..."`, el host de
`workers.dev` recibe `X-Robots-Tag: noindex`, el dominio real **no** lo hereda
—que es el fallo caro— y un host con tres etiquetas no casa. La tabla y la
receta están en [`seo.md`](seo.md). Sigue sin haberse medido contra un
despliegue real, pero ya no es una deducción: es el mismo runtime y el mismo
fichero.

Dos detalles de la misma página que conviene no descubrir a base de intentos:
las URLs absolutas **deben empezar por `https`**, no se admite puerto en la
regla, y al casar se ignoran el puerto y el protocolo de la petición.

### La asimetría que origina el error de las 301 entre dominios

Mismo formato, mismo directorio, dos alcances distintos — y esta vez con el
respaldo explícito de los docs, no por analogía:

| Fichero | Enruta por path | Discrimina por hostname |
|---|---|---|
| `public/_redirects` | sí | **no** — la tabla de «Advanced redirects» marca *Domain-level redirects* como ❌ |
| `public/_headers` | sí | **sí**, con host absoluto o con placeholders |

De la segunda fila vive la regla de `noindex`. De la primera sale el error
habitual: la 301 de `ejemplo.com` al canónico escrita en `_redirects` **no
falla, no hace nada**, y el dominio viejo sigue sirviendo una copia del sitio.
Se resuelve con una *Redirect Rule* de zona en el panel, que no está versionada
en ningún fichero y por eso se documenta en el
[ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md).

### El cutover de dominio: lo que no se toca

Vale para cualquier migración y no cabe en un fichero de redirecciones, que es
de donde se movió. Lo que no se toca es **el correo**: ni los `MX` ni los
registros que lo sostienen, y los `A` del correo **nunca proxeados** (DNS only),
porque proxearlos es lo que rompe el SMTP. Mover el correo a Cloudflare «para
tenerlo todo junto» es la forma habitual de tirar el buzón del cliente el día
del cutover.

**Los nameservers, en cambio, sí se mueven, y esta nota decía lo contrario.**
Es la segunda afirmación de este fichero que no se sostuvo al comprobarla: venía
de la primera versión del plan de la referencia, que la revisó después sin que
el cambio llegara aquí. Si la web se sirve en el **apex**, los *custom domains*
de Workers exigen la zona en Cloudflare y el apex no admite `CNAME` desde un DNS
externo, así que no hay forma de dejar la zona fuera. Lo de «se reapunta solo el
registro del host» vale **solo** si se sirve en un subdominio (`www.`) con la
zona en otro proveedor, que es otra decisión.

El porqué y la operación completa —qué registros se recrean y cuáles van en DNS
only— están en el
[ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md).

### La afirmación que no se sostuvo: el orden de evaluación

Escrita de memoria en la primera versión de `_redirects`: *«se evalúa **antes**
que el `html_handling`, así que una regla de aquí gana al redirect de barra
final»*. **Eso no está documentado en ninguna parte** de las páginas de static
assets. Lo que sí dice Cloudflare:

- *«Redirects execute before headers»* — ordena `_redirects` frente a
  `_headers`, no frente a `html_handling`.
- *«Redirects are always followed, regardless of whether or not an asset matches
  the incoming request»* — sugiere que una regla no se salta porque el fichero
  exista, que no es lo mismo.

Así que la frase se quitó, y el consejo que la necesitaba —**escribir los
orígenes con barra final**— se sostiene mejor sin ella: si la URL indexada es
`/slug-antiguo/` y la regla dice `/slug-antiguo/`, no hay ningún redirect de
barra final con el que competir y el orden deja de importar. Queda fichado como
el sitio donde mirar si algún día una regla de `_redirects` se comporta raro.

El 307, en cambio, **sí** está documentado: aparece en la tabla de la página de
*html-handling* (`/file` → `307 to /file/`), en los tres modos con barra, y la
página no ofrece ninguna opción para cambiarlo.

### `404.astro` y `not_found_handling` encajan sin configurar nada

`not_found_handling: "404-page"` busca un `dist/404.html`. Medido: Astro trata
`404.astro` como caso especial y la emite ahí, **no** en `dist/404/index.html`,
aunque el sitio vaya en `build.format: "directory"`. Y `@astrojs/sitemap` la
excluye por su cuenta —`sitemap-0.xml` trae un solo `<loc>`, la portada—, así
que no hay que filtrarla a mano.

Por eso la página existe, y es trabajo que el #5 no pedía: la opción **sin** un
`404.html` sería configuración con aspecto de activa que no hace nada, que es lo
que este fichero persigue en `image.responsiveStyles`. Lleva `noindex` por el
slot `head` de `BaseLayout`, que es su primer uso real en el repo. El #10 revisó
su texto y lo dejó como estaba: es neutro y no promete nada que la plantilla no
tenga, que era justo el criterio.

### El host de `workers.dev` del `_headers` no hace saltar el chequeo

Casi-colisión que conviene tener fichada, porque es frágil por accidente y no
por diseño: `check.mjs` marca cualquier URL con sufijo `.workers.dev`
(`SUFIJOS_NO_PUBLICABLES`), y la regla de `noindex` de `public/_headers` lleva un
host de `workers.dev` **a propósito**. No chocan porque `check.mjs` solo abre
ficheros `.html` y `.xml`, y `dist/_headers` no tiene extensión.

Si algún día el chequeo se amplía a `_redirects` o `_headers` —la versión
genérica que el #3 dejó pendiente, «todo destino de `_redirects` resuelve en
`dist/`»—, ese host tiene que quedar exento explícitamente. Si no, la puerta
rompería ante la única línea del repo que *debe* nombrar el dominio de staging.

### `oxfmt` sí entra en los `.jsonc`

`wrangler.jsonc` entró en la puerta de formato a la primera —de 15 ficheros a
16— y el formateador **conserva los comentarios**: lo único que cambió fue
añadir comas finales en el último miembro de cada objeto. Es JSONC válido y
wrangler lo acepta. Convenía comprobarlo antes de confiar un fichero con 40
líneas de comentarios a una herramienta que podía tratarlo como JSON estricto.
