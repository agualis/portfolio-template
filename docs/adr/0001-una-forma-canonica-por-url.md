# ADR-0001 — Una sola forma canónica por URL: `trailingSlash` + `build.format`

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

Una web estática se puede servir con dos formas válidas de cada URL: `/sobre-mi`
y `/sobre-mi/`. Astro no obliga a elegir —su valor por defecto es
`trailingSlash: "ignore"`— y mientras se desarrolla, las dos funcionan. El
problema no aparece en local: aparece repartido en producción.

Con dos formas servibles, cada capa elige la suya y discrepan entre sí:

- El sitemap publica una, los enlaces internos escriben la otra.
- Google indexa las dos y las trata como contenido duplicado.
- El CDN cachea las dos por separado.
- Y cualquier comprobación automática de enlaces internos tiene que decidir si
  `/sobre-mi` y `/sobre-mi/` son la misma ruta, sin tener una regla que lo diga.

Ese último punto es el que convierte esto en una decisión de infraestructura y
no de gusto: la plantilla quiere una **puerta de calidad determinista** que
verifique el sitio mirando lo que se va a servir. Sin una forma canónica, esa
verificación no tiene contra qué comparar.

La referencia (`pasito-web`) ya había tomado esta decisión y es la que hace que
todo lo demás encaje allí, así que se conserva en lugar de reabrirse.

## Decisión

**`trailingSlash: "always"` y `build.format: "directory"`, y se tratan como una
sola decisión, no como dos ajustes independientes.**

```js
trailingSlash: "always",
build: { format: "directory" },
```

Juntos producen dos efectos que se sostienen el uno al otro:

1. La forma canónica de toda URL **acaba en `/`**. Es la única que se sirve.
2. El disco tiene **la misma forma que las URLs**: `/sobre-mi/` se corresponde
   con `dist/sobre-mi/index.html`.

El segundo es el que paga la decisión. Es lo que permite verificar el sitio
**mirando ficheros en `dist/`** en vez de levantar un servidor y recorrerlo: si
una ruta existe, existe como directorio con su `index.html`, y eso se comprueba
con una llamada al sistema de ficheros.

Van comentadas como una sola decisión en `astro.config.mjs` precisamente para
que nadie cambie una de las dos por su cuenta.

## Consecuencias

### Tres sitios que hay que mantener de acuerdo

Esta decisión no vive solo en `astro.config.mjs`. Se replica en:

| Sitio | Qué depende de esto |
|---|---|
| `astro.config.mjs` | las dos opciones, que es donde se declara |
| Chequeo determinista sobre `dist/` ([#3]) | la normalización de rutas: qué forma se considera canónica al comparar enlaces internos contra ficheros |
| Cloudflare ([#5]) | el `html_handling` del CDN, que tiene que servir una sola forma y redirigir la otra |

**Si se cambia una, hay que revisar las tres.** Un CDN configurado para servir
las dos formas deshace la decisión sin tocar el config, y en silencio.

### La excepción: endpoints con extensión en el nombre

Desde Astro 6, los endpoints cuyo nombre lleva extensión (`robots.txt`, los
ficheros de sitemap) se sirven **solo sin barra final**, y eso es así
*independientemente* de `trailingSlash`. O sea que el sitio tiene una forma
canónica con `/` y un puñado de excepciones sin ella.

No es un fallo y no hay que «arreglarlo»: hay que **preverlo** en el SEO ([#10])
y en la normalización de rutas del chequeo ([#3]), que si no marcará
`/robots.txt` como ruta mal formada.

### Coste de cambiarlo más adelante

Mientras ninguna web haya publicado, es reversible: son dos líneas. En cuanto un
sitio publique URLs, deja de serlo — cambiar la forma canónica obliga a
redirecciones 301 de todo lo indexado. Por eso se decide en el esqueleto y no se
deja a cada web.

Para una web nacida de esta plantilla, cambiarlo es una decisión que merece su
propio ADR, no una edición del config.

### Lo que no decide este ADR

No dice nada sobre `www` ni sobre el dominio canónico: eso sale de `SITE_URL`,
en `src/config.ts`. Son decisiones ortogonales que se toman por sitio.

## Cuándo deja de valer

- **Mientras ninguna web haya publicado**, cambiarlo es gratis: son dos líneas.
  En cuanto un sitio publique URLs, deja de serlo —cambiar la forma canónica
  obliga a redirecciones 301 de todo lo indexado—, y entonces esto no se revisa:
  se hereda. Para una web ya publicada, cambiarlo merece su propio ADR.
- **Si algún día el sitio tuviera que servir las dos formas** —por una
  integración de un tercero que exija URLs sin barra, por ejemplo—, lo que se
  cae no es solo esta decisión: es el seam de la puerta. Verificar mirando
  ficheros en `dist/` depende de que el disco tenga la misma forma que las URLs.
- **Y no deja de valer** porque Astro cambie su valor por defecto. El defecto
  (`"ignore"`) ya es distinto del nuestro y esa es precisamente la decisión.

## Desbloquea

- [#3] — la forma canónica es la regla con la que normaliza rutas.
- [#5] — el `html_handling` tiene que replicar esto, no inventar su propia regla.

## Verificación

Comprobado en el esqueleto: con `SITE_URL = "https://ejemplo.com"`, el sitemap
generado contiene `https://ejemplo.com/` —con barra final— y la página de inicio
sale como `dist/index.html`. El detalle y el resto de comprobaciones del
esqueleto están en [`docs/contexto/esqueleto.md`](../contexto/esqueleto.md).

[#3]: https://github.com/agualis/portfolio-template/issues/3
[#5]: https://github.com/agualis/portfolio-template/issues/5
[#10]: https://github.com/agualis/portfolio-template/issues/10
