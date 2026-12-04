# CI: lo que se averiguó al montar los dos workflows

Dos ficheros bajo `.github/workflows/`: `deploy.yml` (push a `main` → puerta de
release → Cloudflare; en la plantilla misma, solo la de regresión) y
`pull-request.yml` (puerta de regresión + el guard de referencia a ticket). Y un tercero al lado, `.github/dependabot.yml`, que es
quien abre las pull requests de actualización que esos dos tienen que dejar
pasar. El reparto de puertas está en la tabla de AGENTS.md, y el porqué de cada
línea, en la cabecera de cada fichero. Aquí queda lo que no cabe en un
comentario y lo que se comprobó.

### Las dos puertas son asimétricas a propósito, y está medido

La promesa de AGENTS.md —una ruta declarada sin página **avisa** en el commit y
**rompe** al publicar— se verificó sembrando esa ruta en `RUTAS_EXTRA`:

| Comando | Salida | Qué dijo |
|---|---|---|
| `pnpm check` | **0** | `ℹ 1 pendiente(s) — no bloquean el commit` |
| `pnpm check:release` | **1** | `✗ 1 problema(s) (modo release)` |

Importa porque es la casilla del #6 que dice *«un fallo provocado en
`check:release` impide la publicación»*: el paso de wrangler va **después** del
de la puerta, sin `continue-on-error` ni `if: always()`, así que un exit 1 mata
el job antes de que el despliegue empiece. Si alguien añade ahí un
`continue-on-error`, la puerta deja de ser una puerta.

### En la plantilla misma no se despliega, y el `if` va en los pasos

Hasta el #49, `main` de la plantilla estaba en rojo **siempre**: ningún run
de `Despliegue` sobre `main` había salido verde. Primero moría en wrangler, porque este repo no tiene
los secretos de Cloudflare —y está bien que no los tenga: la plantilla no es una
web—. Desde el #35 moría antes, en la puerta, por el icono de relleno. Cada
motivo era correcto por separado; juntos daban un rojo **estructural**:
`check:release` no puede pasar en la plantilla por construcción, porque la
plantilla es precisamente el repo que no ha sustituido sus marcadores. Y un rojo
permanente es el modo de fallar que la cabecera de `scripts/check.mjs` nombra
para justificar dos puertas: es como se aprende a ignorar una.

Lo que hay ahora en `deploy.yml`: una sola expresión, `is_template`, tal cual
en un paso y negada en los otros dos:

| Paso | En la plantilla | En una web derivada |
|---|---|---|
| `pnpm check` (+ un `::notice::` que dice que no se publica) | corre | saltado |
| `pnpm check:release` | saltado | corre, igual que antes |
| `wrangler deploy` | saltado | corre, igual que antes |

**Por qué `is_template` y no el nombre del Worker.** Las dos opciones no son
equivalentes. `github.event.repository.is_template` dice «este repo es la
plantilla»; `plantilla-sin-renombrar` en `wrangler.jsonc` diría «nadie ha hecho
el ritual», que cubre además a una web derivada que se despistó. Se eligió la
primera por la propiedad que la hace limpia: **se apaga sola**. Un repo creado
con «Use this template» no es plantilla, así que hereda el workflow funcionando
y no hay un paso que haya que acordarse de borrar. La segunda, usada como
condición de salto, haría algo peor que lo de hoy en la web despistada: un run
**verde** que no ha publicado nada. Si algún día se quiere frenar ese caso, la
forma es un fallo —un freno como el del icono—, no un salto.

Un apunte, por si alguien hace de su web una plantilla propia: marcar un repo
como *template* en sus ajustes también apaga su despliegue. Es lo coherente —una
plantilla no es una web—, pero no se ve desde el YAML.

**Por qué el `if` va en los pasos y no en el job.** Saltar el job entero era más
corto y tenía dos costes:

- **Un job saltado cuenta como aprobado.** Es lo mismo que obliga a poner en el
  paso el `if` de Dependabot de `pull-request.yml` (más abajo). Hoy no afecta a
  las reglas de rama —este workflow corre en `push`, no en `pull_request`—, pero
  si algún día se convierte en check requerido, un «skipped» lo daría por bueno
  sin haber mirado nada.
- **La plantilla se quedaba sin señal en `main`.** Y esa señal no es redundante
  con la de la PR: el ruleset tiene `strict_required_status_checks_policy:
  false`, o sea que no exige que la rama esté al día antes de fusionar. Dos PRs
  verdes por separado pueden romper `main` juntas, y lo único que lo vería es
  una puerta sobre el `main` ya fusionado. Ahora la hay, y su rojo significa
  algo.

**Lo que la plantilla deja de exigirse en `main`, medido.** `pnpm check` sobre la
plantilla sin tocar sale con 0 y **un** pendiente, el icono. Así que la
diferencia con `check:release` aquí es que los avisos no frenan, y hoy el único
aviso es el icono. Mañana, una ruta declarada sin página en la plantilla
aparecería como aviso y **no** pondría `main` en rojo: es lo que se pierde, y se
acepta porque la cobertura es una exigencia de publicar, y aquí no se publica. En cualquier
repo que no sea este, la puerta de publicación es la misma que antes, sin
`continue-on-error`, y el icono de relleno frena igual.

**Lo que hace que no se pueda publicar `plantilla-sin-renombrar` desde aquí**,
ni dándole los secretos: el paso de wrangler lleva el mismo `if` que la puerta
de publicación. Son dos `if` que tienen que ir juntos —quitar solo el de
wrangler publicaría desde la plantilla sin puerta delante—, y el comentario del
paso lo dice. Antes, el
comentario de `deploy.yml` avisaba de ese nombre **después** de haberlo
publicado.

**Cómo se comprobó.** Ni la puerta ni nada local valida un workflow (ver
[«El punto ciego: nadie revisa este YAML»](#el-punto-ciego-nadie-revisa-este-yaml)), así que se lanzó el `deploy.yml` de la rama del #49 con
`workflow_dispatch` antes de fusionarla (`gh workflow run deploy.yml --ref
<rama>`, que ejecuta el YAML de la rama): run verde, la puerta de regresión con
su aviso, y la de publicación y wrangler como *skipped*. Eso prueba que el
evento `workflow_dispatch` trae `repository.is_template`; que lo traiga también
el `push` lo confirma el primer merge, y si faltara, la expresión se evaluaría
como «no es plantilla» y volvería el rojo de antes —falla a la vista, no en
silencio—. La rama de la web derivada no se puede ejecutar desde este repo; es
la negación de la misma expresión y no tiene otra lógica.

### `cache: pnpm` explícito, y pnpm **antes** de `setup-node`

Dos detalles del mismo paso que fallan en silencio, que es la peor clase:

- **Desde `setup-node` v6 el cacheo automático solo cubre npm.** El README de la
  acción lo dice en sus *breaking changes*: *«For other package managers, such
  as Yarn and pnpm, caching is disabled by default»* y *«must be configured
  manually using the `cache` input»*. Sin la línea `cache: pnpm` no hay error:
  el CI sigue en verde, solo más lento.
- **`pnpm/action-setup` va antes de `actions/setup-node`.** El cacheo de
  `setup-node` necesita el binario de pnpm en el PATH para preguntarle dónde
  está el store. Al revés, el paso de caché no encuentra qué cachear.

### Ninguna versión se escribe dos veces

Ni la de Node, ni la de pnpm, ni la de wrangler van como literal en el YAML, y
en el caso de pnpm no es solo higiene:

- **Node** sale de `node-version-file: .nvmrc`. El README de `setup-node` lista
  `.nvmrc` entre los ficheros admitidos, y avisa de que si se dan
  `node-version` y `node-version-file` a la vez **gana `node-version`** — otra
  forma de que un valor viejo se aplique sin que nadie lo note.
- **pnpm** sale del campo `packageManager` de `package.json`, omitiendo el input
  `version`. El README de `action-setup` lo documenta así: *«Omit `version`
  input to use the version in the `packageManager` or
  `devEngines.packageManager` field in the `package.json`»*. Y hay un motivo
  fuerte para omitirlo: **si se declaran los dos y discrepan, la acción aborta**
  (lo añadió su PR #122 para evitar `ERR_PNPM_BAD_PM_VERSION`). Pasito lleva
  `version: 10` porque su `packageManager` es compatible; aquí, con
  `pnpm@10.28.1` fijado, escribirlo sería crear la discrepancia a mano.
- **wrangler** sale de `devDependencies`, con la versión **exacta**, y el paso
  de despliegue la usa con `pnpm exec wrangler deploy`. Tiene su propio
  apartado, porque elegir dónde fijarla se paga.

### La versión de wrangler se fija en `package.json`, y eso cuesta 267 MB

Hasta el #38, el paso que publica invocaba `npx --yes wrangler@4`: la
herramienta que despliega se resolvía **en cada ejecución** a lo último del
major. Nadie tocaba el repo y la versión cambiaba. El modo de fallar era el malo
de los dos: una regresión de wrangler rompe el despliegue de **todas** las webs
nacidas de la plantilla a la vez, en un push que no tocaba nada de eso, y el
primer sitio donde se mira es el commit, que está limpio.

Había dos sitios donde fijarla, y la elección no es gratis:

| | `devDependency` exacta | `npx wrangler@<exacta>` |
|---|---|---|
| Fuente única | sí: `package.json`, como Node y pnpm | el YAML, que es el fichero que **nadie revisa** |
| La sube un bot | sí, es una dependencia más (#37) | no: Dependabot no lee los argumentos de un `npx` |
| Coste en las puertas | **+267 MB** y +125 entradas de lockfile | cero en la PR; la descarga sigue en cada despliegue |
| Recetas locales | el mismo pin que publica | seguirían flotando en `@4`, o duplicando la versión |

Se eligió la **devDependency**, y la columna que decide es la última dos veces:

- **Había cuatro llamadas resolviendo en caliente, no una.** Además de la de
  `deploy.yml`, las recetas de [`seo.md`](seo.md) (dos) y de
  [`config-y-layout.md`](config-y-layout.md) llamaban a `npx wrangler@4 dev`.
  «Un solo sitio» solo se consigue si el pin está donde todas lo alcanzan, y con
  `npx` en el YAML las recetas o flotan o repiten la versión —que es el bug de
  un dato duplicado, en la documentación—.
- **wrangler no es un extra: es la herramienta del stack.** Quien estrena la
  plantilla va a correr `wrangler dev` en local siguiendo esas recetas. Tenerlo
  instalado no es peso muerto, y de paso lo que sirve en local es exactamente lo
  que publica.
- **El #37 mete Dependabot.** Es el mismo razonamiento que ya está escrito aquí
  abajo para los SHAs de las acciones: fijar exacto donde nada lo actualiza
  cambia un riesgo visible por uno invisible. En `package.json`, el bot lo sube.

El precio, medido en este repo y no estimado, para que nadie lo descubra en un
runner:

| | Antes | Después |
|---|---|---|
| `node_modules` | 271 MB | **538 MB** |
| Paquetes en el lockfile | 393 | **518** |

Lo gordo es `workerd` (146 MB) y el SDK `cloudflare` (51 MB). Los `workerd-*` y
`esbuild-*` de otras plataformas aparecen en el lockfile pero **no se instalan**:
son opcionales por `os`/`cpu`, así que cada máquina se baja solo el suyo.

Dos cosas que conviene saber antes de tocar esto:

- **La puerta de la PR paga esos 267 MB y no invoca wrangler.** Es el coste
  aceptado a cambio de la fuente única. Lo amortigua el `cache: pnpm` del paso
  de `setup-node`: la descarga ocurre una vez por clave de caché, y los enlaces
  desde el store son duros. **Cuándo dejaría de valer**: si el `pnpm install` de
  `pull-request.yml` se vuelve el cuello de botella, la salida es volver a
  `npx` con la versión exacta en `deploy.yml` —aceptando que entonces hay que
  subirla a mano— o sacar wrangler a un paquete aparte del workspace.
- **pnpm 10 bloquea los scripts de instalación de `workerd` y `esbuild`**, y
  avisa en cada install. No hay nada que aprobar: se comprobó que con ellos
  bloqueados funcionan igual `wrangler --version`, `wrangler deploy --dry-run`
  (lee `wrangler.jsonc` y los 18 ficheros de `dist/`) y `wrangler dev`, que es
  el que levanta el runtime de verdad y reprodujo la tabla de `/robots.txt` de
  [`seo.md`](seo.md) entera. Aprobarlos sería ejecutar postinstalls de terceros
  sin necesidad.

### Las versiones de las acciones: majors, no SHAs

Comprobado al implementar el #6: `actions/checkout@v7`, `actions/setup-node@v7`
(último release v7.2.0) y `pnpm/action-setup@v6` son los majors vigentes.

Se fijan por **major** y no por SHA, a sabiendas de que el `deploy.yml` maneja
secretos y que el pin por SHA es la recomendación de seguridad habitual. La
razón era de mantenimiento: esto era una plantilla sin Dependabot configurado, y
un SHA sin nada que lo actualice se queda clavado en una versión con
vulnerabilidades sin que nadie lo mire — se cambiaba un riesgo visible por uno
invisible.

**Esa razón ya no existe.** El #37 enchufó Dependabot, y con él el pin por SHA
sale gratis: el bot mantiene el SHA y el comentario de versión que va detrás en
paso, que es exactamente lo que nadie hace a mano. La decisión **queda pendiente
de revisión** y no se hizo en el mismo ticket a propósito: reescribir los tres
`uses:` es tocar las dos puertas desde un ticket que iba de otra cosa, y trae
una decisión propia detrás —el asunto que Dependabot genera con dos SHAs dentro
pasa de los cien caracteres, y ahí hay que elegir entre el asunto largo y un
`commit-message` configurado—.

Un apunte de la misma búsqueda, por si aparece en un aviso: existe una acción
nueva, `pnpm/setup`, pero **requiere pnpm v11+** y aquí se va en 10. Su propio
README dice que *«You can continue using `pnpm/action-setup` with
`actions/setup-node`»*, así que no hay nada que migrar.

### Dependabot: dos grupos, y el guard eximido por autor

`.github/dependabot.yml` lo trae el #37. Las decisiones —mensual en vez de
semanal, un grupo por ecosistema, los *majors* de npm fuera del grupo,
`versioning-strategy: increase`— están comentadas una por una en el propio
fichero. Aquí va lo que no cabe en un comentario.

**Una PR del bot corre con permisos de PR de un fork.** La documentación de
GitHub lo dice así: los eventos que dispara Dependabot reciben un `GITHUB_TOKEN`
de **solo lectura** y **no ven los secretos** del repositorio; los que necesite
un workflow suyo van en un almacén aparte, los *Dependabot secrets*. Aquí no
estorba, y conviene saber por qué no: `pull-request.yml` ya declara
`permissions: contents: read`, no usa ningún secreto, y el que sí los usa
—`deploy.yml`, con los dos de Cloudflare— no corre en una PR, corre en el push a
`main` después del merge. Si algún día la puerta de la PR necesitara un secreto,
esta es la línea que hay que recordar.

**La exención del guard va por `pull_request.user.login`, no por
`github.actor`.** Las dos parecen lo mismo y no lo son: `user.login` es el autor
de la PR, que GitHub fija al abrirla, y `github.actor` es quien dispara *este*
evento. En cuanto una persona edita el cuerpo de una PR del bot o empuja a su
rama —arreglar un conflicto del lockfile a mano es el caso típico—, `github.actor`
pasa a ser esa persona y el guard volvería a exigir un `Closes #n` que esa PR no
puede tener: rojo permanente, y encima solo a veces, que es peor. La forma con
`github.actor` es la que sugiere la propia documentación de GitHub para saltarse
pasos con Dependabot; para un guard que lee el cuerpo de la PR es la equivocada.

Y no es una puerta por la que colarse poniéndose el nombre: un login de GitHub
admite **solo alfanuméricos y guiones**, así que `dependabot[bot]`, con
corchetes, no es una cuenta registrable. Esa regla de los logins se comprobó, y
con una salvedad honesta: la confirman la validación del formulario de registro
citada por terceros y la documentación de GitHub Enterprise, pero **no** se
encontró una página de GitHub que nombre los corchetes. Lo que sí es
documentación directa es el otro lado del par: las *apps* tienen un login
terminado en `[bot]` que las personas no pueden reproducir.

Se nombra a **un** bot y no se exime a todo `user.type == 'Bot'` por una razón
que mira al futuro: el próximo bot puede ser uno que abra PRs a partir de un
ticket, y ese sí puede escribir `Closes #n` en el cuerpo — eximirlo sería
regalar el guard. Es la misma elección que hace `citsci-federation`, de donde
sale la forma de este fichero.

El `if` va en el **paso** y no en el job, y eso es deliberado por lo que ya dice
el apartado de `edited`: un job saltado se reporta como «skipped» y las reglas
de protección de rama lo cuentan como aprobado. Saltando solo el paso, la PR del
bot se salta el guard y **sí** corre `pnpm check`, que es el criterio de
aceptación del #37.

**`check:release` no tiene nada que decir de un lockfile, y aun así es la red.**
Lo que `check:release` añade sobre `check` es cobertura de rutas, y un bump no
toca `src/config.ts` ni crea páginas: no hay nada ahí que un cambio de lockfile
pueda romper. Lo que importa es lo otro: un *minor* de Astro **sí** puede cambiar
el HTML emitido, y el seam de `scripts/check.mjs` es `dist/`. El espacio delante
de la puntuación que Astro imprime en la prosa
([`legales.md`](legales.md)) es exactamente la clase de regresión que llega en un
bump agrupado y que nadie vería leyendo el diff del lockfile. Esa es la razón de
que agrupar aquí no sea temerario: lo que se fusiona ha construido y se ha
revisado contra `dist/`.

**El punto ciego que el bump puede abrir sin ponerse rojo.** `pnpm lint` es
`tsrs --version && oxlint`, y si oxlint no encuentra el ejecutable de type-aware
imprime *«Failed to find type-aware linting»* y **sale con 0**
([`puerta-estatica.md`](puerta-estatica.md)). El `--version` del principio
demuestra que el binario resuelve, **no** que su versión le sirva a ese oxlint.
Así que una PR que mueva `oxlint` o `tsrs` puede dejar la capa de tipos del lint
apagada con la puerta en verde. Van en el mismo grupo —se mueven juntos, que es
lo que reduce el riesgo— y `tsrs` va en *prerelease* fijada exacta por
[ADR-0002](../adr/0002-puerta-estatica-sobre-oxc.md). Lo que hay que hacer con
una de esas PRs es leer el log del paso de `pnpm check` buscando esa frase, y no
confiar en el tic verde.

**Los avisos de seguridad no viajan con el clon, y aquí están apagados.**
Lo que enciende las actualizaciones de versión es el fichero en la rama por
defecto, así que viaja con la plantilla. Los **avisos** de Dependabot y las
*security updates* son un ajuste del repositorio y no van en ningún fichero.
Medido el día del #37, en este repo —`{owner}/{repo}` lo rellena `gh` con el
repo del directorio actual, así que los comandos valen igual en una web
derivada, y es la forma que deja pasar el permiso de `.claude/settings.json`—:

```sh
gh api -i repos/{owner}/{repo}/vulnerability-alerts | head -1
# HTTP/2.0 404 Not Found   → avisos apagados
gh api repos/{owner}/{repo}/automated-security-fixes
# {"enabled":false,"paused":false}
```

O sea que, mientras siga así, **la cadencia mensual es el único canal**: un CVE
de una dependencia espera al calendario. Con los avisos encendidos no espera, y
esa es la mitad que paga la elección de `monthly` — el README lo pide en el
ritual de arranque. Si se decide dejarlos apagados, lo coherente es volver el
`interval` a `weekly`.

Y una comprobación para la primera tanda, que es cuando se sabe si el fichero
muerde: *Insights › Dependency graph › Dependabot* lista cada ecosistema con la
hora de su último intento y el log de lo que leyó. Un fichero con una clave mal
escrita aparece ahí, no en la pestaña de Actions — es el mismo punto ciego que el
resto de este YAML: nadie lo valida antes de subirlo.

### `pull_request` necesita el tipo `edited`, y eso tiene un precio

Los tipos por defecto de `pull_request` son `[opened, synchronize, reopened]`.
El guard lee el **cuerpo de la PR**, que no es código: sin `edited`, editar el
cuerpo para añadir la referencia al ticket no relanza nada y el check se queda
en rojo con el problema ya arreglado — o, al revés, en verde con el cuerpo ya
roto.

El precio es que editar el cuerpo o el título relanza también `pnpm check`. Se
aceptó en vez de partirlo en dos jobs, y el motivo es el que importa: para que
`pnpm check` no se repitiera habría que saltárselo con un `if`, y **un job
saltado se reporta como «skipped», que las reglas de protección de rama cuentan
como aprobado**. Ahorrar un minuto de runner a cambio de una puerta que puede
dar por bueno lo que no ha mirado es un cambio malo en este repo.

### El guard es de forma, y el cuerpo va por `env`

El cuerpo de la PR lo escribe quien la abre: interpolarlo directo en el `run`
(`${{ github.event.pull_request.body }}` dentro del script) es inyección de
shell. Va como variable de entorno, donde es un dato y no código. En
`deploy.yml` eso sería además inyección en un job con los secretos de
despliegue a mano.

El regex se comprobó contra 34 casos, y tres de las formas que admite salieron
de leerse la documentación de GitHub en vez de darlas por sabidas. Las nueve
palabras clave son `close`/`closes`/`closed`, `fix`/`fixes`/`fixed`,
`resolve`/`resolves`/`resolved`, y además:

- **Los dos puntos son válidos.** GitHub lo dice literal: *«The keywords can be
  followed by colons or in uppercase. For example: `Closes: #10`, `CLOSES #10`,
  or `CLOSES: #10`»*. La primera versión del regex exigía espacio (` +#`) y
  rechazaba `Closes: #6`, que **sí cierra el ticket**: un falso negativo, que
  es la dirección mala —la PR correcta en rojo.
- **`owner/repo#6` también cierra**, para un ticket de otro repo. Aquí no se
  usa, pero rechazarlo no aporta nada.
- **Hace falta frontera de palabra.** Sin ella, `discloses #6` colaba: `closes`
  casa dentro de la palabra. De ahí el `(^|[^[:alnum:]])` del principio.

Lo que **no** casa, y debe seguir sin casar: «Cierra #5» —el fallo real que
originó esto, el del #5—, «Arregla #6», «Soluciona #6», «Ver #6 para contexto»,
`Closes#6` sin separación (GitHub tampoco cierra con eso) y el cuerpo vacío.

Es un guard de **forma, no de verdad**: comprueba que la línea casa, no que el
número sea el ticket correcto. Cubre el fallo que ya ocurrió, que es escribirla
en el idioma del repo. Si alguna vez molesta —un arreglo del propio harness que
no cierra ningún ticket—, la salida es una etiqueta `sin-ticket` que haga el
paso condicional; **no** es quitar el guard. El caso que se preveía ahí y que ya
llegó, el del bump de dependencias, se resolvió por autor y no por etiqueta:
está en el apartado de Dependabot, más arriba.

Hasta dónde llega ese «de forma» se vio al provocar el fallo en la PR del #6:
basta **mencionar** la palabra clave para pasar. El primer intento de romperlo
—quitar el `Closes #6.` de la cabecera— siguió en verde, porque más abajo el
cuerpo citaba `` `Closes: #6` `` al explicar el arreglo del regex. Hubo que
quitar las dos. No es un defecto que valga la pena perseguir: el guard existe
para el despiste de escribirlo en castellano, y un cuerpo que discute la
convención no es ese caso. Pero conviene saberlo antes de confiar en él como si
mirara la primera línea.

Solo usa ERE de POSIX (`[[:alnum:]]`, alternancia, `?`, `+`), así que no depende
de si el runner trae GNU grep o otro: se comprobó en local con ugrep y las
construcciones son las mismas en los dos.

Con la misma honestidad que el resto de este fichero: esos 34 casos se pasaron
con un script de usar y tirar que **no está en el repo**, así que nada los
vuelve a correr. Si el regex se toca, se re-comprueban a mano o se mete el
script —extrayendo el patrón del propio workflow, para que no puedan divergir—.
Las formas que importan están escritas arriba precisamente para eso.

### La puerta es obligatoria: el ruleset de `main`

Los workflows de arriba **informan**; lo que los convierte en requisito es un
ruleset del lado de GitHub, que no se deduce leyendo el repo. Exige dos cosas
sobre `main`: que el cambio entre por una pull request, y que el check `puerta`
—el job de `pull-request.yml`— haya pasado. Además impide borrar la rama y
reescribir su historial. Lo que hay puesto se lee así:

```sh
gh api repos/{owner}/{repo}/rulesets
gh api repos/{owner}/{repo}/rulesets/<id> --jq '.rules'
```

Por qué se pudo poner solo ahora, y lo que se miró antes: el
[ADR-0012](../adr/0012-repo-publico-con-licencia-mit.md), que cita el mensaje
entero. En corto, en un repo privado con plan gratuito tanto la API de rulesets
como la de branch protection responden un **403** que manda pagar Pro o hacer
público el repo.

Tres cosas que muerden, y ninguna se ve en la pantalla de ajustes:

- **El check se exige por nombre, y el nombre es el del job.** La regla busca
  `puerta`, que es la clave bajo `jobs:` en `pull-request.yml`. **Renombrar ese
  job rompe la regla en el modo peor**: no falla, se queda esperando un check que
  nunca va a llegar, y la PR no se puede fusionar nunca con un «Expected —
  waiting for status to be reported» que no explica nada. Si se renombra el job,
  se renombra en la regla a la vez. Son dos sitios, y es el precio de que la
  regla viva fuera del repo.
- **Un job saltado cuenta como aprobado.** Esto es lo que ata la regla al
  detalle del `if` de Dependabot: GitHub trata un job *skipped* como satisfecho,
  no como fallido. Mientras el `if` esté en el **paso**, el job corre siempre y
  el check es real. Movido al job, las PRs del bot pasarían la regla sin haber
  corrido `pnpm check` — y nada se pondría rojo para avisarlo.
- **No hay `required_approving_review_count`.** Es deliberado y la razón está en
  el [ADR-0012](../adr/0012-repo-publico-con-licencia-mit.md): aquí «protegido»
  quiere decir «pasó la puerta», no «alguien lo leyó».
- **Y no hay exentos: `bypass_actors` está vacío.** Al crear la regla se le puso
  el rol de admin como actor exento, que es lo que parece razonable y aquí no lo
  es: el repo tiene un solo administrador, así que eximir a ese rol deja
  `current_user_can_bypass: "always"` y la regla no frena a la única persona
  capaz de saltársela. Vacío, la propia API lo confirma con
  `current_user_can_bypass: "never"`. Es el campo que conviene mirar al tocar la
  regla, porque es el que decide si de verdad frena a alguien.

Y una propiedad del conjunto que conviene tener presente: la regla **se cae con
la visibilidad**. Si el repo volviera a privado, vuelve el 403 y `main` se queda
sin protección — sin que la regla aparezca borrada en ningún sitio.

### El punto ciego: nadie revisa este YAML

`oxfmt` no entra en `.yml` y la puerta no abre los workflows, así que un
workflow mal indentado pasa `pnpm check` y falla en GitHub. Está en la tabla de
AGENTS.md con los otros puntos ciegos, pero este tiene algo que los demás no:
**no se puede tapar desde la puerta**, porque quien corre la puerta es el propio
workflow. Un YAML roto no llega a ejecutar el paso que lo habría validado.

Mientras no haya nada mejor, los dos ficheros se parsearon a mano con el
paquete `yaml` que ya está en `node_modules` (dependencia transitiva), que es lo
que detecta el fallo probable —la indentación— pero **no** valida el esquema de
GitHub Actions: un `uses:` mal escrito o una clave inventada pasan. Lo que sí lo
validaría es `actionlint`, que no está instalado; si los workflows crecen, ese
es el siguiente paso.

### Si el CI falla y en local la puerta está verde

Hay un caso conocido y tiene su propio apartado: el CI clona el repo limpio y
`pnpm lint` corre **antes** de `pnpm build`, así que los tipos que genera el
build no existen todavía. En local sí están, de un build anterior, y la puerta
pasa. Está contado —con la forma de reproducirlo— en
[`puerta-estatica.md`](puerta-estatica.md), «`pnpm check` en local no es `pnpm
check` en el CI».
