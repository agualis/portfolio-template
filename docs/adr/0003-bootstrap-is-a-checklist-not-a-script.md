# ADR-0003 — The bootstrap ritual is a checklist a human reads, not a script that substitutes

Status: Accepted (2026-12-03)
Owner: developer

## Context

[#11] turns a copyable repo into a real template, and its technical part is a
question that could be answered in two ways: **how a freshly started site gets
customised**.

What has to be customised is bounded and known: the fields in `src/config.ts`
—domain, identity, contact, owner, navigation—, the `name` in `wrangler.jsonc`
and the one in `package.json`, the Web3Forms key, the JSON-LD `ENTITY_TYPE`,
and deleting the scaffolding the template drags along (the
`TEMPORARY SCAFFOLDING` section of `AGENTS.md`, with the absolute path on the
author's machine, the hook that guards it and its additional directory).

That can be automated. A `scripts/init.mjs` that asks and substitutes is more
comfortable than a list, isn't hard to write, and is what almost every template
you come across does.

The two constraints that drive the decision aren't about comfort:

- **The repo will only be used to start a site twice in the known horizon.**
  This template comes from a single real project (`pasito-web`), and its own
  scope —"backbone only"— was chosen because a template extracted from a single
  project is a guess. With two planned uses there's no sample to know which part
  of the ritual is genuinely repetitive.
- **What has to be filled in changes, and what changes isn't the script.**
  Adding a field to `config.ts` is the most common operation in the repo: #4,
  #8, #9 and #10 all did it. A bootstrap script that asks field by field falls
  short as soon as someone adds one, and **falls short silently**: it doesn't
  fail, doesn't warn, it simply leaves that field unasked and the site gets
  published with the placeholder in place. That's the failure mode this repo
  chases in every other decision (the broken `og:image`, the `tel:` that dials
  the old number, the declared route that was never built), and here we'd be
  introducing it by hand.

A checklist doesn't have the second property. **It can age, but it can't fall
out of sync silently**, because whoever runs it is looking at the file while
reading it: if `config.ts` has a field the list doesn't mention, they see it.
And the list isn't the only defence: the quality gate already catches the
placeholders that matter —`https://ejemplo.com` breaks the domain consistency
check in `scripts/check.mjs`— and `plantilla-sin-renombrar` is written to be
read on the first line of the deploy.

## Decision

**The bootstrap ritual is documentation executed by a person: a list of
numbered steps in the README, with a "what to delete" checklist. There's no
`scripts/init.mjs`, no templates with substitution markers, and no scaffolding
step.**

How many steps there are isn't written here, and the omission is deliberate:
this sentence said "eleven" and then "twelve" in two consecutive tickets, and
both times it had to be edited from another ticket that wasn't about this. It's
the same rule this decision already applied to its own anchors, below — the
list grows and the number goes stale on its own.

With this, the README stops being the template's work list —which is what it
was while it was being built— and becomes written for whoever starts a new
site from it.

**The review trigger is written down, which is the half that's usually
missing:** if, when starting the **third** site, the checklist feels
repetitive, then the script gets written. [#11] recommended the second; it's
moved to the third by its own argument —"two uses are too thin a basis for
automating a ritual"—: the second site is the first moment the list repeats,
and a single repetition is exactly the evidence that isn't enough. With the
third there are two repetitions and, more importantly, there's a record of
**what** was repeated.

## Consequences

### Bootstrapping takes longer, and that's said out loud

Starting a new site from the template costs a work session, not a command. The
README declares it up top, among the things the template does **not** do,
alongside the fact that it brings no content model or design: it's cheaper to
disappoint in the first paragraph than in the third hour of use.

### The checklist inherits a maintenance obligation

Not falling out of sync silently doesn't mean it doesn't age. Two things keep
it honest and are worth keeping in view:

- The `grep`s it offers are **checked against the repo** with their counts
  written down (sixteen references to issues in the code, five placeholders in
  `config.ts`). A count that stops adding up is the signal that the list has
  fallen behind.
- The scaffolding checkbox and the `AGENTS.md` section itself **point to each
  other**, so that deleting one without the other gets noticed.

### What every site born from here inherits

A README that has to be rewritten —it's on the checklist— and no scaffolding
code to maintain or delete. That's the quiet advantage of not having written
the script: there's no useless `scripts/init.mjs` travelling in the repo of
every new site, begging for someone to run it a second time.

### Debts this leaves open

- **The first checkbox is neither automated nor guarded**: deleting the
  `TEMPORARY SCAFFOLDING` section of `AGENTS.md` and, with it,
  `guard-reference.sh`, its hook and the additional directory in
  `.claude/settings.json`. If someone skips it, nothing fails: the site gets
  published with the path of someone else's computer in its documentation. It's
  the weakest point of this decision, and the reason that checkbox goes first
  and with its why written down.
  *Partly paid off by #50*: the path no longer lives in any versioned file and
  `pnpm check` fails if it comes back in, so skipping the checkbox leaves
  leftover scaffolding, not anybody's path. The detail is in the addendum to
  [ADR-0012](0012-public-repo-with-mit-license.md).
- **A full walk-through of the README by someone who hasn't seen the repo is
  unmeasured.** What has been checked is each verifiable claim separately (the
  `grep`s, the links, the anchors, that `pnpm check` comes out green without
  touching anything); what hasn't been done is sitting someone down in front of
  it. Until that happens with the second site, that checkbox in [#11] is
  asserted, not measured.

## When it stops holding

The trigger is in the decision and is repeated here because it's what people
come looking for: **when, starting the third site, the checklist feels
repetitive.** With the third there are two repetitions and, more importantly,
there's a record of **what** was repeated — which is what a script needs to
know so it doesn't fall short.

And two triggers that aren't the usage count:

- **If the template starts being used by someone who didn't write it.** The
  checklist's argument —that it doesn't fall out of sync silently because
  whoever runs it is looking at the file— assumes a reader who understands what
  they're looking at.
- **If `src/config.ts` grows until the list no longer fits in one glance.**
  What keeps the checklist honest is being able to compare it with the file; a
  forty-field list isn't compared any more, it's half-obeyed.

## Verification

- `pnpm check` green with the template untouched, which is what step 1 of the
  ritual promises.
- The checklist's two `grep`s, run against the repo: they give exactly the
  counts the README says they give.
- The README's internal anchors and relative links resolve (the count isn't
  written down: the ritual gains steps and the number goes stale on its own).
- `gh repo view --json isTemplate` → `true`.

[#11]: https://github.com/agualis/portfolio-template/issues/11
