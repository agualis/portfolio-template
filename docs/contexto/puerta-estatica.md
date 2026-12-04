# La puerta estática: lo que se midió al montarla

La decisión está en
[ADR-0002](../adr/0002-puerta-estatica-sobre-oxc.md). Aquí quedan las
comprobaciones, que son lo que no se deduce leyendo la configuración.

### El empaquetador ya era de la familia

Antes de añadir nada conviene mirar qué hay: `astro@7.4.14` depende de **Vite
8.4** y **Rolldown 1.3** (`node -e "require('astro/package.json').dependencies"`).
O sea que la mitad del stack de oxc/VoidZero —la de compilar— ya estaba dentro
del framework, y lo único que faltaba era la de revisar. No se añadió Vitest:
entonces este repo no tenía ni un test, y un ejecutor de tests sin tests es
exactamente la clase de configuración con aspecto de activa que este fichero
persigue. Cuando los tuvo —el #39— tampoco se añadió, y el porqué está más
abajo, en [«Las pruebas van con `node:test`»](#las-pruebas-van-con-nodetest-y-delante-del-build-39).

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
—exactamente lo que avisa [«Por qué `compressHTML: true`»](esqueleto.md#por-qué-compresshtml-true-y-no-el-jsx-de-serie)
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


### Las pruebas van con `node:test`, y delante del build (#39)

El #39 puso a `scripts/check.mjs` quien lo vigile, y eso añadió un quinto paso a
la cadena. Tres decisiones, con lo que se midió de cada una.

**El ejecutor es `node --test`, que viene en el Node del repo.** Cero
dependencias y cero configuración, que es exactamente el criterio con el que se
eligió el resto de la puerta
([ADR-0002](../adr/0002-puerta-estatica-sobre-oxc.md)): determinista y barata, y
heredable por cada web que nazca de aquí sin que nadie tenga que entender un
runner. Lo que aporta uno de terceros —observación continua, dobles, capturas,
cobertura— no lo necesita un arnés que escribe cuatro ficheros en un directorio
temporal y lee dos listas; traerlo habría que justificarlo, y no hubo con qué.

**El paso va en `check:previo`, entre `typecheck` y `build`.** Las dos cosas se
eligieron, y cada una tiene su motivo:

- *En `check:previo`* y no en `pnpm check`, por lo que ese script existe: así la
  puerta de regresión y la de publicación no pueden divergir al editar una sola.
- *Delante del build* porque las pruebas **no necesitan `dist/`** —se montan el
  suyo en un temporal—, así que ponerlas antes hace que un `check.mjs` roto se
  note en los 0,2 s que tardan en vez de después de construir el sitio. La
  contrapartida, por si algún día estorba: con el build roto las pruebas corren
  igual, y eso cuesta esos 0,2 s.

Comprobado que la puerta se pone roja de verdad, que es la mitad que suele
faltar: sembrado un cambio en un mensaje de `check.mjs`, `pnpm check` sale con 1
en el paso de pruebas y **el build no llega a correr**.

**Dos detalles que muerden al escribir el script y el fichero de pruebas:**

- El patrón va entrecomillado (`node --test "scripts/**/*.test.mjs"`) y lo
  expande Node, no el shell. Un directorio a secas **no** vale: `node --test
  scripts/` intenta cargar `scripts` como fichero de prueba y para con
  `Cannot find module …/scripts` —medido en Node 24.13.0—, porque en esta
  versión los argumentos posicionales son patrones y no raíces que recorrer.
- Cada `test()` lleva un `void` delante. `test()` devuelve una promesa que
  espera el propio ejecutor, y la regla con tipos `no-floating-promises` la marca
  como promesa sin atender. Se silencia caso por caso, con el `void` que la
  regla misma propone, en vez de apagarla para los ficheros de prueba: ahí un
  `await` olvidado delante de un ayudante asíncrono es un bug de los de verdad,
  y apagar la regla dejaría de cazarlo.

Lo que no está aquí es cómo son las pruebas por dentro —el seam que hubo que
abrir, el arnés y lo que deliberadamente no cubren—: eso va con la pieza, en
[`chequeo-dist.md`](chequeo-dist.md).

Una nota sobre ADR-0002, por si alguien compara: su tabla dice que `pnpm check`
son «los tres anteriores **y** `pnpm build`», que es lo que se decidió entonces
y sigue siendo cierto de las piezas que el ADR elige. La cadena viva son
`package.json` y la tabla de puertas de AGENTS.md; un ADR posterior revisa a
otro, no se reescribe.

### `pnpm check` en local no es `pnpm check` en el CI: los tipos generados

El orden de `check:previo` es `lint && format:check && typecheck && test &&
build`, y de
ahí sale un punto ciego que **solo aparece en el CI**: el `lint` corre antes del
`build`, y hay tipos globales que **los genera el build**.

Le pasó al #10. `src/imagen-og.ts` usaba `ImageMetadata`, que Astro declara en
`.astro/types.d.ts`. En local la puerta salió verde las veinte veces, porque ese
directorio ya estaba de un build anterior. En el CI, con el árbol recién
clonado, oxlint paró con:

```
src/imagen-og.ts: 'ImageMetadata' is an 'error' type that acts as 'any' and
overrides all other types in this union type.
```

Dos cosas que aprender de esto, en orden de utilidad:

- **La regla para escribir código**: en los `.ts` y `.mjs`, los tipos de Astro
  se **importan** (`import type { ImageMetadata } from "astro"`) en vez de
  tomarlos del global. El global es legítimo dentro de un `.astro` —a esos los
  comprueba `astro check`, que sincroniza por su cuenta— pero en un `.ts` que
  lee oxlint antes del build no existe todavía.
- **Cómo reproducir un fallo del CI en local**: aparta los tipos generados y
  vuelve a pasar la puerta. Es la única forma de que el árbol local se parezca
  al del CI.

  ```sh
  mv .astro /tmp/astro-generado && pnpm check
  ```

Reordenar `check:previo` para construir antes de lintar sería la otra salida, y
no se tomó: pondría el paso más lento delante de los tres más rápidos, y lo que
se gana es tapar un caso que la regla de arriba ya cubre.
