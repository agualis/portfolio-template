# CLAUDE.md

Este fichero solo trae las directivas que el harness carga como *memory*, y por
eso se queda corto a propósito: todo lo que entra aquí se paga en cada sesión,
incluso en las que no van a tocar el código.

El resto de la documentación de agentes se lee **cuando hace falta**:

| Si vas a… | Lee |
|---|---|
| implementar un ticket, extraer algo de pasito, o tocar la puerta de calidad | [`AGENTS.md`](AGENTS.md) — cómo funciona el repo |
| entender por qué una decisión técnica es la que es | [`CONTEXT.md`](CONTEXT.md), que es un índice: te manda al único fichero de [`docs/contexto/`](docs/contexto/) que te hace falta |
| responder una pregunta rápida o hacer una edición suelta | nada de lo anterior |

No leas `AGENTS.md` «por si acaso», y no leas `docs/contexto/` entero: son
muchos miles de tokens y ningún trabajo necesita todos los temas a la vez. Abre
`CONTEXT.md`, que es el índice, y de ahí el que te toque.

## `pasito-web` es de solo lectura

El proyecto de referencia del que se extrae casi todo es `pasito-web`; su copia
local está en `$PORTFOLIO_REF_PATH`, que cada máquina define en su
`.claude/settings.local.json`. **No se escribe nunca en él**: publica la web de
un cliente real en cada push a `main`. Se lee, y lo que se extraiga se escribe
en este repo. Detalle, configuración y mapa de ficheros en
[`AGENTS.md`](AGENTS.md).

## Implementar un ticket → worktree

Al implementar un ticket (flujo `/implement`), trabaja en un **git worktree**
dedicado: llama a `EnterWorktree` al empezar en vez de trabajar sobre la copia
principal, para que varias tareas avancen en paralelo sin pisarse. Cada worktree
nace de `origin/main` (baseRef `fresh`) en su propia rama, bajo
`.claude/worktrees/` (ya ignorado por git).

Al terminar el ticket: deja la puerta de calidad verde, commitea en la rama del
worktree, abre la PR con **`Closes #<n>` en inglés** en la primera línea del
cuerpo —en castellano GitHub no cierra el ticket; el porqué, en
[`AGENTS.md`](AGENTS.md)— y sal con `ExitWorktree` (`remove` una vez
fusionado, `keep` si queda trabajo). La puerta es **`pnpm check`**: lint,
formato, tipos, build y el chequeo sobre `dist/`.

Esto **no** aplica a preguntas rápidas, revisiones ni ediciones sueltas: solo al
trabajo de implementación de un ticket.

## Los tickets están en GitHub issues

En este repo, con `gh`. **No** en markdown local bajo `.scratch/`, que es la
convención del repo de pasito y no la de aquí. Cómo se opera el tracker —y dónde
va la especificación larga de una tanda— está en
[`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md), que es el único
sitio donde se escribe.
