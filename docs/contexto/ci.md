# CI: lo que se averiguó al montar los dos workflows

Dos ficheros bajo `.github/workflows/`: `deploy.yml` (push a `main` → puerta de
release → Cloudflare) y `pull-request.yml` (puerta de regresión + el guard de
referencia a ticket). El reparto de puertas está en la tabla de AGENTS.md, y el
porqué de cada línea, en la cabecera de cada fichero. Aquí queda lo que no cabe
en un comentario y lo que se comprobó.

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

Ni la de Node ni la de pnpm van como literal en el YAML, y en el caso de pnpm no
es solo higiene:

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

### Las versiones de las acciones: majors, no SHAs

Comprobado al implementar el #6: `actions/checkout@v7`, `actions/setup-node@v7`
(último release v7.2.0) y `pnpm/action-setup@v6` son los majors vigentes.

Se fijan por **major** y no por SHA, a sabiendas de que el `deploy.yml` maneja
secretos y que el pin por SHA es la recomendación de seguridad habitual. La
razón es de mantenimiento: esto es una plantilla sin Dependabot configurado, y
un SHA sin nada que lo actualice se queda clavado en una versión con
vulnerabilidades sin que nadie lo mire — se cambia un riesgo visible por uno
invisible. Si algún día entra Dependabot, **esta decisión se revisa**: con
actualizaciones automáticas, el pin por SHA sale gratis y es estrictamente
mejor.

Un apunte de la misma búsqueda, por si aparece en un aviso: existe una acción
nueva, `pnpm/setup`, pero **requiere pnpm v11+** y aquí se va en 10. Su propio
README dice que *«You can continue using `pnpm/action-setup` with
`actions/setup-node`»*, así que no hay nada que migrar.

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
en el idioma del repo. Si alguna vez molesta —un arreglo del propio harness, un
bump de dependencias que no cierra ningún ticket—, la salida es una etiqueta
`sin-ticket` que haga el paso condicional; **no** es quitar el guard.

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
