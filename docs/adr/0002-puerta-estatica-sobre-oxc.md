# ADR-0002 — La puerta estática se monta sobre oxc, y los tipos los pone `astro check`

Status: Accepted (2026-12-03)
Owner: desarrollador

## Contexto

El [#2] pide montar la puerta de calidad estática —lint y comprobación de
tipos— y dejar `pnpm check` como el único comando que haya que recordar. A
diferencia de casi todo lo demás de este repo, **no hay nada que extraer de la
referencia**: `pasito-web` no tiene linter, y su `@astrojs/check` está declarado
como dependencia pero ningún script lo invoca. Es un hueco, no una portación.

Un hueco así se puede tapar con lo de siempre —ESLint más plugins, Prettier— o
con el ecosistema que está sustituyendo a ambos por velocidad y por tener una
sola configuración. Astro 7 ya ha tomado parte de esa decisión por nosotros: su
`package.json` depende de **Vite 8 y Rolldown 1.3**, así que el empaquetador de
este repo ya es de esa familia aunque no se declare en ningún sitio.

Lo que condiciona el resto es un límite que hay que conocer antes de elegir, no
después: **ningún linter de JS lee la plantilla de un `.astro`**. Oxlint —igual
que ESLint sin plugins específicos— solo ve el bloque de script, el
*frontmatter* entre `---`. Y los comprobadores de tipos de propósito general
tampoco: un `.astro` no es un fichero que `tsc` ni su reescritura en Rust sepan
abrir.

## Decisión

**Las tres piezas de oxc que existen hoy —oxlint para el lint, oxfmt para el
formato, tsrs como motor de las reglas con tipos— y `astro check` como el
comprobador de tipos de verdad.** Cuatro comandos, uno que los encadena:

| Comando | Qué corre |
|---|---|
| `pnpm lint` | `oxlint` (configuración en `.oxlintrc.json`) |
| `pnpm format` / `pnpm format:check` | `oxfmt` (configuración en `.oxfmtrc.json`) |
| `pnpm typecheck` | `astro check --minimumFailingSeverity warning` |
| `pnpm check` | los tres anteriores **y** `pnpm build`, en ese orden |

Tres decisiones dentro de esa tabla que no son obvias:

**1. El comprobador de tipos es `astro check`, no tsrs.** `tsrs` es el puerto a
Rust de `tsc` y es mucho más rápido, pero **no ve el *frontmatter* de los
`.astro`** —comprobado: un `const n: number = "texto"` dentro de un `.astro`
le pasa por delante sin inmutarse, y `astro check` lo caza—. Y el *frontmatter*
es donde está casi toda la lógica de un sitio Astro. Un comprobador de tipos
que no mira la mayoría del código no es una puerta, es una sensación de puerta.

Así que tsrs se queda, pero en su sitio: es el motor de las reglas de oxlint
que necesitan tipos (`typeAware`), que sobre `.ts` y `.mjs` aportan lo que
`astro check` no da —`no-floating-promises` y compañía son reglas de lint, no
errores de tipos—.

Y no se le pide más que eso. Oxlint sabe además servir los diagnósticos del
compilador (`typeCheck`), pero eso sería la segunda copia de un trabajo hecho:
`astro check` **sí** typechequea los `.ts` y los `.mjs`, incluidos los de
`scripts/` que traerá el [#3] —comprobado—. Dos comprobadores sobre los mismos
ficheros no dan más cobertura, solo el mismo error impreso dos veces.

**2. El orden de `pnpm check` es por coste, no por importancia.** Lint y formato
tardan milisegundos; `astro check` ronda los dos segundos; el build, algo más.
Falla antes lo más barato.

**3. `oxfmt` necesita que se le pida los `.astro` explícitamente**
(`"astro": true`). Sin esa línea los ignora en silencio, y son casi todo el
código del repo. Es la única pieza de esta puerta que entra en la plantilla, y
entra a formatear, no a revisar.

## Consecuencias

### El reparto queda escrito, y con él el hueco

Qué cubre cada capa se mantiene en un solo sitio, y no es este: la tabla viva
está en [`AGENTS.md`](../../AGENTS.md#qué-revisa-cada-capa--y-qué-no-revisa-nadie),
porque le crecerá una fila cuando el [#3] añada `scripts/check.mjs`. Un ADR
registra una decisión con su fecha; no se edita cada vez que la realidad avanza.

Lo que sí es consecuencia de esta decisión, y hay que aceptar a ojos abiertos:
la última fila de esa tabla dice **nadie**. **Nada en esta puerta opina sobre el
marcado**: ni a11y, ni un `<img>` sin `alt`. Taparlo significa meter ESLint y
`eslint-plugin-astro` en un repo que quería vivir con una sola configuración de
lint, y eso es un ticket aparte con su propia decisión, no un añadido de
tapadillo aquí.

### Una dependencia en *prerelease*

`tsrs` va en `7.1.0-beta.tsrs9`, **fijada a la versión exacta** y no con
`^`: es una *prerelease* y su API de diagnósticos todavía puede moverse. Dos
cosas que conviene saber de ella:

- Si falta la dependencia, oxlint avisa por consola de que no encuentra el
  ejecutable y **sale con código 0**. O sea que la pata de tipos del lint puede
  desaparecer sin que la puerta se ponga roja: el peor modo de fallo que puede
  tener una puerta. Por eso `pnpm lint` es `tsrs --version && oxlint`. Ese
  `--version` es el guardia: imprime una línea y, si el binario de la plataforma
  no resolvió, corta la cadena con un error en vez de dejar pasar un verde
  incompleto.
- Lo que aporta hoy es modesto: en este esqueleto solo hay dos ficheros que no
  sean `.astro`. Crece con el [#3], que mete `scripts/check.mjs`.

Si molesta tener una *prerelease* en una plantilla, la salida es quitar
`"typeAware": true` de `.oxlintrc.json` y la dependencia: el resto de la puerta
no depende de ella.

### Lo que hereda cada web que nazca de aquí

Las categorías de oxlint que entran son `correctness`, `suspicious` y `perf`, y
las cuatro que no —`pedantic`, `style`, `restriction`, `nursery`— están fuera
con el motivo medido escrito en `.oxlintrc.json`, no por prudencia genérica.
Dos reglas llevan excepción documentada allí mismo. El criterio para abrir ese
fichero es el mismo que para cerrarlo: **nada en amarillo**
(`denyWarnings: true`), porque un aviso que no rompe se hereda, se ignora, y
enseña a ignorar el siguiente.

El markdown se queda fuera de `oxfmt` (`ignorePatterns`). No es dejadez: el
formateador alinea las tablas rellenando con espacios, y la documentación de
este repo está escrita a 80 columnas a mano.

### Deudas que esto deja abiertas

- **`pnpm check:release` es hoy idéntico a `pnpm check`.** La diferencia —exigir
  que todas las rutas de `NAV` existan en `dist/`— la introduce el [#3] con
  `scripts/check.mjs --release`. El script existe ya para que el [#6] pueda
  escribir el CI contra un nombre estable.
- **El [#6] tiene que instalar dependencias antes de la puerta**: oxlint, oxfmt
  y tsrs son binarios nativos y se resuelven por plataforma (`linux-x64-gnu` en
  el CI, `darwin-arm64` en local).

## Cuándo deja de valer

- **Cuando haya que cubrir el marcado** —a11y, un `<img>` sin `alt`—, que es la
  fila «nadie» de la tabla. Eso significa meter ESLint y `eslint-plugin-astro`
  en un repo que quería vivir con una sola configuración de lint: es un ticket
  con su propia decisión, no un añadido de tapadillo aquí.
- **Cuando oxc sepa leer el *frontmatter* de un `.astro`.** Es lo único que hoy
  obliga a tener dos comprobadores de tipos; si tsrs llega ahí, `astro check`
  pasa a ser el redundante y la puerta se simplifica.
- **Si la *prerelease* de `tsrs` rompe su API** o deja de publicar binarios para
  alguna plataforma. La salida está escrita y es barata: quitar
  `"typeAware": true` y la dependencia; el resto de la puerta no la necesita.
- **Y no deja de valer** porque oxlint no vea las plantillas. Eso no es un
  defecto que se arregle esperando: es el límite conocido con el que se eligió,
  y está declarado en la tabla de `AGENTS.md`.

## Desbloquea

- [#3] — se engancha a `pnpm check` y `pnpm check:release`, que ya existen.
- [#6] — el CI corre `pnpm check:release`, un solo comando.

## Verificación

Comprobado sembrando un error de cada clase y corriendo las cuatro patas por
separado (`·` pasa, `X` falla):

| Error sembrado | lint | fmt | tipos | build |
|---|---|---|---|---|
| (limpio) | · | · | · | · |
| `debugger` en el *frontmatter* | **X** | · | · | · |
| error de tipos en un `.astro` | · | · | **X** | · |
| error de tipos en un `.ts` | · | · | **X** | · |
| `<div>` sin cerrar | · | **X** | **X** | **X** |
| `throw` en el *frontmatter* | · | · | · | **X** |
| sangrado desastroso | · | **X** | · | · |
| `import` de un fichero inexistente | · | · | **X** | · |
| nombre que el módulo no exporta | · | · | **X** | · |

Las dos filas que más dicen son las que no están en la columna que uno
esperaría: el `import` roto lo caza el **typecheck**, no el lint —`import/no-unresolved`
no entra con estas categorías—, y el `<div>` sin cerrar lo cazan tres capas a la
vez, una de ellas el propio compilador de Astro 7.

El detalle de cómo se midió cada cosa está en
[`docs/contexto/puerta-estatica.md`](../contexto/puerta-estatica.md).

[#2]: https://github.com/agualis/portfolio-template/issues/2
[#3]: https://github.com/agualis/portfolio-template/issues/3
[#6]: https://github.com/agualis/portfolio-template/issues/6
