# CONTEXT.md

Memoria técnica del repo: lo que se averiguó trabajando y que no se deduce
leyendo el código. Si algo de aquí se convierte en una decisión estructural, su
sitio es un ADR bajo [`docs/adr/`](docs/adr/) y aquí queda solo el enlace, para
no mantener dos copias del mismo porqué. El resto de ADRs semilla —las
decisiones que la plantilla ya trae tomadas— los escribe el issue #12.

---

## Astro: de la referencia (5.18.2) a la plantilla (7.4.14)

`pasito-web` va en **Astro 5.18.2** y esta plantilla nace en **7.4.14**. Son dos
*majors* de diferencia, así que **lo que se extrae de pasito se adapta, no se
copia literal**. Verificado contra las guías oficiales de
[v6](https://docs.astro.build/en/guides/upgrade-to/v6/) y
[v7](https://docs.astro.build/en/guides/upgrade-to/v7/) y, donde se indica,
reproducido a mano en este repo.

### Lo que ya está resuelto en el esqueleto

| Cambio | Cómo queda aquí |
|---|---|
| **Suelo de Node**: la guía de v6 pide ≥22.12.0; el `engines` de `astro@7.4.14` publicado en npm lo sube a **`>=22.23.4`** (comprobado con `npm view astro@latest engines`, que es la única fuente que lo dice con exactitud: las guías de actualización no citan el suelo de 7) | `.nvmrc` fija el *major* `24` y `engines.node` declara `>=22.23.4`. El techo no lo pone Astro, que no tiene: lo pone Cloudflare. Ver [«Por qué Node 24»](#por-qué-node-24-y-no-la-lts-del-día). **Restricción para el #6**: el CI tiene que leer `.nvmrc` en vez de repetir el número a mano, porque son dos sitios editables por separado y hoy nada impide que divergan. Mientras el #6 no exista, la coherencia es una intención escrita aquí, no algo que el repo garantice. |
| **`compressHTML` pasa de `true` a `'jsx'`** | Fijado explícitamente en `true`. Ver más abajo: es la única decisión en la que nos salimos del valor por defecto del framework. |
| **`image.responsiveStyles`** — había que comprobar si seguía existiendo en 7 o se había vuelto el comportamiento por defecto | **Sigue existiendo y sigue viniendo en `false`.** Lo que cambió en v6 es *cómo* se emiten esos estilos (antes se calculaban en runtime y se inyectaban en un atributo `style`; ahora se generan en un módulo virtual en tiempo de compilación), no la opción. Se mantiene encendida, **y acompañada de `image.layout`**: ver más abajo, porque sola no hace nada. |

### Lo que muerde cuando se porten los tickets siguientes

- **Zod sale de `astro/zod`**, no de `astro:content` ni de `astro:schema`: v6 los
  deprecó. Astro 7 trae **Zod 4**. Afecta a cualquier web que defina colecciones
  (la plantilla no trae ninguna, a propósito).
- **Desaparecidos en v6**: `Astro.glob()`, `emitESMImage()`,
  `<ViewTransitions />` y las colecciones de contenido *legacy*.
- **El servicio de imágenes ya no amplía** nunca, y recorta por defecto sin
  necesidad de `fit`.
- **Endpoints con extensión en el nombre** se sirven **solo sin barra final**, y
  eso es así *independientemente* de `trailingSlash`. Con
  `trailingSlash: "always"` en el resto del sitio queda una excepción que hay que
  tener presente en el SEO (#10) y en la normalización de rutas del chequeo (#3):
  `/robots.txt` no lleva `/` al final y **no es un fallo**. Afecta también a los
  ficheros que emite `@astrojs/sitemap` (`sitemap-index.xml` y `sitemap-0.xml`,
  no `sitemap.xml`), por si el chequeo acaba comprobándolos.
- **Compilador en Rust** por defecto en 7, más estricto: una etiqueta sin cerrar
  es error y el anidamiento inválido ya no se autocorrige. Al portar plantillas
  de pasito, lo que allí pasaba en silencio aquí rompe el build. Es una mejora:
  rompe en CI en vez de en producción.
- **Markdown por defecto es Sätteri**, no remark/rehype, y
  `@astrojs/markdown-remark` **ya no se instala solo**. Para usar plugins de
  remark/rehype hay que instalarlo e indicar `markdown: { processor: unified() }`.
  Las opciones `markdown.remarkPlugins` y `markdown.rehypePlugins` siguen
  funcionando y ahora exigen también ese paquete, pero **están marcadas como
  deprecadas** en los tipos de la propia 7.4.14 («will be removed in a future
  major version. Pass plugins to the configured `markdown.processor` instead»).
  O sea: si una web necesita plugins, la vía es `markdown.processor`, no esas dos
  opciones, aunque los ejemplos que se encuentren por ahí usen las viejas.
- **`src/fetch.ts` es un nombre reservado** en 7 (el enrutado avanzado viene
  activado). No crear ese fichero.
- **`@astrojs/db` ya no existe** y por debajo va **Vite 8**.

---

## Por qué `compressHTML: true` y no el `'jsx'` de serie

Astro 7 cambió el valor por defecto a `'jsx'`, que aplica las reglas de espacios
en blanco de JSX. Reproducido en este repo con una página de prueba, mismo
fuente, solo cambiando la opción:

```astro
<p>
  <em>uno</em>
  <em>dos</em>
</p>
```

| `compressHTML` | Sale |
|---|---|
| `'jsx'` (por defecto en 7) | `<p><em>uno</em><em>dos</em></p>` → **«unodos»** |
| `true` (lo que usamos) | `<p> <em>uno</em> <em>dos</em> </p>` → «uno dos» |

`'jsx'` solo conserva el espacio si los dos elementos están en la **misma
línea**; si el separador es un salto de línea, se lo come. En prosa castellana
con enlaces y negritas, el formateador parte esas líneas por su cuenta, así que
el fallo se introduce solo, sin que nadie lo escriba.

Lo decisivo es el modo de fallar: **no rompe el build**. Sale como un error
visual que alguien tiene que cazar leyendo la página, y en una plantilla pensada
para que la use gente que no ha leído este fichero, eso es una trampa. `true`
comprime sin pérdida y el precio es no poder usar las reglas de JSX, que aquí no
hacen falta. La alternativa — dejar `'jsx'` y sembrar `{" "}` a mano — exige
acordarse en cada párrafo.

Si alguna web que nazca de aquí quiere el comportamiento de JSX, es un cambio de
una línea en `astro.config.mjs`.

---

## Por qué Node 24 y no la LTS del día

El criterio es «lo más actual que soporten todos los sitios», y los sitios son
tres: Astro, GitHub Actions y Cloudflare. **El que manda es Cloudflare**, y no
va por donde va Node.

A fecha de esta nota (diciembre de 2026), la LTS activa de Node es la **26**
(Lithium, v26.14.0). Pero la imagen de compilación de Workers Builds
[dice](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/):

> The build image preinstalls Node.js 22.23.4 and 24.22.1.

Su valor por defecto es **24.22.1** y **no menciona ninguna versión por encima
de 24**. Honra `.nvmrc`, `.node-version` y `NODE_VERSION`, pero la página **no
dice qué pasa si pides una versión que no viene preinstalada**: ni que se baje
al vuelo ni que falle. Así que con `.nvmrc: 26` el despliegue entra en terreno
no documentado, y eso en la pieza que publica la web es un riesgo que no paga
la pena por un *major*.

Y hay una razón para no esperar que eso cambie pronto: Cloudflare avisa de que
los saltos de *major* van «to the next stable long-term support (LTS) version
with 3 months' notice». Es decir, **Cloudflare va una LTS por detrás a
propósito**. La plantilla hace lo mismo y por el mismo motivo.

Coincidencia que conviene saber: las dos versiones que Cloudflare preinstala
—22.23.4 y 24.22.1— **satisfacen las dos el `engines` del proyecto**, porque el
suelo de Astro es exactamente `>=22.23.4`. La 22 está justo en la raya: un
parche menos y no serviría. De ahí el reparto, que no es redundancia:

- **`.nvmrc` = `24`** → la versión en la que se desarrolla, se compila en CI y
  se despliega. Una sola, la misma en los tres sitios.
- **`engines.node` = `>=22.23.4`** → el mínimo que de verdad funciona. No es el
  número que usamos, es la frontera por debajo de la cual el build rompe.

**Cuándo revisar esto**: cuando Cloudflare anuncie en su *changelog* el salto a
la siguiente LTS. Entonces se sube `.nvmrc` y nada más, porque `engines` solo
cambia si Astro sube su suelo.

Otro dato de la misma página que muerde al #5 y al #6: la imagen trae **pnpm
9.10.0** por defecto, y este repo va en 10.28.1. Lo que gana es el campo
`packageManager` de `package.json` (Corepack lo mira antes que a la imagen), así
que ese campo no es decorativo: es lo que evita que Cloudflare compile con un
pnpm distinto del local.

---

## `image.responsiveStyles` no hace nada sin `image.layout`

Pasito lleva `image: { responsiveStyles: true }` y nada más. Al verificar la
opción en 7 salió la letra pequeña, en los tipos de la propia Astro
(`astro/dist/types/public/config.d.ts`):

> This option is only used when `layout` is set to `constrained`, `full-width`,
> or `fixed` using the configuration or the `layout` prop on the image
> component.

Sin `layout` —ni en la configuración ni en la prop de cada `<Image />`— la
opción está **inerte**. Es decir: el ajuste que se extrajo de la referencia
porque «optimiza las imágenes» no estaba optimizando nada por sí solo allí
tampoco. Es el peor tipo de configuración: la que parece activa y no lo está, y
que nadie revisa porque ya está puesta.

Aquí las dos van juntas, con `layout: "constrained"`: la imagen se adapta a su
hueco manteniendo la proporción, sin pasar de su tamaño original. Es el valor
que corresponde a un sitio de escaparate y es el que evita el problema real,
servir imágenes enormes a pantallas pequeñas. Se puede sobrescribir imagen a
imagen con la prop `layout`.

Dos notas para después: `image.objectFit` también exige `layout`, y la web que
estrene la plantilla (#11) es la primera que tendrá imágenes de verdad con las
que comprobar que esto se ve como se espera. Hasta entonces, la decisión está
verificada en la documentación pero no a ojo.

---

## `trailingSlash: "always"` + `build.format: "directory"`

→ **[ADR-0001](docs/adr/0001-una-forma-canonica-por-url.md)**, que es donde vive
esta decisión y el único sitio donde se razona.

El resumen, para no tener que abrirlo: no son dos ajustes independientes, es
**una** decisión, y de ella cuelgan la normalización de rutas del chequeo (#3) y
el `html_handling` de Cloudflare (#5). Si se cambia una de las dos opciones, hay
que revisar las tres.

---

## `config.ts`: tres sitios donde la referencia duplicaba un dato

La convención «ningún dato del sitio dos veces» (AGENTS.md) se aplicó al portar
`src/config.ts`, y al hacerlo salieron tres copias que en la referencia pasan
desapercibidas porque los dos valores coinciden. Quedan anotadas para que no se
«arreglen» de vuelta:

- **El teléfono estaba dos veces**, como `telefono` («692 622 220») y
  `telefonoLink` («+34692622220»): el mismo número en dos formatos. Aquí vive
  solo en `telefono`, y el enlace lo compone `hrefTelefono()` quitando lo que no
  es dígito y poniendo delante `prefijoPais` (España por defecto). El modo de
  fallar de la versión duplicada es el malo: se actualiza uno y no el otro, y el
  botón de llamar marca el número viejo durante meses sin que nada falle.
- **La ciudad estaba dos veces**, en `SITE.ciudad` y en `CONTACTO.ciudad`. Se
  queda en `SITE.ciudad` y de ahí la leen el `address` del pie y el `areaServed`
  del JSON-LD (#10). `CONTACTO` guarda solo lo que es propio de la dirección
  postal, calle y CP.
- **Las rutas legales estaban escritas en el pie**, no en la configuración. Van
  en `RUTAS_EXTRA`, que es a la vez la franja secundaria del pie y la lista de
  rutas fuera de `NAV` que #3 cuenta para la cobertura.

Y una decisión que no es de duplicación sino de **modo de fallar**: los campos
opcionales de `CONTACTO` se entregan **comentados**, no con un valor de ejemplo.
Un marcador que se olvida de borrar acaba publicado —«Calle Falsa 123» en una
web real—, y uno comentado simplemente no existe. Esto también hace que el
estado por defecto del repo sea el caso que el #4 pedía comprobar: el sitio
construye con `CONTACTO` reducido a solo `email`.

## La cabecera de la plantilla no lleva JavaScript

La de la referencia trae hamburguesa, submenús al hover, cierre con Escape y
clic fuera: unas 70 líneas de script y un *breakpoint* en 1160px **calculado a
mano para seis enlaces y un botón** concretos. Nada de eso se puede portar a una
plantilla, que no sabe cuántos enlaces va a tener: el mismo corte con nueve
enlaces deja la fila partida y con tres desperdicia el ancho.

Aquí la navegación es una lista anidada que se reparte en varias líneas cuando
no cabe (`flex-wrap`), con los hijos sangrados y siempre visibles. Funciona con
teclado, con lector de pantalla y sin JS, y se comporta igual con tres enlaces
que con doce. La primera web que necesite un menú plegable lo añade cuando ya
conoce su menú de verdad, que es cuando ese *breakpoint* se puede calcular.

## El layout no pone `og:image` por defecto

La referencia usa su ilustración de portada como imagen de respaldo al
compartir. La plantilla no trae imágenes, y un `og:image` apuntando a un fichero
que no existe es **peor** que no ponerlo: las redes sociales pintan un hueco
roto en vez de ignorar la etiqueta. Sin la prop `imagen`, `BaseLayout` no emite
ni `og:image` ni `twitter:card`. Quien estrene la plantilla (#11) es quien tiene
una imagen de verdad que poner, y el #10 quien decide si se genera por defecto.

---

## La puerta estática: lo que se midió al montarla

La decisión está en
[ADR-0002](docs/adr/0002-puerta-estatica-sobre-oxc.md). Aquí quedan las
comprobaciones, que son lo que no se deduce leyendo la configuración.

### El empaquetador ya era de la familia

Antes de añadir nada conviene mirar qué hay: `astro@7.4.14` depende de **Vite
8.4** y **Rolldown 1.3** (`node -e "require('astro/package.json').dependencies"`).
O sea que la mitad del stack de oxc/VoidZero —la de compilar— ya estaba dentro
del framework, y lo único que faltaba era la de revisar. No se añade Vitest:
este repo no tiene ni un test, y un ejecutor de tests sin tests es exactamente
la clase de configuración con aspecto de activa que este fichero persigue.

### `tsrs` no ve el *frontmatter* de los `.astro`

Es el dato que decidió quién comprueba los tipos. Sembrado el mismo error en dos
sitios, con `tsrs@7.1.0-beta.tsrs9`:

| Dónde está `const n: number = "texto"` | `tsrs --noEmit` | `astro check` |
|---|---|---|
| en `src/config.ts` | `error TS2322` | `1 error` |
| en el *frontmatter* de `index.astro` | **sin salida, exit 0** | `1 error` |

La razón es prosaica: un `.astro` no es una extensión que `tsc` —ni su puerto a
Rust— sepa abrir, y `tsconfig.json` lo incluye en `**/*` sin que eso cambie
nada. Quien los lee es el servidor de lenguaje de Astro, que es lo que hay
dentro de `@astrojs/check`.

Dos efectos secundarios que conviene tener fichados:

- Las reglas con tipos de oxlint (`"typeAware": true`) heredan el mismo límite:
  cazan `no-floating-promises` en un `.ts`, y en un `.astro` no cazan nada.
- Si falta la dependencia `tsrs`, oxlint imprime *«Failed to find type-aware
  linter executable»* y **sale con 0**. Verificado en un proyecto limpio con
  solo oxlint instalado. Es el peor modo de fallo posible —dejar de comprobar
  sin ponerse rojo—, y es la razón de que la versión vaya fijada exacta.

### `oxfmt` ignora los `.astro` en silencio si no se le pide

`oxfmt --check` sobre un `.astro` responde *«Expected at least one target file.
All matched files may have been excluded by ignore rules»*, que suena a problema
de `.gitignore` y no lo es: el soporte existe pero es opt-in. Con `"astro":
true` en `.oxfmtrc.json` pasa a formatear el *frontmatter* y la plantilla —de 8
ficheros a 13—. Sin esa línea la plantilla queda sin formatear y nada avisa.

En la misma familia de sorpresas: `oxfmt` sí formatea markdown, JSON y CSS, y
reordena las claves de `package.json` al orden convencional de npm
(`sortPackageJson`, encendido por defecto). Ese reordenamiento es el único
cambio que hizo en `package.json` al adoptarlo.

### Las categorías de oxlint se eligieron probándolas

`oxlint -A all -D <categoría>` sobre el esqueleto, una por una. `correctness` y
`suspicious` salieron limpias; `perf` sacó un falso positivo; las otras tres
chocan con decisiones deliberadas del repo (`sort-keys` contra el orden
semántico de `config.ts`, `no-undefined` contra el `return undefined`
documentado de `hrefTelefono()`, y el `no-undef` de `nursery` contra los
globales de Astro, que no conoce). El motivo de cada exclusión está en
`.oxlintrc.json`, junto a la exclusión.

Lo que **no** cubre el lint, aunque el nombre del plugin lo sugiera: una ruta de
`import` que no existe y un nombre que el módulo no exporta.
`import/no-unresolved` e `import/named` no entran con estas categorías, así que
esos dos casos los caza el typecheck. Comprobado sembrando los dos.

### `astro check` se corre con `--minimumFailingSeverity warning`

Por defecto solo falla con errores, y deja pasar los avisos. Se baja el umbral a
`warning` por la misma razón que `denyWarnings` en oxlint: lo que no merezca
romper la puerta se apaga con su motivo escrito, no se deja en amarillo. Los
*hints* del servidor de lenguaje siguen mostrándose sin romper, porque son
sugerencias, no problemas.

### Formatear la plantilla no cambió la página, y eso no fue suerte

Adoptar `oxfmt` reescribió los cinco ficheros del esqueleto, incluido el
marcado: parte líneas largas y mete saltos dentro de los nodos de texto
—exactamente lo que avisa [«Por qué `compressHTML: true`»](#por-qué-compresshtml-true-y-no-el-jsx-de-serie)
que hace un formateador por su cuenta—.

Comprobado construyendo `dist/index.html` antes y después del formateo: el HTML
difiere en **4 bytes**, dos espacios al principio y al final de dos nodos de
texto (`<a class="sr-only">` y el `<p>` del copyright). Colapsando los espacios
como hace el navegador, los dos documentos son idénticos; no hay ningún `<pre>`
en el sitio al que esos espacios le importen.

Si este repo fuera en el `compressHTML: 'jsx'` que Astro 7 trae de serie, el
mismo formateo se habría comido los espacios entre elementos *inline*
adyacentes, y el fallo —visual, silencioso, sin romper el build— lo habría
introducido la herramienta de formato. Es la primera vez que esa decisión del
esqueleto paga.

### `astro check` llega más lejos de lo que parece: también a los `.mjs`

Al montar la puerta surgió la duda de quién comprueba los tipos de
`astro.config.mjs` y de los futuros `scripts/*.mjs` del #3, que no son parte del
sitio. Respuesta medida con un `scripts/prueba.mjs` con `// @ts-check` y un
argumento del tipo equivocado: **lo cazan los tres** —`astro check` (que pasó de
8 a 9 ficheros y lo reportó como `ts(2345)`), `tsrs --noEmit` y oxlint con
`typeCheck`—.

Por eso `typeCheck` se queda apagado en `.oxlintrc.json`: no cubre nada que
`astro check` no cubra ya, y encender los dos solo imprime el mismo error en dos
salidas. La redundancia que sí se mantiene es el guardia `tsrs --version` al
principio de `pnpm lint`, que no comprueba código: comprueba que el motor de las
reglas con tipos existe, porque sin él oxlint sigue saliendo con 0.

Un detalle de `astro.config.mjs` que conviene no confundir: ahí `astro check`
falla aunque el error sea de tipos, pero **no como diagnóstico, sino al
evaluarlo** —carga el config para arrancar—. Un fallo en ese fichero rompe la
puerta por tres sitios a la vez, y el mensaje que sale no es el del
comprobador.

---

## El chequeo sobre `dist/`: lo que se decidió al portarlo

La pieza se extrajo de `scripts/check.mjs` de la referencia, que es de donde
viene la idea de las dos puertas. Lo que no se puede portar es lo que allí es
suyo, y cada caso se resolvió de una forma distinta.

### `config.ts` se importa de verdad; la regex se cayó entera

La referencia lee las rutas de `NAV` con una expresión regular sobre el **texto**
de `config.ts` —una regex que busca `href:` seguido de una ruta entre comillas,
de los tres tipos—. Funciona, y es frágil por la razón obvia: depende de cómo
esté formateado el fichero. En una plantilla eso lo
hereda cada web, y `oxfmt` reescribe `config.ts` cada vez que alguien corre
`pnpm format`.

Medido antes de decidir, con el Node de `.nvmrc` (v24.13.0) y sin ninguna
bandera:

```sh
node -e 'import("./src/config.ts").then(m => console.log(m.NAV))'
# [ { texto: 'Inicio', href: '/' } ]
```

Sale el objeto, sin aviso de experimental y sin flags: el *type stripping* viene
activado de serie desde 22.18 y en 24 ya no imprime `ExperimentalWarning`. Así
que el script hace un `import` estático normal y la regex **no se queda como
plan B**: un segundo camino que casi nunca corre es un camino que nadie prueba,
y el fallback silencioso es precisamente lo que este fichero persigue en otros
sitios (`image.responsiveStyles`).

Eso impone una condición real sobre `config.ts` —solo sintaxis «borrable»—, y
**la condición se mantiene en la cabecera del script**, que es donde la va a
leer quien la incumpla. Aquí solo la medición que la respalda: sembrando un
`enum` en `config.ts`, Node para con `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` y la
línea exacta. Es un modo de fallar perfectamente aceptable —ruidoso e
inmediato—, y es la razón de que la condición no necesite ninguna comprobación
propia.

### Del typo de un dominio concreto a una regla sin nombres propios

La referencia comprobaba un typo heredado **suyo** —su dominio escrito sin una
sílaba— con un `test()` sobre el texto de `config.ts`. Eso no se generaliza
buscando otra cadena: se generaliza cambiando la pregunta. La versión de aquí no
sabe cuál es el dominio correcto; sabe cuál dice `SITE_URL` que es, y comprueba
que **el HTML construido concuerde**. El mismo mecanismo caza tres accidentes
que son el mismo con otra cara:

| Lo que aparece en `dist/` | Cómo se detecta |
|---|---|
| `https://ejmplo.com/` | distancia de edición ≤ 2 respecto al host de `SITE_URL` |
| `https://staging.ejemplo.com/` | es subdominio del nuestro (o nosotros suyo) |
| `https://algo.pages.dev/` | sufijo de previsualización del stack |
| `http://localhost:4321/` | host de desarrollo, o puerto explícito en una URL nuestra |

Lo que la regla **no** hace es prohibir los hosts ajenos: un enlace a
`instagram.com` está a distancia 10 y pasa sin decir nada, que es lo que tiene
que pasar en una web con enlaces a redes.

Y de ahí sale la desviación que conviene tener fichada, porque el issue #3 pedía
literalmente que *«ninguna URL absoluta del HTML apunte a un host distinto de
`SITE_URL`»* y **eso no es lo que está implementado**: tal cual, la regla
rompería el primer enlace a Instagram. Lo implementado es más estrecho —solo los
hosts que *deberían* ser el nuestro—, con el agujero que se sigue: un dominio de
pruebas con nombre propio (`otro-nombre.net`) pasa. Los límites están en la
cabecera del script, bajo «Lo que este chequeo NO puede ver», que es donde los
va a leer quien dependa de ellos; no se repiten aquí.

Un caso legítimo que la heurística marca igual —un subdominio propio alojado en
otra parte— es el motivo de que exista `HOSTS_EXTERNOS_PERMITIDOS`, y de que
esté al principio del script y no en un fichero de configuración aparte: una
excepción tiene que costar escribir el motivo al lado.

### Dos comprobaciones que el issue no pidió

Están porque son la forma **no heurística** de la misma regla, y se ganaron el
sitio al probarlas: `canonical` y `og:url` no son enlaces, son la página
declarando su propia dirección, así que ahí un host ajeno nunca es legítimo y la
comprobación no necesita umbral ni lista de permitidos. Lo mismo con los `<loc>`
del sitemap. Al sembrar un `canonical` a `otrodominio.net` —distancia 10, nombre
propio— resultó ser el **único** de los chequeos que lo caza: es justo el agujero
que la heurística de hosts deja abierto, y es donde sale más caro, porque un
canonical a otro dominio le dice a Google que indexe el otro.

### Las rutas legales y el mapa de 301 salieron del script

Dos cosas que la referencia lleva cableadas y aquí no:

- Sus tres rutas legales, que vivían en una constante del propio script
  (`PLANNED_EXTRA`) porque no están en `NAV`. Ahora son `RUTAS_EXTRA` en
  `config.ts` (#4), y el script no distingue: suma las dos listas y ya.
- La cobertura del mapa de 301 contra el inventario de su dominio antiguo. Es
  andamiaje de **su** migración, no de una plantilla. Una versión genérica
  —«todo destino de `public/_redirects` resuelve en `dist/`»— tiene sentido,
  pero ese fichero lo trae el #5: escribirla ahora sería un chequeo que se salta
  solo por falta de fichero, o sea, inerte.

Y una simplificación que salió al probarlo: la referencia reporta dos veces una
ruta declarada y sin construir —una por cobertura y otra por «enlazada pero sin
construir»— porque su cobertura solo recorría `NAV` y los legales se le
escapaban. Aquí la cobertura recorre `NAV` **y** `RUTAS_EXTRA`, así que la
segunda rama no añadía ni un caso: solo triplicaba la salida. Está quitada.

### No hay tests, y es la misma decisión de ADR-0002

Cada comprobación del script se verificó a mano sembrando su fallo sobre
`dist/`: enlace interno roto, ruta declarada sin construir (en los dos modos),
los cuatro hosts de la tabla de arriba, puerto explícito, `canonical` ajeno,
sitemap ausente, `dist/` ausente, `SITE_URL` sin esquema, la válvula de
permitidos, y un `data-href` que **no** debe contar como enlace. No se añadió
Vitest por lo que ya dice la sección del empaquetador:
este repo no tiene ni un test, y traer un ejecutor para estrenarlo con uno es la
clase de configuración con aspecto de activa que este fichero persigue. Cuando
el repo tenga una razón para tener tests, estos son los primeros candidatos.

---

## Cloudflare: lo que se midió al montar el despliegue

La decisión —**Workers static assets y no Pages**— es estructural y su sitio es
el ADR de hosting que escribe el #12; el resumen vive en la cabecera de
[`wrangler.jsonc`](wrangler.jsonc), junto a la config que describe. Aquí quedan
las comprobaciones, y sobre todo **qué está documentado y qué no**: tres de las
afirmaciones que sostienen esta config se escribieron primero de memoria, y al
contrastarlas contra los docs una no se sostuvo.

### `wrangler` 4.x acepta la config sin decir nada… y no mira `_redirects`

Verificado con `wrangler@4.170.0` y `wrangler deploy --dry-run` (no necesita
credenciales): lee `wrangler.jsonc`, resuelve `assets.directory`, reporta
*«Read 6 files from the assets directory»* y sale sin un solo aviso. Ni
`html_handling` ni `not_found_handling` le parecen raros, y no echa de menos un
`main`: un proyecto de solo assets es un caso soportado, no un apaño.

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
regla del delimitador no debería, y así está escrito en `_headers`. No se ha
reproducido en vivo: haría falta un despliegue real y un `curl`, que es trabajo
del #6.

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
en ningún fichero y por eso se documenta en el ADR (#12).

### El cutover de dominio: lo que no se toca

Vale para cualquier migración y no cabe en un fichero de redirecciones, que es
de donde se movió: **no se tocan los MX ni los nameservers** si el correo lo
gestiona otro proveedor. Se reapunta solo el registro del host (un CNAME al de
Workers). Mover los nameservers a Cloudflare «para tenerlo todo junto» es la
forma habitual de tirar el correo del cliente el día del cutover, y es
exactamente lo que pasito evitó dejándolos en dinahosting.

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
slot `head` de `BaseLayout`, que es su primer uso real en el repo. Su texto es
contenido, así que el #10 puede querer revisarlo.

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
