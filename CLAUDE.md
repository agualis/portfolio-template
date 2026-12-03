# CLAUDE.md

La documentación de agentes de este proyecto vive en [`AGENTS.md`](AGENTS.md) —
**léela**. Este fichero solo añade las directivas que el harness carga como
*memory*.

## `pasito-web` es de solo lectura

El proyecto de referencia del que se extrae casi todo está en
`/Users/cacaguate/pasito/web`. **No se escribe nunca en él**: publica la web de
un cliente real en cada push a `main`. Se lee, y lo que se extraiga se escribe
en este repo. Detalle y mapa de ficheros en [`AGENTS.md`](AGENTS.md).

## Implementar un ticket → worktree

Al implementar un ticket (flujo `/implement`), trabaja en un **git worktree**
dedicado: llama a `EnterWorktree` al empezar en vez de trabajar sobre la copia
principal, para que varias tareas avancen en paralelo sin pisarse. Cada worktree
nace de `origin/main` (baseRef `fresh`) en su propia rama, bajo
`.claude/worktrees/` (ya ignorado por git).

Al terminar el ticket: deja la puerta de calidad verde, commitea en la rama del
worktree y sal con `ExitWorktree` (`remove` una vez fusionado, `keep` si queda
trabajo). La puerta es **`pnpm check`** desde que el #2 la montó —lint, formato,
tipos y build—; el #3 le añadirá los enlaces internos sin cambiar el comando.

Esto **no** aplica a preguntas rápidas, revisiones ni ediciones sueltas: solo al
trabajo de implementación de un ticket.

## Los tickets están en GitHub issues

En este repo, con `gh`. **No** en markdown local bajo `.scratch/`, que es la
convención del repo de pasito y no la de aquí.
