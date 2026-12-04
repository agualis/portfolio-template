# El chequeo sobre `dist/`: lo que se decidió al portarlo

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

### La única comprobación que lee el texto y no el marcado (#25)

Todo lo demás de este script mira atributos y etiquetas. El espaciado de la
puntuación mira **el texto que se ve**, y eso le impone un extractor propio: se
quitan los comentarios, los `<script>` y los `<style>`, se borran las etiquetas
con sus atributos, se deshace `&nbsp;` y se colapsan los blancos como los
colapsa el navegador. El defecto que persigue lo cuenta
[`legales.md`](legales.md): en Astro el salto de línea entre una etiqueta y lo
que sigue se emite como espacio de verdad, así que `</a>` y una coma en la línea
siguiente publican `hola@ejemplo.com ,`.

**Colapsar los blancos es la pieza que hace que esto funcione**, y es justo lo
que las recetas manuales que había antes no hacían: su regex era `.{40}\s[,.;:]`
sobre el HTML crudo, y `.` no casa saltos de línea — o sea, no podía ver el
único carácter del que va el defecto. Comprobado en los dos sentidos: con el
defecto presente delante de un `EnlaceExterno`, la receta vieja daba 0 avisos.

Cuatro decisiones que se tomaron al implementarlo:

- **Va en regresión, no solo en `--release`.** Es un fallo de publicación, sí,
  pero es determinista y cuesta nada: ya se estaba recorriendo cada página.
  Dejarlo para la puerta de publicación sería enterarse del defecto cuando ya no
  se puede arreglar sin otro despliegue.
- **El texto `sr-only` se quita**, y eso no es cosmética. Medido en los dos
  sentidos: el caso real de `EnlaceExterno` se caza con el aviso dentro o fuera
  —su salto va después del aviso—, pero la forma hermana
  `Visible <span class="sr-only">aviso</span>, coma` **solo** se caza
  quitándolo, y en pantalla se lee `Visible , coma`.

  El patrón solo quita el aviso **sin marcado dentro**. El que admitía
  anidamiento cerraba en el `</span>` equivocado y se comía texto de alrededor,
  que es un chequeo mintiendo; así, un aviso con una etiqueta dentro se queda y
  lo único que se pierde es *su* caso.
- **`<script>` y `<style>` se quitan de forma preventiva, y conviene decirlo
  así.** Medido: hoy no cambian el veredicto de este sitio —el único script en
  línea es el JSON-LD y Astro empaqueta los demás a un `.js` aparte, y no hay
  ningún `url(` en el CSS—. Se quitan porque su contenido no es prosa y el
  patrón sí le dispararía: una cadena de métodos partida por el formateador
  (`fetch(x)` y `.then(…)` en la línea siguiente) es exactamente un blanco
  delante de un punto. Lo que **no** hace falta blindar es el `>` dentro de un
  valor de atributo: Astro lo emite como `&gt;` (comprobado sembrándolo), así
  que el borrado de etiquetas no se descuadra.
- **Las cifras se descartan por el dígito de la derecha**, que es lo que hacía
  la comprobación manual del #8, y deja un residuo que se decidió **no** tapar:
  `1 . 2`, con blanco a los dos lados, se marca. El issue lo mencionaba como
  caso a excluir y aquí se marca a propósito — en pantalla está igual de roto, y
  la forma de que aparezca es exactamente el gotcha de Astro, no una cifra bien
  escrita.

Y el punto ciego, que es el mismo que tiene todo este script: solo ve el texto
que el build **emite**. `privacidad.astro` y `contacto.astro` son condicionales,
así que una pasada de la puerta cubre un texto de los cuatro
([`formulario.md`](formulario.md)).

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

### El icono es el único marcador con freno (#35)

El repo tiene marcadores de posición por todas partes —`ejemplo.com`,
`Nombre del sitio`, `plantilla-sin-renombrar`— y **ninguno** rompe la puerta. Ojo
con esto último, porque hay una frase que dice lo contrario: el contexto de
[ADR-0003](../adr/0003-el-arranque-es-una-checklist-y-no-un-script.md) da por
atajado el `https://ejemplo.com` «porque rompe la coherencia de dominio de
`scripts/check.mjs`», y **no es así** — esa comprobación contrasta el HTML
contra `SITE_URL`, y un dominio de ejemplo es perfectamente coherente consigo
mismo. Comprobado: hasta el #35, este repo pasaba `pnpm check:release` en
verde con `ejemplo.com` por dominio. El
icono sí, y no es incoherencia: los demás se entregan comentados o vacíos, y el
icono se entrega puesto porque un navegador sin icono pinta el suyo (el porqué
de que viva en `public/`, en [`config-y-layout.md`](config-y-layout.md)).

Lo que se busca es **un comentario dentro del SVG** (`ICONO SIN SUSTITUIR`) y no
el hash del fichero. Con el hash, retocarle el color al marcador —que es
exactamente lo que alguien hace justo antes de sustituirlo— apagaría el freno en
silencio; con el comentario, lo que lo apaga es sustituir el fichero, que es el
caso corriente, o borrar la línea a mano, que es una decisión.

Va por `anotaPendiente`, o sea que es trabajo de arranque y no un fallo, y de
ahí sale lo sembrado:

| Estado de `dist/favicon.svg` | `pnpm check` | `pnpm check:release` |
|---|---|---|
| el de la plantilla | 0, con un pendiente | **1** |
| sustituido (sin la marca) | 0 | 0 |
| borrado, con el `<link>` puesto | **1**, seis fallos de enlace | 1 |

Dos formas conocidas de apagar el freno sin sustituir el icono, por si alguna
vez hace falta explicarlas: pasar el SVG por un optimizador que descarte
comentarios —svgo lo hace por defecto, y aquí no hay ninguno montado— y
renombrar el fichero junto con su etiqueta, porque el chequeo busca
`dist/favicon.svg` por nombre. Las dos exigen una acción deliberada, que es
justo lo que no exigía la alternativa del hash.

La fila de arriba tiene una consecuencia que hay que tener presente al trabajar
en este repo: **la plantilla sin estrenar no pasa su propia puerta de
publicación**, y es lo buscado —con `ejemplo.com` por dominio no es publicable—.
La puerta de los commits y de las pull requests es `pnpm check`, que sigue en
verde. Y es también la única que corre en el push a `main` de la plantilla: su
`deploy.yml` se salta la de publicación y wrangler (#49, en [`ci.md`](ci.md)),
porque con este freno su `main` estaba en rojo por construcción.

### Antes se verificaba a mano, y ese era el problema (#39)

Hasta el #39, cada comprobación del script se verificó a mano sembrando su fallo
sobre `dist/`: enlace interno roto, ruta declarada sin construir (en los dos
modos), los cuatro hosts de la tabla de arriba, puerto explícito, `canonical`
ajeno, sitemap ausente, `dist/` ausente, `SITE_URL` sin esquema, la válvula de
permitidos, y un `data-href` que **no** debe contar como enlace. El #25 añadió
el espaciado de la puntuación, sembrado con una página de usar y tirar que
reproducía las dos formas del defecto —una coma detrás de un `</a>` y otra
detrás de un `EnlaceExterno`—: puerta en rojo con la página, verde sin ella, y
verde también en las cuatro combinaciones de texto condicional.

Eso dejaba el script con el peor modo de fallar que puede tener una red: si una
comprobación deja de detectar lo que detectaba, **la puerta sale en verde**. No
hay error, no hay aviso, no hay señal — hay una red que ya no está, y encima se
copia en cada web que se clone de la plantilla. Es el razonamiento del #25 un
paso más allá: una regla que depende de que alguien se acuerde de comprobarla
es, a plazo, una regla que no existe; una comprobación sin prueba es una regla
que **parece** existir.

Qué ejecutor se eligió y por qué el paso va donde va, en
[`puerta-estatica.md`](puerta-estatica.md). Aquí, lo que es de la pieza.

#### El seam fue el prefactor, no las pruebas

Antes no había por dónde meterle un `dist/` de mentira: el directorio salía de
una constante calculada desde la raíz del repo, y el script se ejecutaba por sus
efectos —acumulaba fallos y avisos en dos listas de módulo y salía con un
código—. Ahora el fichero es **un módulo primero y un programa después**:
`revisaDist({ dist, release })` recibe el directorio y devuelve
`{ fallos, avisos, paginas }`, y la cáscara del final imprime el informe y elige
el código de salida. Sin ese corte, cada prueba tendría que lanzar un proceso y
parsear texto, que es lento y frágil; con él, una prueba son tres líneas.

Dos cosas se quedaron en la cáscara a propósito, porque no son comprobaciones
del sitio sino de que haya algo que comprobar: que `dist/` exista y que
`SITE_URL` se pueda parsear. La segunda obligó a mover el cálculo del host
**dentro** de la función — al nivel del módulo, un `SITE_URL` ilegible reventaba
con una excepción de `new URL` al importar el fichero, o sea antes de que la
cáscara pudiera explicar qué forma se esperaba.

Las cuatro salidas se compararon una por una con las de antes del prefactor
—regresión, release, sin `dist/` y con `SITE_URL` sin esquema—: mismo texto,
mismo código de salida. E importar el módulo no revisa nada ni imprime nada, que
es lo que hace falta para poder probarlo.

#### El arnés, y por qué cuenta los fallos

`scripts/check.test.mjs` monta un `dist/` en un directorio temporal a partir de
un mapa de «ruta → contenido». Se parte de un sitio **sano** —cero fallos y cero
avisos en las dos puertas— y cada prueba siembra encima **un** defecto. Eso es
lo que permite afirmar «un solo fallo» en vez de «al menos uno», y esa exigencia
es media prueba: una comprobación que empiece a disparar donde no debe rompe las
pruebas de las demás.

Los casos se **derivan** de `config.ts` en vez de escribir `ejemplo.com` a mano
—el typo es el host del sitio con una letra menos, el subdominio es `www.` y el
suyo—, así que renombrar el dominio de la plantilla no deja aquí una prueba
mintiendo.

#### Sembrado al revés: catorce mutaciones

Que las pruebas pasen no demuestra que vigilen nada. Lo que se midió es lo
contrario: romper el script a propósito, de una en una, y ver si las pruebas se
ponen rojas. Catorce mutaciones, **las catorce rojas**:

- **Nueve comprobaciones apagadas de raíz**: cobertura de rutas, enlaces
  internos, heurística de hosts, autorreferencias, `og:image`, sitemap ausente,
  `robots.txt` ausente, forma canónica e icono de plantilla.
- **Cuatro detalles de los que depende no tener falsos positivos**: el `\s` que
  separa `href` de `data-href`, el borrado de `<script>` y `<style>`, el del
  texto `sr-only` y la excepción de las cifras. Los tres últimos son la décima
  comprobación —el espaciado—, que así queda cubierta por sus dos lados: dejar
  de ver su caso y empezar a ver lo que no lo es.
- **El contrato entre las dos puertas**: quitarle a `--release` el
  endurecimiento de los avisos.

Es la medición que justifica todo lo anterior. Sin ella, lo único que se sabría
es que el script pasa sus propias pruebas, que es compatible con no probar nada.

Hay una decimoquinta mutación, sembrada al revisar, que **no** se puso roja: la
válvula de hosts permitidos. Está abajo, con lo que las pruebas no cubren, que
es su sitio.

#### Lo que las pruebas no cubren

- **Las dos precondiciones de la cáscara**, por lo dicho arriba: son `console` y
  `process.exit`, y comprobarlas exige lanzar el proceso que el arnés existe
  para no lanzar. Siguen verificándose a mano, y están en la lista de lo
  sembrado del principio de esta sección.
- **La válvula `HOSTS_EXTERNOS_PERMITIDOS`**, y esta sí es una comprobación que
  no se puede probar por el seam que abrió el #39: la lista es constante de
  módulo y no entra por `revisaDist({ dist, release })`, así que ninguna prueba
  puede llenarla. Medido sembrando al revés: apagar su
  `|| hostsPermitidos.has(host)` deja las pruebas **en verde** —el único mutante
  que sobrevivió—. No se arregló metiéndola por el parámetro, que sería
  ensanchar la firma solo para las pruebas y para una lista que en la plantilla
  va vacía. Así que queda anotado: quien añada un host a esa válvula se queda
  sin red debajo, y lo único que la sustituye es el motivo escrito al lado que
  el comentario de la constante exige. El día que la lista deje de estar vacía
  en una web de verdad, eso es lo que habrá cambiado.
- **Nada que necesite red**, y al escribirlas no apareció ninguna comprobación
  que la pidiera: el seam de `check.mjs` es el disco, así que el de sus pruebas
  es un directorio temporal. Lo que sí necesita red sigue donde estaba —en «lo
  que este chequeo no puede ver», en la cabecera del script, y en la receta de
  `curl` de [`seo.md`](seo.md)— y el #39 no lo movió ni un milímetro.

