# Issue tracker: GitHub issues

Los tickets de este repo son **GitHub issues**, y se manejan con `gh` desde la
raíz del repo. **No hay markdown local de tickets**: ni `.scratch/`, ni
`docs/tickets/`, ni una lista en el README.

> **Si vienes de `pasito-web`**: allí los issues son ficheros markdown bajo
> `.scratch/<slug>/` y la especificación es `.scratch/<slug>/spec.md`. Aquí
> **no**. El modo de fallar de confundirse es silencioso y caro: escribes la
> especificación en `.scratch/`, el ticket de verdad sigue en GitHub, y nadie
> nota que hay dos fuentes de verdad hasta que están en desacuerdo.

---

## Las operaciones

```sh
gh issue list                          # el frente de trabajo
gh issue list --label harness          # filtrado por área
gh issue list --assignee @me           # lo que tengo cogido
gh issue view <n>                      # leer un ticket entero
gh issue view <n> --comments           # …con la conversación, que suele corregirlo
gh issue create -t "…" -F cuerpo.md    # abrir un ticket
gh issue comment <n> -b "…"            # dejar constancia de una decisión
gh issue close <n> -c "…"              # cerrar a mano, diciendo por qué
gh issue edit <n> --add-label calidad  # retocar etiquetas
```

**Lee siempre los comentarios, no solo el cuerpo.** El cuerpo de un issue se
escribe una vez y envejece; las decisiones posteriores, los recortes de alcance
y las rebanadas que se separaron a otro ticket viven en los comentarios. Es la
diferencia con un fichero markdown, donde la conversación se edita en sitio.

---

## Dónde vive la especificación larga: en un issue paraguas

Cuando una tanda de trabajo necesita más contexto del que cabe en un ticket —el
plan entero, el reparto en fases, lo que deliberadamente queda fuera—, **la
especificación es el cuerpo de un issue paraguas, y los tickets cuelgan de él
como sub-issues**:

```sh
gh issue create -t "Tanda: …" -F spec.md        # el paraguas: la spec es su cuerpo
gh issue create -t "…" -F ticket.md --parent 42 # un ticket de la tanda
gh issue edit 42 --add-sub-issue 43,44          # o enganchar los que ya existen
gh issue view 42                                # muestra sus sub-issues y su progreso
```

Se eligió esto, y no un fichero en `docs/` ni un `.scratch/` reservado para
especificaciones, por una razón concreta: **un fichero de especificación no
tiene por qué estar de acuerdo con los tickets, y acaba no estándolo.** Los
tickets se reparten, se recortan y se cierran en GitHub; el fichero se queda con
el plan del primer día y hay que acordarse de actualizarlo a mano. Un paraguas
no puede divergir de sus hijos porque GitHub le lleva el progreso, y acepta
comentarios donde el plan se corrige al lado del ticket que lo corrigió.

Lo que **no** va en el paraguas:

- **Decisiones estructurales** → un ADR bajo [`docs/adr/`](../adr/). Un issue se
  cierra y deja de leerse; un ADR es la memoria permanente del repo.
- **Lo que se averiguó trabajando** → el fichero de su tema en
  [`docs/contexto/`](../contexto/), indexado desde
  [`CONTEXT.md`](../../CONTEXT.md).

Regla práctica: si algo tiene que seguir siendo verdad cuando el ticket esté
cerrado, su sitio no es el ticket.

---

## Cuando un skill dice «publica esto en el issue tracker»

`gh issue create`. Con `--parent <n>` si forma parte de una tanda que ya tiene
paraguas. El cuerpo va por `-F fichero.md` o `-F -` (desde la entrada estándar),
nunca por `-b` con un texto largo: escapar un cuerpo multilínea en la shell es
una fuente de ruido que no paga.

Etiqueta el ticket al crearlo, con `--label`, usando las etiquetas que el repo
ya tenga: **`gh label list` las lista con su descripción**, y es la consulta que
hay que hacer en vez de inventar una etiqueta nueva o de fiarse de una lista
escrita aquí, que envejecería.

## Cuando un skill dice «trae el ticket relevante»

`gh issue view <n> --comments`. El usuario normalmente pasa el número.

## Cuando un skill habla de «estado» o de «triage»

GitHub solo tiene **abierto** y **cerrado**, y aquí no se inventan etiquetas de
estado para rellenar el hueco. Lo que hay en su lugar:

- **Cogido**: `gh issue edit <n> --add-assignee @me`.
  `gh issue list --assignee @me` es la respuesta a «qué estaba haciendo».
- **En marcha**: la pull request abierta que dice `Closes #<n>` en su cuerpo.
  `gh pr list` es la verdad sobre lo que está a medias; una etiqueta «en
  progreso» solo añade algo que olvidar de quitar.
- **Bloqueado**: la relación nativa, no una frase en el cuerpo:
  `gh issue edit <n> --add-blocked-by <m>`. Sale en `gh issue view`.
- **Terminado**: lo cierra el merge, por la palabra clave en inglés del cuerpo
  de la PR. El porqué, y los dos casos en que no ocurre, en
  [`AGENTS.md`](../../AGENTS.md#al-mergear-el-ticket-se-cierra-solo--pero-la-palabra-clave-va-en-inglés).

---

## Operaciones de *wayfinding*

Las usa `/wayfinder`, que **no vive en este repo** (viene de un plugin del
usuario; ver [«Qué espera el repo de los skills»](../../AGENTS.md#qué-espera-el-repo-de-los-skills)).
Su modelo —un **mapa** con un **hijo** por pregunta abierta— se mapea sobre
GitHub así, sin crear ningún fichero:

| En el modelo del skill | Aquí |
|---|---|
| **Mapa** (notas, decisiones hasta ahora, niebla) | el **issue paraguas** de la tanda: su cuerpo |
| **Ticket hijo** | un **sub-issue** del paraguas (`gh issue create --parent <n>`) |
| **Tipo** (`research` / `prototype` / `grilling` / `task`) | una línea `Tipo:` al principio del cuerpo |
| **Bloqueos** | `gh issue edit <n> --add-blocked-by <m>` |
| **Frontera** | `gh issue view <paraguas> --json subIssues` da los hijos y su estado; de cada candidato abierto, sus asignados y sus bloqueos salen de su propio `gh issue view <hijo>`. Gana el número más bajo que esté abierto, libre y desbloqueado |
| **Coger** | `gh issue edit <n> --add-assignee @me`, **antes** de empezar |
| **Resolver** | la respuesta como comentario (`gh issue comment <n>`), y luego `gh issue close <n>` |
| **Puntero de contexto** | un comentario en el **paraguas**: el resumen en una línea y el enlace al hijo |

Dos avisos sobre esto. El estado de un hijo es `open` o `closed` y nada más, así
que **la respuesta tiene que estar escrita en el comentario antes de cerrarlo**:
el cierre no guarda nada. Y un ticket sin asignar no es necesariamente libre —
mira si hay una PR abierta contra él.
