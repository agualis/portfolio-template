# AGENTS.md

## Qué es este repo

**`portfolio-template`**: el **espinazo de infraestructura** de una web estática
de escaparate (portfolio, web de autónomo, folleto sin CMS ni backend). Es una
plantilla, no un proyecto: lo que entra aquí tiene que valer para la siguiente
web, no solo para la primera.

Stack: **Astro 7 estático** (pnpm) · **Cloudflare Workers static assets** ·
GitHub Actions · puerta de calidad determinista sobre `dist/`.

**Estado: el espinazo está en pie** —las dos puertas, el despliegue, la capa
legal y el SEO base— y lo que queda abierto vive en los
[issues](https://github.com/agualis/portfolio-template/issues). El
[README](README.md) ya no es la lista de trabajo: es el **ritual de arranque**
de quien estrena la plantilla, y se lee desde ese lado.

Lo que este repo **deliberadamente no trae** — no lo añadas sin reabrir la
decisión en un ADR: modelo de contenido (las colecciones las define cada web) y
diseño o paleta (solo un layout mínimo y legible).

---

## La memoria técnica se lee a trozos

Lo que se averiguó trabajando —y que no se deduce leyendo el código— vive en
[`docs/contexto/`](docs/contexto/), un fichero por tema.
[`CONTEXT.md`](CONTEXT.md) es el índice: una tabla de «si vas a tocar esto, lee
aquello».

**Abre el índice y de ahí el tema que te toque; no todos.** Juntos son bastantes
miles de tokens —la cuenta exacta la lleva CONTEXT.md, que es el índice, y no se
copia aquí para que no envejezca— y ningún ticket necesita más de uno o dos. Si
estás tocando código,
el camino corto suele ser el comentario del propio fichero, que ya enlaza al
tema concreto.

Un hallazgo nuevo se escribe en el fichero de su tema. Si se convierte en
decisión estructural, su sitio es un ADR bajo [`docs/adr/`](docs/adr/) y en
`docs/contexto/` queda solo el enlace.

---

## ANDAMIO TEMPORAL · El proyecto de referencia

> **Esta sección se borra al estrenar la plantilla** —es la primera casilla de
> [«Qué borrar»](README.md#qué-borrar-de-la-plantilla), en el README—: es el
> mapa de un proyecto del que a tu web no le hace falta nada. Con ella se van
> `scripts/hooks/guard-referencia.sh`, su prueba (`guard-referencia.test.mjs`,
> al lado) y su enganche en el bloque `hooks` de `.claude/settings.json`.

Casi todo lo que se construye aquí se **extrae** de la web de Terapia Pasito a
Paso, que es el primer sitio real hecho con este stack:

- **Copia local:** la de `$PORTFOLIO_REF_PATH` — cada máquina la tiene en un
  sitio y la declara una vez, [abajo](#cómo-se-configura-en-tu-máquina)
- **GitHub:** [`agualis/pasito-web`](https://github.com/agualis/pasito-web)

### Es de SOLO LECTURA. No se escribe en él.

No es una preferencia de estilo: **ese repo publica en cada push a `main`**
(`.github/workflows/deploy.yml`, `on: push: branches: [main]`) y sirve la web de
un cliente real en producción. Un commit distraído durante una extracción la
republica. Se lee, se copia lo que haga falta, y se escribe **aquí**.

La regla tiene un freno mecánico, porque trabajando con pocos prompts de permiso
la atención no basta: el hook `scripts/hooks/guard-referencia.sh`
(`PreToolUse`/`Bash`, enganchado en `.claude/settings.json`) bloquea el comando
cuando menciona la ruta de la referencia **y** escribe en ella. Leer, copiar
desde ella y los `git` de lectura pasan.

### Cómo se configura en tu máquina

**La ruta de la referencia no va en ningún fichero versionado** (#50): el repo
es público, y una web derivada heredaría un directorio que en su máquina no
existe. Va en `.claude/settings.local.json`, el sobrescrito personal que no se
commitea, en la raíz de la copia principal —los worktrees de los tickets leen
ese mismo fichero—:

```json
{
  "env": { "PORTFOLIO_REF_PATH": "/ruta/a/pasito/web" },
  "permissions": {
    "additionalDirectories": ["/ruta/a/pasito/web"],
    "deny": ["Edit(//ruta/a/pasito/web/**)"]
  }
}
```

La misma ruta tres veces, porque los ajustes de Claude Code no interpolan, y
cada una hace una cosa:

- **`env`** le da nombre a la ruta. La lee el hook y la lees tú: los documentos
  dicen `$PORTFOLIO_REF_PATH` en vez de una ruta.
- **`additionalDirectories`** deja al agente leer pasito sin pedir permiso.
- **`deny`** es el segundo freno: el hook solo vigila `Bash`, y la herramienta
  de editar ficheros no pasa por él. Las dos barras del principio son las de
  una ruta absoluta en una regla de permisos.

El hook lee la variable y, si no le llega, el propio `settings.local.json`; y
trata `$PORTFOLIO_REF_PATH` escrito en un comando igual que la ruta, porque es
como la escribe un agente que ha leído esto.

**Sin ese fichero, el hook no frena nada**, porque no sabe qué proteger. Es lo
correcto en un clon que no tiene pasito al lado, y es el fallo silencioso en
una máquina que sí lo tiene. Antes de la primera extracción, comprueba que
frena, desde la raíz de la copia principal —no escribe nada, solo le pregunta
al hook—:

```sh
echo '{"tool_input":{"command":"touch $PORTFOLIO_REF_PATH/x"}}' | ./scripts/hooks/guard-referencia.sh; echo $?
# Bloqueado: …   2   → frena. Un 0 es que no sabe dónde está la referencia.
```

Lánzalo desde tu terminal: desde el agente, el hook ve ese mismo texto y lo
bloquea antes de que corra, que también demuestra que frena. Después basta con
abrir `claude` en la raíz de este repo.

### Dónde está cada cosa en pasito

Rutas relativas a la raíz de pasito, `$PORTFOLIO_REF_PATH`:

| En pasito | Alimenta |
|---|---|
| `package.json`, `astro.config.mjs`, `tsconfig.json` | #1 esqueleto |
| `scripts/check.mjs` | #3 chequeo determinista — **la pieza más valiosa** |
| `src/config.ts` | #4 fuente única de verdad |
| `src/layouts/BaseLayout.astro`, `src/components/{Header,Footer}.astro` | #4 layout mínimo |
| `wrangler.jsonc`, `public/_headers`, `public/_redirects` | #5 Cloudflare |
| `.github/workflows/deploy.yml` | #6 CI |
| `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`, `docs/contexto/`, `docs/agents/` | #7 harness |
| `src/pages/{aviso-legal,privacidad,cookies}.astro` | #8 legales |
| `src/pages/contacto.astro` | #9 formulario |
| `src/pages/robots.txt.ts` | #10 SEO |
| `docs/adr/` | #12 ADRs semilla |

**No se porta**: sus colecciones de contenido (`src/content.config.ts`, talladas
a medida de ese centro), su paleta y fuentes, `PaginaFicha.astro`,
`WhatsAppFloat`, `InstagramFloat`, y todo lo específico del cliente.

Y dos avisos sobre la referencia: pasito va en **Astro 5.18.2** y esto nace en
**7.x** — lo que se extraiga hay que adaptarlo, no copiarlo literal (los cambios
que nos afectan están listados en el #1). Pasito **no tiene oxlint ni typecheck
enchufado**: el #2 es trabajo nuevo, ahí no hay nada que leer.

---

## La puerta de calidad

**`pnpm check` verde antes de cada commit.** Es el único comando que hay que
recordar: encadena los pasos de la tabla de abajo —que es donde se mantienen,
en un solo sitio— y falla con el primero que falle. Lo que corre cada pieza y por qué está elegida
así, en [ADR-0002](docs/adr/0002-puerta-estatica-sobre-oxc.md).

| Comando | Cuándo | Dónde corre | Qué exige |
|---|---|---|---|
| `pnpm check` | antes de cada commit | en local, y en **cada pull request** (`.github/workflows/pull-request.yml`) | lint, formato, tipos, **las pruebas de `scripts/`** (las de `check.mjs` y la que impide versionar la ruta del disco de alguien), build y **regresión** sobre `dist/`: enlaces internos a rutas que nadie ha declarado (typos), URLs a un host que no es el del sitio, `og:image` a un fichero inexistente, sitemap o `robots.txt` ausentes, un `Sitemap:` que no resuelve, URLs del sitemap fuera de su forma canónica y un espacio delante de un signo de puntuación en el texto servido. El trabajo de arranque pendiente **avisa, no rompe**: una ruta declarada pero sin construir, y el icono de la plantilla sin sustituir |
| `pnpm check:release` | antes de publicar | en el **push a `main`**, delante del despliegue (`.github/workflows/deploy.yml`). **En la plantilla misma, no**: ahí ese workflow corre `pnpm check` y no publica | lo mismo y además **cobertura**: todas las rutas de `NAV` y `RUTAS_EXTRA` existen en `dist/`. Los avisos pasan a fallos, así que aquí el icono de relleno frena la publicación |

La asimetría de la columna de la derecha es el reparto entero: una ruta
declarada en `config.ts` que aún no tiene página **deja pasar la PR** y **frena
la publicación**. Es deliberado — así se puede declarar la navegación antes de
escribir las páginas sin tener la rama en rojo— y está comprobado sembrando esa
ruta: `pnpm check` sale con 0 y un aviso, `pnpm check:release` con 1.

Y una consecuencia que conviene saber antes de correr nada: **este repo, sin
estrenar, no pasa su propia puerta de publicación** — el icono que entrega es un
marcador con freno (#35). La que tiene que estar verde al commitear y en cada
pull request es `pnpm check`; el porqué y lo sembrado, en
[`docs/contexto/chequeo-dist.md`](docs/contexto/chequeo-dist.md). Por eso
mismo, en la plantilla `deploy.yml` no publica y corre `pnpm check`: un rojo en
su `main` es un fallo de verdad, no el icono
([`docs/contexto/ci.md`](docs/contexto/ci.md)).

Las dos comparten un tercer script, `pnpm check:previo` —todo lo que enumera
la tabla de arriba menos el chequeo sobre `dist/`—, que no se corre a mano: está para que las dos puertas no
puedan divergir al editar una sola. Las pruebas van ahí —y delante del build—
por lo que explica
[`docs/contexto/puerta-estatica.md`](docs/contexto/puerta-estatica.md).

Si algo sale desalineado, no se arregla a mano: `pnpm format` lo formatea.

### Qué revisa cada capa — y qué no revisa nadie

Esto es lo importante para un agente: **la puerta no opina sobre el marcado de
los `.astro`**. Oxlint solo lee el bloque de script, el *frontmatter* entre
`---`; la plantilla se le queda fuera, igual que en `.vue` y `.svelte`.

| Capa | Qué cubre |
|---|---|
| `oxlint` | JS/TS del *frontmatter* y de `scripts/`. Las reglas con tipos (vía `tsrs`) solo alcanzan `.ts` y `.mjs` |
| `oxfmt` | formato de `.astro` (plantilla incluida), `.ts`, `.mjs`, `.json`, `.jsonc` (conserva los comentarios), `.css`. El markdown queda fuera a propósito |
| `astro check` | tipos en `.astro`, `.ts` y `.mjs` (también los de `scripts/`): props de componentes, esquemas de colecciones, imports que no resuelven, nombres que un módulo no exporta |
| compilador de Astro 7 | marcado inválido: una etiqueta sin cerrar es error de build |
| `scripts/check.mjs` | enlaces internos, cobertura de rutas, coherencia de dominio, el SEO que falla en silencio (sitemap, `robots.txt`, `og:image`), el espaciado de la puntuación en el **texto** emitido y el icono de relleno sin sustituir, sobre `dist/` |
| `node --test` (`pnpm test`) | **al propio `check.mjs`**: cada una de sus comprobaciones tiene un caso que falla y uno que pasa, sobre un `dist/` de mentira montado en un directorio temporal (`scripts/check.test.mjs`). Es la capa que impide que la fila de arriba se convierta en una red que ya no está sin que nada se ponga rojo |
| `node --test` (`pnpm test`) | **al repo como plantilla pública**: ningún fichero versionado contiene `/Users/<nombre>/` ni `/home/<nombre>/` (`scripts/rutas-de-maquina.test.mjs`, #50). Lo que es de una máquina va en `.claude/settings.local.json`. No mira secretos: eso sigue sin dueño ([ADR-0012](docs/adr/0012-repo-publico-con-licencia-mit.md)) |
| **nadie** | **reglas de plantilla: a11y, orden de atributos, `<img>` sin `alt`**. La única regla de prosa que sí tiene dueño es el espaciado de la puntuación, y lo tiene porque el defecto no está en el `.astro` sino en el HTML emitido, que es el seam de `check.mjs` ([`docs/contexto/legales.md`](docs/contexto/legales.md)) |
| **nadie** | **el SVG del icono** (`public/favicon.svg`). `oxfmt` no entra en `.svg`, Astro lo copia sin leerlo y `check.mjs` solo busca dentro la marca de la plantilla: un comentario XML con un doble guion lo invalida y el fallo no aparece hasta el navegador (pasó, ver [`docs/contexto/config-y-layout.md`](docs/contexto/config-y-layout.md)) |
| **nadie** | **la sintaxis de `public/_redirects` y `public/_headers`**. Ni la puerta ni `wrangler --dry-run`: una línea basura pasa las dos en silencio (medido, en [`docs/contexto/cloudflare.md`](docs/contexto/cloudflare.md)). Los errores los reporta Cloudflare al desplegar. Su **comportamiento** sí se puede observar en local, que es otra cosa: `wrangler dev` + `curl`, receta en [`docs/contexto/seo.md`](docs/contexto/seo.md) |
| **nadie** | **si el CDN sirve de verdad lo que hay en `dist/`**. El seam de la puerta es el disco, y `/robots.txt` es el caso donde no basta: existe como fichero y aun así podría llegar redirigido a `/robots.txt/`. Se mide con `curl` (misma receta) |
| **nadie** | **el YAML de `.github/`**: ni los workflows ni `dependabot.yml`. `oxfmt` no entra en `.yml` y la puerta no lo abre: un workflow mal indentado pasa `pnpm check` y falla en GitHub, y una clave inventada en `dependabot.yml` no falla en ninguna parte — solo aparece en el log del bot. Y la puerta **no puede** cubrir los workflows, porque quien la corre es el propio workflow (ver [`docs/contexto/ci.md`](docs/contexto/ci.md)) |

Consecuencia práctica: si escribes marcado, **nada va a avisarte** de un
`<img>` sin `alt` ni de un `<button>` sin nombre accesible. Revísalo tú. Lo
mismo si tocas los dos ficheros de Cloudflare.

El seam de `scripts/check.mjs` es `dist/`, no el código: se comprueba lo que de
verdad se va a servir. Su cabecera explica las dos puertas y, más útil para un
agente, **lo que no puede ver**. Las rutas que espera no se mantienen ahí: las
lee de `src/config.ts`, que importa de verdad — así que añadir una página es
declararla en `NAV` o `RUTAS_EXTRA` y nada más.

---

## Tickets

Viven como **GitHub issues en este repo**. No hay markdown local de tickets.

```sh
gh issue list                 # el frente de trabajo
gh issue view <n>             # leer un ticket entero
gh issue comment <n> -b "…"   # dejar constancia de una decisión
```

El resto —dónde va la especificación larga de una tanda, cómo se marca el
estado, dónde se comenta, qué **no** va en un ticket— vive en un solo sitio,
[`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md), que es lo que
leen los skills. Incluido el aviso de en qué se diferencia esto de pasito, que
es donde muerde si vienes de allí.

### Al mergear, el ticket se cierra solo — pero la palabra clave va en inglés

El cuerpo de la pull request abre con la referencia al ticket, y **se escribe
`Closes #<n>`, en inglés**, aunque todo lo demás del repo vaya en castellano:

```
Closes #5.

Deja el sitio desplegable en Cloudflare…
```

Es la única excepción deliberada a la convención de «castellano en todo», y
tiene una razón que no se ve: esa línea no es prosa, **es una instrucción para
GitHub**, y GitHub solo reconoce el juego de palabras clave en inglés
(`close`/`closes`/`closed`, `fix`/`fixes`/`fixed`,
`resolve`/`resolves`/`resolved`). Escrito en castellano —«Cierra #5»— queda un
enlace bonito que **no cierra nada**, y el modo de fallar es el malo: la PR se
mergea, el trabajo entra en `main`, y el ticket se queda abierto fingiendo que
hay trabajo pendiente. Pasó con el #5, y los anteriores se fueron cerrando a
mano sin que nadie notara que el automatismo no existía.

Dos cosas que conviene saber antes de apoyarse en esto:

- **El CI comprueba que la línea esté, pero solo su forma.** El primer paso de
  `.github/workflows/pull-request.yml` casa el cuerpo de la PR contra las nueve
  palabras clave y deja la rama en rojo si no aparece ninguna. No comprueba que
  el número sea el ticket correcto, y basta **mencionar** la palabra clave en
  cualquier parte del cuerpo para pasar: un cuerpo que discuta esta convención
  pasa el guard sin cerrar nada. El regex, las formas con las que se comprobó y
  la salida si algún día molesta, en
  [`docs/contexto/ci.md`](docs/contexto/ci.md).
- **Dependabot está eximido; las PRs de personas, no.** El paso lleva un `if`
  por autor de la PR: el bot no puede escribir `Closes #n` —su cuerpo describe
  un bump— y sin la exención sus actualizaciones nacerían en rojo para siempre.
  Por qué por autor y no por `github.actor`, por qué nadie se exime poniéndose
  el nombre, y por qué el `if` va en el paso y no en el job, en
  [`docs/contexto/ci.md`](docs/contexto/ci.md).
- **Solo cierra si la PR va contra la rama por defecto.** Aquí todas van a
  `main`, así que no estorba — pero si algún día se trabaja sobre una rama de
  integración, el cierre deja de ocurrir y vuelve a hacerse a mano.

Un ticket que no se cierra con el merge —porque su *Hecho cuando* delega una
casilla en otro ticket, por ejemplo— se cierra a mano con `gh issue close <n>
-c "…"` dejando dicho por qué.

### El merge también borra la rama, pero solo la de GitHub

El repo tiene `delete_branch_on_merge` activado, así que al fusionar la PR
GitHub borra su rama *head*. **No se deduce leyendo el repo** —es un ajuste del
lado de GitHub— y por eso está escrito aquí: sin esta línea, lo normal es dejar
las ramas sin tocar hasta que se juntan, o correr un `git push origin --delete`
que ya no hace nada.

Lo que el ajuste **no** cubre, que es la parte que hay que saber:

- **Solo actúa en merges futuros.** Las ramas que ya están en GitHub no se van
  solas: el día que se activó el ajuste quedaron dieciséis de tickets ya
  fusionados, y vaciarlas es una limpieza aparte.
- **No borra nada de tu máquina.** Borra la rama en GitHub, no la copia local ni
  el worktree, así que el `ExitWorktree` con `remove` del final del ticket sigue
  haciendo falta. Lo que se ahorra es el borrado de la rama remota, no la
  limpieza local.
- **Deja la rama local apuntando a una remota que ya no existe.** Lo que
  mantiene limpio el `git branch -r` es `git fetch --prune`, o ponerlo de serie
  con `git config fetch.prune true`.
- **Una PR cerrada sin fusionar conserva su rama.** Descartar trabajo no es lo
  mismo que terminarlo, y ahí el borrado es decisión de quien lo descarta.

### `main` está protegido, y eso no se deduce leyendo el repo

**No hay push directo a `main`. GitHub lo rechaza.** Trabajar por pull request
dejó de ser una costumbre que había que recordar y es un requisito mecánico: un
ruleset sobre `main` exige que el cambio entre por una PR y que el job `puerta`
de `.github/workflows/pull-request.yml` esté **verde**.

Es el mismo tipo de ajuste que el borrado de rama de arriba —vive del lado de
GitHub, no en un fichero de aquí— y por eso está escrito. Lo que lo desbloqueó
fue hacer el repo público: en privado con plan gratuito, las dos APIs que hacen
falta —rulesets y branch protection— contestan un **403** que manda pagar Pro o
hacer público el repo. La
decisión entera, con lo que se miró antes de publicar, está en el
[ADR-0012](docs/adr/0012-repo-publico-con-licencia-mit.md); el cómo de la regla,
en [`docs/contexto/ci.md`](docs/contexto/ci.md).

Qué cambia al trabajar, en concreto:

- **El `pnpm check` local sigue siendo lo que ahorra el viaje**, no lo que
  autoriza el merge. La diferencia es de minutos: en local falla en segundos, en
  el CI cuesta un ciclo entero de runner. La regla no sustituye a la puerta de
  antes de cada commit; hace caro saltársela.
- **Una rama que no pasa la puerta no entra, y punto.** No hay la salida de
  «fusiono ahora y lo arreglo en `main`», que es precisamente la que publicaba
  roto: `main` despliega en cada push.
- **No hay bypass, ni para el dueño.** El ruleset va sin actores exentos a
  propósito (`bypass_actors: []`), porque el repo tiene un solo administrador:
  eximir al rol de admin habría dejado la regla en un cartel que no frena a la
  única persona que puede saltársela, que es justo el estado que esto venía a
  terminar. Lo único que queda por encima de la regla es **cambiar la regla**,
  que se hace con su porqué escrito y no de pasada.
- **Un job saltado cuenta como aprobado**, y por eso el `if` de Dependabot del
  apartado anterior tiene que seguir en el **paso** y no en el job. Mover ese
  `if` abriría la puerta sin poner nada rojo; el porqué, en
  [`ci.md`](docs/contexto/ci.md).

---

## Qué espera el repo de los skills

Los *skills* que orquestan el trabajo —`/implement`, `/domain-modeling`,
`/wayfinder`, `/code-review`— **vienen de plugins del usuario, no de este
repo**. No los busques aquí: no están, y su ausencia no es un hueco que haya que
rellenar. Lo que el repo aporta es el par de ficheros que esos skills leen para
saber cómo es *este* repo, y eso sí está:

| El skill pregunta | El repo responde en |
|---|---|
| ¿dónde está el issue tracker y cómo se opera? | [`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md) |
| ¿dónde está la documentación de dominio? | [`docs/agents/domain.md`](docs/agents/domain.md) |
| ¿qué comando es la puerta de calidad? | este fichero, [«La puerta de calidad»](#la-puerta-de-calidad) |
| ¿cómo se trabaja al implementar un ticket? | [`CLAUDE.md`](CLAUDE.md) — en un git worktree |

Los dos ficheros de `docs/agents/` están escritos **para un skill, no para una
persona**: son instrucciones operativas, y si cambia una convención del repo hay
que cambiarlas ahí y no solo aquí. Un skill que lea `issue-tracker.md` y escriba
en `.scratch/` no se ha equivocado él: se ha quedado desactualizado el fichero.

Si trabajas sin esos plugins, nada de lo anterior deja de valer: son los mismos
ficheros que necesita cualquier agente para orientarse.

---

## Convenciones

- **Castellano** en todo: código, comentarios, commits, documentación, issues.
  Las excepciones son todas del mismo tipo —texto que escribe GitHub o que
  GitHub lee— y son tres: el `Closes #<n>` del cuerpo de una pull request; el
  asunto de los commits de Dependabot («Bump the dependencias group with 3
  updates»), que viene en inglés y no se puede traducir; y el `LICENSE`, que es
  el texto canónico de MIT y **se cita literal o no es esa licencia** — GitHub
  lo lee para reconocerla ([ADR-0012](docs/adr/0012-repo-publico-con-licencia-mit.md)).
- **El comentario explica el *porqué*, no repite la línea.** Es el estilo de
  pasito y es la razón de que su configuración se entienda un año después. Si un
  comentario se limita a narrar lo que el código ya dice, sobra.
- **Decisiones estructurales → [`docs/adr/`](docs/adr/)**, con el formato de
  pasito: `Status` con fecha, `Owner`, Contexto, Decisión, Consecuencias, y
  **cuándo deja de valer**. Un ADR posterior **revisa** a otro, no lo borra. Los
  que la plantilla trae tomados están listados al final de
  [`CONTEXT.md`](CONTEXT.md#las-decisiones-están-en-docsadr).
- **Ningún dato del sitio duplicado**: dominio, contacto, navegación y titular
  salen de `src/config.ts` (issue #4). Si un dato aparece dos veces, es un bug.
- **Al implementar un ticket se trabaja en un git worktree** — ver
  [`CLAUDE.md`](CLAUDE.md).
