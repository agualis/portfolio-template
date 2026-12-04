# Issue tracker: GitHub issues

This repo's tickets are **GitHub issues**, and they're handled with `gh` from
the repo root. **There is no local markdown for tickets**: no `.scratch/`, no
`docs/tickets/`, no list in the README.

Issues are written in **English** —title, body and comments—, like everything
else in the repo; see the language convention in
[`AGENTS.md`](../../AGENTS.md#conventions). Some older issues are in Spanish;
leave them as they are. The labels were renamed to English in #59 and the
issues kept them, so an old issue labelled `calidad` now shows `quality`.

> **If you're coming from `pasito-web`**: there, issues are markdown files
> under `.scratch/<slug>/` and the spec is `.scratch/<slug>/spec.md`. Here,
> **no**. The failure mode of mixing them up is silent and expensive: you write
> the spec in `.scratch/`, the real ticket stays on GitHub, and nobody notices
> there are two sources of truth until they disagree.

---

## The operations

```sh
gh issue list                          # the work front
gh issue list --label harness          # filtered by area
gh issue list --assignee @me           # what I've picked up
gh issue view <n>                      # read a whole ticket
gh issue view <n> --comments           # …with the conversation, which often corrects it
gh issue create -t "…" -F body.md      # open a ticket
gh issue comment <n> -b "…"            # record a decision
gh issue close <n> -c "…"              # close by hand, saying why
gh issue edit <n> --add-label quality  # adjust labels
```

**Always read the comments, not just the body.** An issue's body is written
once and ages; later decisions, scope cuts and slices split off into another
ticket live in the comments. That's the difference from a markdown file, where
the conversation is edited in place.

---

## Where the long spec lives: in an umbrella issue

When a batch of work needs more context than fits in a ticket —the whole plan,
the split into phases, what is deliberately left out—, **the spec is the body
of an umbrella issue, and the tickets hang off it as sub-issues**:

```sh
gh issue create -t "Batch: …" -F spec.md        # the umbrella: the spec is its body
gh issue create -t "…" -F ticket.md --parent 42 # a ticket in the batch
gh issue edit 42 --add-sub-issue 43,44          # or attach existing ones
gh issue view 42                                # shows its sub-issues and progress
```

This was chosen, and not a file in `docs/` or a `.scratch/` reserved for specs,
for a concrete reason: **a spec file has no reason to agree with the tickets,
and ends up not agreeing.** Tickets get split, trimmed and closed on GitHub;
the file keeps the day-one plan and someone has to remember to update it by
hand. An umbrella can't diverge from its children because GitHub tracks its
progress, and it takes comments where the plan is corrected right next to the
ticket that corrected it.

What does **not** go in the umbrella:

- **Structural decisions** → an ADR under [`docs/adr/`](../adr/). An issue gets
  closed and stops being read; an ADR is the repo's permanent memory.
- **What was found out while working** → its topic file in
  [`docs/context/`](../context/), indexed from
  [`CONTEXT.md`](../../CONTEXT.md).

Rule of thumb: if something has to stay true once the ticket is closed, the
ticket is not its place.

---

## When a skill says "publish this to the issue tracker"

`gh issue create`. With `--parent <n>` if it's part of a batch that already has
an umbrella. The body goes via `-F file.md` or `-F -` (from standard input),
never via `-b` with a long text: escaping a multi-line body in the shell is a
source of noise that doesn't pay off.

Label the ticket when creating it, with `--label`, using the labels the repo
already has: **`gh label list` lists them with their description**, and it's
the query to run instead of inventing a new label or trusting a list written
here, which would age.

## When a skill says "fetch the relevant ticket"

`gh issue view <n> --comments`. The user normally passes the number.

## When a skill talks about "status" or "triage"

GitHub only has **open** and **closed**, and here we don't invent status labels
to fill the gap. What there is instead:

- **Picked up**: `gh issue edit <n> --add-assignee @me`.
  `gh issue list --assignee @me` is the answer to "what was I doing".
- **In progress**: the open pull request that says `Closes #<n>` in its body.
  `gh pr list` is the truth about what's half-done; an "in progress" label
  only adds something to forget to remove.
- **Blocked**: the native relationship, not a sentence in the body:
  `gh issue edit <n> --add-blocked-by <m>`. It shows in `gh issue view`.
- **Done**: the merge closes it, via the keyword in the PR body. The why, and
  the two cases where it doesn't happen, in
  [`AGENTS.md`](../../AGENTS.md#on-merge-the-ticket-closes-itself--but-only-with-the-english-keyword).

---

## *Wayfinding* operations

Used by `/wayfinder`, which **doesn't live in this repo** (it comes from a user
plugin; see ["What the repo expects from skills"](../../AGENTS.md#what-the-repo-expects-from-skills)).
Its model —a **map** with one **child** per open question— maps onto GitHub
like this, without creating any file:

| In the skill's model | Here |
|---|---|
| **Map** (notes, decisions so far, fog) | the batch's **umbrella issue**: its body |
| **Child ticket** | a **sub-issue** of the umbrella (`gh issue create --parent <n>`) |
| **Type** (`research` / `prototype` / `grilling` / `task`) | a `Type:` line at the start of the body |
| **Blockers** | `gh issue edit <n> --add-blocked-by <m>` |
| **Frontier** | `gh issue view <umbrella> --json subIssues` gives the children and their state; for each open candidate, its assignees and blockers come from its own `gh issue view <child>`. The lowest number that is open, unassigned and unblocked wins |
| **Claim** | `gh issue edit <n> --add-assignee @me`, **before** starting |
| **Resolve** | the answer as a comment (`gh issue comment <n>`), then `gh issue close <n>` |
| **Context pointer** | a comment on the **umbrella**: the one-line summary and the link to the child |

Two warnings about this. A child's state is `open` or `closed` and nothing
else, so **the answer has to be written in the comment before closing it**:
closing stores nothing. And an unassigned ticket isn't necessarily free —
check whether there's an open PR against it.
