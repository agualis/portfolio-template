# CLAUDE.md

This file only carries the directives the harness loads as *memory*, and that
is why it is short on purpose: everything in here is paid for in every session,
even the ones that won't touch the code.

The rest of the agent documentation is read **when it is needed**:

| If you are going to… | Read |
|---|---|
| implement a ticket, extract something from pasito, or touch the quality gate | [`AGENTS.md`](AGENTS.md) — how the repo works |
| understand why a technical decision is the way it is | [`CONTEXT.md`](CONTEXT.md), which is an index: it sends you to the one file in [`docs/context/`](docs/context/) you need |
| answer a quick question or make a one-off edit | none of the above |

Don't read `AGENTS.md` "just in case", and don't read all of `docs/context/`:
it is many thousands of tokens and no job needs every topic at once. Open
`CONTEXT.md`, which is the index, and from there the one you need.

## Language

The owner talks to agents in Spanish; reply in Spanish. Everything written to
the repo or to GitHub — code, identifiers, comments, docs, ADRs, commit
messages, issues, PRs — is in English. The exception is copy a site visitor
sees (rendered page text and the placeholder values in `src/config.ts`) and
public routes, which stay in Spanish because the template builds
Spanish-language sites.

## `pasito-web` is read-only

The reference project almost everything is extracted from is `pasito-web`; its
local copy is at `$PORTFOLIO_REF_PATH`, which each machine defines in its
`.claude/settings.local.json`. **Never write to it**: it publishes a real
client's site on every push to `main`. Read it, and write whatever you extract
into this repo. Details, configuration and file map in
[`AGENTS.md`](AGENTS.md).

## Implementing a ticket → worktree

When implementing a ticket (the `/implement` flow), work in a dedicated **git
worktree**: call `EnterWorktree` at the start instead of working on the main
checkout, so several tasks can move in parallel without stepping on each other.
Each worktree branches off `origin/main` (baseRef `fresh`) on its own branch,
under `.claude/worktrees/` (already ignored by git).

When the ticket is done: leave the quality gate green, commit on the worktree's
branch, open the PR with **`Closes #<n>`** on the first line of the body
—GitHub only recognizes the English keyword; the why is in
[`AGENTS.md`](AGENTS.md)— and leave with `ExitWorktree` (`remove` once merged,
`keep` if there is work left). The gate is **`pnpm check`**: lint, format,
types, build and the dist check.

This does **not** apply to quick questions, reviews or one-off edits: only to
the work of implementing a ticket.

## Tickets are GitHub issues

In this repo, via `gh`. **Not** in local markdown under `.scratch/`, which is
the convention of the pasito repo and not this one's. How the tracker is
operated —and where a batch's long spec goes— is in
[`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md), which is the
only place it is written down.
