# ADR-0004 — El hosting es Cloudflare Workers static assets

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

Una web de escaparate estática necesita un sitio donde servirse, y la elección
arrastra consigo casi todo lo demás de la plantilla: cómo se publica, dónde
viven las redirecciones, qué puede hacer el formulario y qué hay que tocar el
día del cutover de un dominio. Por eso se decide en el espinazo y no en cada
web.

Los requisitos son los de una web de autónomo, no los de una aplicación:

- **Publicar con un push a `main`**, sin un paso manual que alguien tenga que
  recordar.
- **HTTPS y CDN sin coste** y sin administrar nada.
- **Redirecciones 301 versionadas en el repo.** Una web que sustituye a otra
  llega con un mapa de URLs antiguas, y ese mapa tiene que vivir en git, no en
  el panel de nadie.
- **Cabeceras por host**, para que el dominio de pruebas no se indexe.
- **Sin servidor propio**, que es la decisión del
  [ADR-0009](0009-el-formulario-lo-entrega-un-servicio-externo.md).

El candidato clásico —FTP a un hosting compartido, `.htaccess` para las 301, PHP
para el formulario— cumple los dos primeros a medias y cuesta un despliegue
manual. Y arrastra PHP para un endpoint que recibe cuatro mensajes al mes.

La parte que no se deduce leyendo la documentación de hace un año: **Cloudflare
fusionó Pages dentro de Workers**. `wrangler pages deploy` y `wrangler pages
project create` ya no hacen lo que dicen —lo anuncian por consola, *«Delegating
to the latest version of Cloudflare Pages, now part of Cloudflare Workers»*— y
delegan en Workers static assets. El flag `--force` sigue ejecutando el Pages
clásico. Cloudflare **no** ha anunciado deprecación ni fecha de apagado de
Pages, así que no hay migración forzosa; la dirección, en cambio, es inequívoca.

La referencia (`pasito-web`) recorrió esto en dos pasos: eligió Pages y seis
semanas después se mudó a Workers static assets al toparse con ese mensaje. Esta
plantilla **nace en el destino**, así que la decisión se escribe desde el final
y no se hereda el camino intermedio.

## Decisión

**El sitio se sirve como Cloudflare Workers static assets**, configurado en
[`wrangler.jsonc`](../../wrangler.jsonc) y publicado con un `wrangler deploy`
sin opciones desde GitHub Actions, con `pnpm check:release` de puerta delante.

**Se descarta quedarse en el Pages clásico con `--force`.** Funciona hoy y no
cambia nada, pero deja cada web nacida de aquí en el camino que Cloudflare está
abandonando, y la migración habría que hacerla igual más adelante — con el
dominio ya apuntando, que es justo cuando sale cara.

La duda seria que podía tumbar la elección se resolvió antes de tomarla:
**`public/_redirects` y `public/_headers` funcionan de forma nativa en Workers
static assets**, los dos, con los mismos ficheros en el mismo sitio. Se copian
literal de `public/` a `dist/` en el build y Cloudflare los interpreta desde
ahí. Eran el motivo por el que esta familia de hosting ganaba al FTP, así que si
se hubieran perdido en la fusión, la decisión sería otra. Los límites que impone
Workers según sus docs —2.100 redirecciones y 100 reglas de cabeceras— son
holgados para una web de escaparate: no se han medido ni hace falta, porque una
web de escaparate usa un puñado de las primeras y una de las segundas.

Tres opciones de `wrangler.jsonc` no son el valor por defecto, y van comentadas
allí:

| Opción | Por qué no el defecto |
|---|---|
| `assets.directory: "./dist"` | es lo único que ata el Worker a la salida del build |
| `html_handling: "force-trailing-slash"` | es la mitad del [ADR-0001](0001-una-forma-canonica-por-url.md) del lado del CDN: el defecto serviría la misma página en `/contacto` y en `/contacto/` |
| `not_found_handling: "404-page"` | sin esto, Workers sirve su página de error genérica y la del proyecto se queda sin usar |

## Consecuencias

### Se publica desde Actions, no con la integración Git del panel

Es la otra mitad de esta decisión y viene de la referencia, que la razonó
aparte: `dist/` lo sube **un workflow de GitHub Actions** con la puerta de
calidad delante, no la integración Git del panel de Cloudflare. Tres motivos, y
el primero es el que la hace valer para una plantilla:

- **Basta un token con un permiso** (`Account · Workers Scripts · Edit`) en vez
  de dar acceso OAuth al repo. Importa cuando la cuenta de Cloudflare es de un
  tercero —del cliente, por ejemplo—, que es un caso corriente en este tipo de
  encargo.
- **La puerta es condición para publicar.** `pnpm check:release` corre delante
  del despliegue, en el mismo workflow. Con la integración del panel, quien
  compila es Cloudflare y la puerta se queda fuera del camino.
- **El destino vive en `wrangler.jsonc`**, no en la línea de comandos ni en un
  formulario del panel: `wrangler deploy` a secas.

El coste, que se asume: **las *previews* por rama dejan de ser automáticas.** La
integración del panel las da gratis; aquí habría que montarlas como un job
aparte, y no se ha hecho. Para una web de escaparate que revisa una persona en
local, no se ha echado en falta.

### Los nameservers se mueven, y por eso el correo entra en la operación

Esta es la consecuencia cara y la que no se ve al elegir — y la que más fácil se
escribe mal: la primera versión de este razonamiento, en la referencia y aquí,
decía que los nameservers **no** se movían, y hubo que revisarla. Lo que la
sostiene es un requisito documentado de Cloudflare más el cutover real de la
referencia, no una medición de este repo.

Los *custom domains* de Workers **exigen la zona DNS en Cloudflare**, y el apex
de un dominio no admite `CNAME` desde un DNS externo. O sea que servir en el
apex —que es lo que quiere una web de autónomo— obliga a mover los nameservers.

Y mover los nameservers de un dominio que ya tiene correo es la forma habitual
de tirar el buzón del cliente el día del cutover. La regla, que no cabe en
ningún fichero del repo y por eso vive aquí:

> **No se tocan los MX ni se proxean los registros del correo.** Se recrean en
> Cloudflare los registros que lo sostienen —el `MX`, el DKIM, y los `A` de
> `mail`, `autodiscover`, `autoconfig`— con los `A` en **DNS only**: proxearlos
> es lo que rompe el SMTP. Lo que se reapunta es solo el host de la web.

El dominio sigue registrado a nombre de quien lo tenía; cambia quién sirve los
registros. A cambio, Cloudflare hace *CNAME flattening* en el apex de forma
nativa, así que el canónico puede ser el dominio desnudo sin `www`.

### Las 301 entre dominios no van en `_redirects`

`public/_redirects` enruta por path y **no discrimina por hostname** — la tabla
de *Advanced redirects* de Cloudflare marca los *domain-level redirects* como no
soportados. `public/_headers` sí, con host absoluto o con placeholders.

De ahí el error que esta plantilla quiere que nadie repita: la 301 de un dominio
viejo al canónico escrita en `_redirects` **no falla, no hace nada**, y el
dominio viejo sigue sirviendo una copia entera del sitio. Se resuelve con una
*Redirect Rule* de zona en el panel, que **no está versionada en ningún fichero
del repo**: es trabajo del cutover y hay que apuntarlo donde se apunte el resto
de la operación.

### Lo que esta elección deja sin vigilar

- **La sintaxis de `_redirects` y `_headers` no la comprueba nadie**: ni la
  puerta de calidad ni `wrangler deploy --dry-run`, que ante una línea basura
  sale con la misma salida de éxito (medido, en
  [`cloudflare.md`](../contexto/cloudflare.md)). Los errores de parseo los
  reporta Cloudflare con la web ya publicándose.
- **El redirect de barra final sale como 307, no como 301**, y Cloudflare lo
  tiene fijo. No se arregla: se **evita**, escribiendo los orígenes de
  `_redirects` con barra final, que es como están indexadas las URLs que tienen
  SEO real.

### Lo que hereda cada web que nazca de aquí

- Un `wrangler.jsonc` con un `name` que **molesta a propósito**
  (`plantilla-sin-renombrar`): el nombre del Worker no se puede cambiar después
  sin crear otro proyecto, así que un nombre verosímil sin renombrar sería el
  fallo silencioso.
- Un token de despliegue con permiso `Account · Workers Scripts · Edit`.
- Una URL de pruebas de la forma `<proyecto>.<subdominio>.workers.dev`, que **no
  debe indexarse**. La regla de `noindex` de `public/_headers` la cubre con
  placeholders (`https://:proyecto.:subdominio.workers.dev/*`), así que entra
  activa y sin nada que rellenar — a diferencia de la referencia, que lleva el
  host literal y obliga a editarlo tras el primer despliegue.

## Cuándo deja de valer

- **Si la web necesita ejecutar algo por petición** —un endpoint, una API,
  renderizado en servidor—, esto deja de ser una web estática y la elección
  entera se reabre. Aquí no hay `main` ni código de Worker: añadirlo es cambiar
  de categoría de proyecto, no ampliar la config.
- **Si Cloudflare anuncia la deprecación de los ficheros `_redirects` y
  `_headers`** en favor de configuración solo-panel. Son la mitad del motivo de
  esta decisión; sin ellos versionados en git, el FTP con `.htaccess` vuelve a
  estar en la mesa.
- **Si el sitio tiene que servirse desde una cuenta ajena** que no acepta mover
  la zona DNS. Sin zona en Cloudflare no hay custom domain en el apex, y servir
  en `www.` con una 301 del apex es otra decisión, con su propio ADR.
- **Y no deja de valer por esto:** que Cloudflare resucite Pages como camino
  recomendado. Workers static assets sirve lo mismo con los mismos ficheros;
  volver sería trabajo sin ganancia.

## Verificación

- `wrangler deploy --dry-run` (no necesita credenciales) lee `wrangler.jsonc`,
  resuelve `assets.directory` y sale sin un aviso: un proyecto de solo assets es
  un caso soportado, no un apaño.
- La regla de `noindex` con placeholders, reproducida con `wrangler dev` y `curl
  -H "Host: …"`: el host de `workers.dev` recibe `X-Robots-Tag: noindex`, el
  dominio real **no lo hereda** —que es el fallo caro— y un host con tres
  etiquetas no casa.
- `not_found_handling: "404-page"` encaja sin configurar nada: Astro emite
  `404.astro` en `dist/404.html` y no en `dist/404/index.html`, aunque el sitio
  vaya en `build.format: "directory"`.

Lo que **no** está medido: un despliegue real contra un dominio de verdad. Todo
lo anterior se comprobó contra el runtime de Workers en local y contra la
documentación. El detalle de cada comprobación, y las tres afirmaciones que se
escribieron de memoria y hubo que contrastar —una no se sostuvo—, en
[`docs/contexto/cloudflare.md`](../contexto/cloudflare.md).
