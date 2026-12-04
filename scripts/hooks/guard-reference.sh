#!/usr/bin/env bash
# Safety belt for the CLAUDE.md rule: the reference project is READ-ONLY. It
# publishes a real client's website on every push to `main`, so one careless
# write command during an extraction republishes it. With few permission
# prompts (AFK mode) this hook is the only brake left.
#
# Blocks the command (exit 2) when it mentions the reference path AND also
# writes to it. Reading, copying FROM it and read-only `git` commands pass.
#
# The reference path belongs to each machine and is not in the repo (#50,
# ADR-0012 addendum): it comes from `PORTFOLIO_REF_PATH`, defined in the `env`
# of `.claude/settings.local.json`. That file is also read here directly, and
# not out of gratuitous distrust: that the settings `env` reaches the hook's
# process is an inference from the Claude Code docs, not something they state,
# and if it didn't, this brake would switch itself off without a word.
#
# The local file lives in the main checkout, and tickets are worked in
# worktrees where git doesn't carry it. So it isn't looked up in
# `CLAUDE_PROJECT_DIR` —which per the docs stays on the main checkout inside a
# worktree, but that hasn't been measured— but where git says: a worktree's
# common directory is the main checkout's `.git`, and its parent is the
# checkout itself.
#
# With no path in either place there is no reference to protect and everything
# passes: the right outcome in a clone that has no `pasito-web` next to it.
set -uo pipefail

REF="${PORTFOLIO_REF_PATH:-}"
if [ -z "$REF" ]; then
  project="${CLAUDE_PROJECT_DIR:-.}"
  common=$(git -C "$project" rev-parse --path-format=absolute --git-common-dir 2>/dev/null) &&
    project="${common%/.git}"
  local_json="$project/.claude/settings.local.json"
  [ -f "$local_json" ] && REF=$(jq -r '.env.PORTFOLIO_REF_PATH // empty' "$local_json" 2>/dev/null)
fi
[ -n "$REF" ] || exit 0

cmd=$(jq -r '.tool_input.command // empty')
[ -n "$cmd" ] || exit 0

# A heredoc's text executes nothing: a commit message or a PR body that quotes
# the path is not a write. It is dropped before looking; the line that opens
# the heredoc is kept, because that's where the redirections go.
without_bodies=""
terminator=""
while IFS= read -r line; do
  if [ -n "$terminator" ]; then
    case "${line#"${line%%[![:space:]]*}"}" in "$terminator") terminator="" ;; esac
    continue
  fi
  without_bodies+="$line"$'\n'
  if [[ $line =~ \<\<-?[[:space:]]*[\'\"]?([A-Za-z_][A-Za-z0-9_]*) ]]; then
    terminator="${BASH_REMATCH[1]}"
  fi
done <<< "$cmd"
cmd="$without_bodies"

# The docs name the reference by its variable, so an agent writes
# `rm "$PORTFOLIO_REF_PATH/x"` and the path never appears in the text. It is
# expanded here, in the text, before searching for it; otherwise the documented
# form would be exactly the one that gets through unchecked.
cmd=${cmd//'${PORTFOLIO_REF_PATH}'/"$REF"}
cmd=${cmd//'$PORTFOLIO_REF_PATH'/"$REF"}

case "$cmd" in *"$REF"*) ;; *) exit 0 ;; esac

reason=""

# Verbs that write right onto the path they mention.
if printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_./-])(rm|mv|mkdir|rmdir|touch|tee|ln|chmod|chown|truncate|dd|install|patch)([[:space:]]|$)'; then
  reason="a write verb"
# In-place sed/perl.
elif printf '%s' "$cmd" | grep -Eq '(sed|perl)([[:space:]]+-[^[:space:]]+)*[[:space:]]+-[^[:space:]]*i'; then
  reason="an in-place edit (sed/perl -i)"
# git that isn't read-only.
elif printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_-])git([[:space:]]+-C[[:space:]]+[^[:space:]]+)?([[:space:]]+-[^[:space:]]+)*[[:space:]]+(add|commit|push|rebase|merge|reset|restore|checkout|switch|stash|clean|apply|am|cherry-pick|revert|tag|branch|rm|mv|worktree|gc|prune|remote|config|init|fetch|pull)([[:space:]]|$)'; then
  reason="a git command that writes or rewrites history"
# Redirection into the reference.
elif printf '%s' "$cmd" | grep -Eq ">[[:space:]]*\"?'?${REF//\//\\/}"; then
  reason="a redirection into the reference"
# Package manager: it would write node_modules/ or dist/ there.
elif printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_-])(pnpm|npm|yarn|npx|bun)([[:space:]]|$)'; then
  reason="a package manager"
# cp/rsync whose destination (last argument) is the reference.
elif printf '%s' "$cmd" | grep -Eq '(^|[^[:alnum:]_-])(cp|rsync|scp)([[:space:]]|$)'; then
  last=$(printf '%s' "$cmd" | awk '{print $NF}')
  case "$last" in *"$REF"*) reason="a copy whose destination is the reference" ;; esac
fi

[ -n "$reason" ] || exit 0

cat >&2 <<MSG
Blocked: the command mentions $REF with $reason.
That repo is READ-ONLY (see CLAUDE.md): it publishes a real client's website
on every push to main. Read it and write the result into portfolio-template.
MSG
exit 2
