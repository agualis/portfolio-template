#!/usr/bin/env bash
# Cinturón para la regla de CLAUDE.md: el proyecto de referencia es de SOLO
# LECTURA. Publica la web de un cliente real en cada push a `main`, así que un
# comando de escritura distraído durante una extracción la republica. Con pocos
# prompts de permiso (modo AFK) el único freno que queda es este hook.
#
# Bloquea el comando (exit 2) cuando menciona la ruta de la referencia Y además
# escribe en ella. Leer, copiar DESDE ella y los `git` de lectura pasan.
#
# La ruta de la referencia es de cada máquina y no va en el repo (#50, adenda
# del ADR-0012): sale de `PORTFOLIO_REF_PATH`, que se define en el `env` de
# `.claude/settings.local.json`. Ese fichero se lee también aquí directamente,
# y no por desconfianza gratuita: que el `env` de los ajustes llegue al proceso
# del hook es una inferencia de la documentación de Claude Code, no una frase
# suya, y si no llegara este freno se apagaría sin avisar.
#
# El fichero local vive en la copia principal, y los tickets se trabajan en
# worktrees donde git no lo lleva. Así que no se busca en `CLAUDE_PROJECT_DIR`
# —que según la documentación sigue en la copia principal dentro de un
# worktree, pero eso no está medido— sino donde dice git: el directorio común
# de un worktree es el `.git` de la copia principal, y su padre es ella.
#
# Sin ruta en ninguno de los dos sitios no hay referencia que proteger y todo
# pasa: es lo correcto en un clon que no tiene `pasito-web` al lado.
set -uo pipefail

REF="${PORTFOLIO_REF_PATH:-}"
if [ -z "$REF" ]; then
  proyecto="${CLAUDE_PROJECT_DIR:-.}"
  comun=$(git -C "$proyecto" rev-parse --path-format=absolute --git-common-dir 2>/dev/null) &&
    proyecto="${comun%/.git}"
  local_json="$proyecto/.claude/settings.local.json"
  [ -f "$local_json" ] && REF=$(jq -r '.env.PORTFOLIO_REF_PATH // empty' "$local_json" 2>/dev/null)
fi
[ -n "$REF" ] || exit 0

cmd=$(jq -r '.tool_input.command // empty')
[ -n "$cmd" ] || exit 0

# El texto de un heredoc no ejecuta nada: un mensaje de commit o un cuerpo de PR
# que cite la ruta no es una escritura. Se descarta antes de mirar; la línea que
# abre el heredoc se conserva, porque ahí van las redirecciones.
sin_cuerpos=""
fin=""
while IFS= read -r linea; do
  if [ -n "$fin" ]; then
    case "${linea#"${linea%%[![:space:]]*}"}" in "$fin") fin="" ;; esac
    continue
  fi
  sin_cuerpos+="$linea"$'\n'
  if [[ $linea =~ \<\<-?[[:space:]]*[\'\"]?([A-Za-z_][A-Za-z0-9_]*) ]]; then
    fin="${BASH_REMATCH[1]}"
  fi
done <<< "$cmd"
cmd="$sin_cuerpos"

# Los documentos nombran la referencia por su variable, así que un agente
# escribe `rm "$PORTFOLIO_REF_PATH/x"` y en el texto no aparece la ruta. Se
# expande aquí, en el texto, antes de buscarla; si no, la forma documentada
# sería justo la que pasa sin freno.
cmd=${cmd//'${PORTFOLIO_REF_PATH}'/"$REF"}
cmd=${cmd//'$PORTFOLIO_REF_PATH'/"$REF"}

case "$cmd" in *"$REF"*) ;; *) exit 0 ;; esac

motivo=""

# Verbos que escriben justo sobre la ruta que mencionan.
if printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_./-])(rm|mv|mkdir|rmdir|touch|tee|ln|chmod|chown|truncate|dd|install|patch)([[:space:]]|$)'; then
  motivo="un verbo de escritura"
# sed/perl in situ.
elif printf '%s' "$cmd" | grep -Eq '(sed|perl)([[:space:]]+-[^[:space:]]+)*[[:space:]]+-[^[:space:]]*i'; then
  motivo="una edición in situ (sed/perl -i)"
# git que no es de lectura.
elif printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_-])git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?([[:space:]]+-[^[:space:]]+)*[[:space:]]+(add|commit|push|rebase|merge|reset|restore|checkout|switch|stash|clean|apply|am|cherry-pick|revert|tag|branch|rm|mv|worktree|gc|prune|remote|config|init|fetch|pull)([[:space:]]|$)'; then
  motivo="un git que escribe o reescribe historia"
# Redirección hacia la referencia.
elif printf '%s' "$cmd" | grep -Eq ">[[:space:]]*\"?'?${REF//\//\\/}"; then
  motivo="una redirección hacia la referencia"
# Gestor de paquetes: escribiría node_modules/ o dist/ allí.
elif printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_-])(pnpm|npm|yarn|npx|bun)([[:space:]]|$)'; then
  motivo="un gestor de paquetes"
# cp/rsync cuyo destino (último argumento) es la referencia.
elif printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_-])(cp|rsync|scp)([[:space:]]|$)'; then
  ultimo=$(printf '%s' "$cmd" | awk '{print $NF}')
  case "$ultimo" in *"$REF"*) motivo="una copia con destino en la referencia" ;; esac
fi

[ -n "$motivo" ] || exit 0

cat >&2 <<MSG
Bloqueado: el comando menciona $REF con $motivo.
Ese repo es de SOLO LECTURA (ver CLAUDE.md): publica la web de un cliente real
en cada push a main. Léelo y escribe el resultado en portfolio-template.
MSG
exit 2
