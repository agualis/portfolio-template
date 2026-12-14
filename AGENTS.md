# AGENTS.md

## What this repo is

**`portfolio-template`**: the **infrastructure backbone** of a static showcase
site (portfolio, freelancer's site, brochure with no CMS or backend). It is a
template, not a project: whatever goes in here has to work for the next site,
not just for the first one.

Stack: **static Astro 7** (pnpm) · **Cloudflare Workers static assets** ·
GitHub Actions · deterministic quality gate on `dist/`.

**Status: the backbone is up** —both gates, the deploy, the legal layer and the
base SEO— and whatever is still open lives in the
[issues](https://github.com/agualis/portfolio-template/issues). The
[README](README.md) is no longer the work list: it is the **bootstrap ritual**
for whoever starts a site from the template, and it reads from that side.

What this repo **deliberately doesn't include** — don't add it without
reopening the decision in an ADR: a content model (each site defines its own
collections) and design or palette (just a minimal, readable layout).

---

## The technical memory is read piecemeal

What was found out while working —and can't be deduced by reading the code—
lives in [`docs/context/`](docs/context/), one file per topic.
[`CONTEXT.md`](CONTEXT.md) is the index: a table of "if you're going to touch
this, read that".

**Open the index and from there the topic you need; not all of them.** Together
they're quite a few thousand tokens —the exact count is kept by CONTEXT.md,
which is the index, and isn't copied here so it doesn't go stale— and no ticket
needs more than one or two. If you're touching code,
the short path is usually the file's own comment, which already links to the
specific topic.

A new finding is written in its topic file. If it becomes a structural
decision, its place is an ADR under [`docs/adr/`](docs/adr/) and only the link
stays in `docs/context/`.

---

## TEMPORARY SCAFFOLDING · The reference project

> **This section is deleted when starting a site from the template** —it's the
> first checkbox of ["What to delete"](README.md#what-to-delete-from-the-template),
> in the README—: it's the map of a project your site needs nothing from. With
> it go `scripts/hooks/guard-reference.sh`, its test
> (`guard-reference.test.mjs`, next to it) and its hook entry in the `hooks`
> block of `.claude/settings.json`.

Almost everything built here is **extracted** from the Terapia Pasito a Paso
site, which is the first real site made with this stack:

- **Local copy:** the one at `$PORTFOLIO_REF_PATH` — each machine has it
  somewhere and declares it once, [below](#how-to-configure-it-on-your-machine)
- **GitHub:** [`agualis/pasito-web`](https://github.com/agualis/pasito-web)

### It is READ-ONLY. Don't write to it.

It's not a style preference: **that repo publishes on every push to `main`**
(`.github/workflows/deploy.yml`, `on: push: branches: [main]`) and serves a
real client's site in production. A careless commit during an extraction
republishes it. Read it, copy what's needed, and write **here**.

The rule has a mechanical brake, because when working with few permission
prompts attention isn't enough: the `scripts/hooks/guard-reference.sh` hook
(`PreToolUse`/`Bash`, wired in `.claude/settings.json`) blocks the command
when it mentions the reference path **and** writes to it. Reading, copying
from it and read-only `git` commands go through.

### How to configure it on your machine

**The reference path doesn't go in any versioned file** (#50): the repo is
public, and a derived site would inherit a directory that doesn't exist on its
machine. It goes in `.claude/settings.local.json`, the personal override that
isn't committed, at the root of the main checkout —the ticket worktrees read
that same file—:

```json
{
  "env": { "PORTFOLIO_REF_PATH": "/path/to/pasito/web" },
  "permissions": {
    "additionalDirectories": ["/path/to/pasito/web"],
    "deny": ["Edit(//path/to/pasito/web/**)"]
  }
}
```

The same path three times, because Claude Code settings don't interpolate, and
each one does one thing:

- **`env`** gives the path a name. The hook reads it and so do you: the docs
  say `$PORTFOLIO_REF_PATH` instead of a path.
- **`additionalDirectories`** lets the agent read pasito without asking for
  permission.
- **`deny`** is the second brake: the hook only watches `Bash`, and the file
  editing tool doesn't go through it. The two leading slashes are those of an
  absolute path in a permission rule.

The hook reads the variable and, if it doesn't get it, the
`settings.local.json` itself; and it treats `$PORTFOLIO_REF_PATH` written in a
command the same as the path, because that's how an agent that has read this
writes it.

**Without that file, the hook stops nothing**, because it doesn't know what to
protect. That's correct in a clone that doesn't have pasito next to it, and
it's the silent failure on a machine that does. Before the first extraction,
check that it brakes, from the root of the main checkout —it writes nothing,
it just asks the hook—:

```sh
echo '{"tool_input":{"command":"touch $PORTFOLIO_REF_PATH/x"}}' | ./scripts/hooks/guard-reference.sh; echo $?
# Blocked: …   2   → it brakes. A 0 means it doesn't know where the reference is.
```

Run it from your terminal: from the agent, the hook sees that same text and
blocks it before it runs, which also proves it brakes. After that, just open
`claude` at the root of this repo.

### Where each thing is in pasito

Paths relative to pasito's root, `$PORTFOLIO_REF_PATH`:

| In pasito | Feeds |
|---|---|
| `package.json`, `astro.config.mjs`, `tsconfig.json` | #1 skeleton |
| `scripts/check.mjs` | #3 deterministic check — **the most valuable piece** |
| `src/config.ts` | #4 single source of truth |
| `src/layouts/BaseLayout.astro`, `src/components/{Header,Footer}.astro` | #4 minimal layout |
| `wrangler.jsonc`, `public/_headers`, `public/_redirects` | #5 Cloudflare |
| `.github/workflows/deploy.yml` | #6 CI |
| `AGENTS.md`, `CLAUDE.md`, `CONTEXT.md`, `docs/contexto/`, `docs/agents/` | #7 harness |
| `src/pages/{aviso-legal,privacidad,cookies}.astro` | #8 legal pages |
| `src/pages/contacto.astro` | #9 contact form |
| `src/pages/robots.txt.ts` | #10 SEO |
| `docs/adr/` | #12 seed ADRs |

**Not ported**: its content collections (`src/content.config.ts`, tailored to
that practice), its palette and fonts, `PaginaFicha.astro`, `WhatsAppFloat`,
`InstagramFloat`, and everything client-specific.

And two warnings about the reference: pasito runs on **Astro 5.18.2** and this
was born on **7.x** — whatever is extracted has to be adapted, not copied
literally (the changes that affect us are listed in #1). Pasito **has no oxlint
or typecheck wired in**: #2 is new work, there's nothing to read there.

---

## The quality gate

**`pnpm check` green before every commit.** It's the only command to remember:
it chains the steps in the table below —which is where they're maintained, in
a single place— and fails on the first one that fails. What each piece runs and
why it was chosen that way, in [ADR-0002](docs/adr/0002-static-gate-on-oxc.md).

| Command | When | Where it runs | What it requires |
|---|---|---|---|
| `pnpm check` | before every commit | locally, and on **every pull request** (`.github/workflows/pull-request.yml`) | lint, format, types, **the `scripts/` tests** (those for `check.mjs` and the one that prevents versioning someone's disk path), build and **regression** on `dist/`: internal links to routes nobody declared (typos), URLs to a host that isn't the site's, `og:image` pointing to a nonexistent file, missing sitemap or `robots.txt`, a `Sitemap:` that doesn't resolve, sitemap URLs outside their canonical form, a space before a punctuation mark in the served text and an external link that doesn't open in a new tab with `noopener`. Pending bootstrap work **warns, doesn't fail**: a route declared but not built, and the template icon not yet replaced. An icon marked `ICON PROVISIONAL` is a **reminder** in both gates and never fails |
| `pnpm check:release` | before publishing | on the **push to `main`**, ahead of the deploy (`.github/workflows/deploy.yml`). **Not in the template itself**: there that workflow runs `pnpm check` and doesn't publish | the same plus **coverage**: every route in `NAV` and `EXTRA_ROUTES` exists in `dist/`. Warnings become failures, so here the placeholder icon blocks publishing |

The asymmetry in the right-hand column is the whole split: a route declared in
`config.ts` that doesn't have a page yet **lets the PR through** and **blocks
publishing**. It's deliberate — that way you can declare the navigation before
writing the pages without having the branch red— and it was checked by seeding
that route: `pnpm check` exits with 0 and a warning, `pnpm check:release` with
1.

And a consequence worth knowing before running anything: **this repo, before
starting a site from it, doesn't pass its own publishing gate** — the icon it
ships is a placeholder with a brake (#35). The one that has to be green on
commit and on every pull request is `pnpm check`; the why and what was seeded,
in [`docs/context/dist-check.md`](docs/context/dist-check.md). For that same
reason, in the template `deploy.yml` doesn't publish and runs `pnpm check`: a
red on its `main` is a real failure, not the icon
([`docs/context/ci.md`](docs/context/ci.md)).

Both share a third script, `pnpm check:pre` —everything the table above lists
except the dist check—, which isn't run by hand: it exists so the two gates
can't diverge when only one is edited. The tests go there —and ahead of the
build— for the reasons explained in
[`docs/context/static-gate.md`](docs/context/static-gate.md).

If something comes out misaligned, don't fix it by hand: `pnpm format` formats
it.

### What each layer checks — and what nobody checks

This is the important part for an agent: **the gate has no opinion on the
markup of `.astro` files**. Oxlint only reads the script block, the
*frontmatter* between `---`; the template is left out, just as in `.vue` and
`.svelte`.

| Layer | What it covers |
|---|---|
| `oxlint` | JS/TS in the *frontmatter* and in `scripts/`. Type-aware rules (via `tsrs`) only reach `.ts` and `.mjs` |
| `oxfmt` | formatting of `.astro` (template included), `.ts`, `.mjs`, `.json`, `.jsonc` (keeps the comments), `.css`. Markdown is left out on purpose |
| `astro check` | types in `.astro`, `.ts` and `.mjs` (including those in `scripts/`): component props, collection schemas, imports that don't resolve, names a module doesn't export |
| Astro 7 compiler | invalid markup: an unclosed tag is a build error |
| `scripts/check.mjs` | internal links, route coverage, domain consistency, the SEO that fails silently (sitemap, `robots.txt`, `og:image`), punctuation spacing in the emitted **text** and the placeholder icon not yet replaced, on `dist/` |
| `node --test` (`pnpm test`) | **`check.mjs` itself**: each of its checks has a failing case and a passing case, on a fake `dist/` built in a temporary directory (`scripts/check.test.mjs`). It's the layer that stops the row above from turning into a safety net that's no longer there without anything going red |
| `node --test` (`pnpm test`) | **the repo as a public template**: no versioned file contains `/Users/<name>/` or `/home/<name>/` (`scripts/machine-routes.test.mjs`, #50). Anything machine-specific goes in `.claude/settings.local.json`. It doesn't look for secrets: that still has no owner ([ADR-0012](docs/adr/0012-public-repo-with-mit-license.md)) |
| **nobody** | **template rules: a11y, attribute order, `<img>` without `alt`**. The only prose rule that does have an owner is punctuation spacing, and it has one because the defect isn't in the `.astro` but in the emitted HTML, which is `check.mjs`'s seam ([`docs/context/legal.md`](docs/context/legal.md)) |
| **nobody** | **the icon's SVG** (`public/favicon.svg`). `oxfmt` doesn't touch `.svg`, Astro copies it without reading it and `check.mjs` only looks inside it for the template marker: an XML comment with a double hyphen invalidates it and the failure doesn't show up until the browser (it happened, see [`docs/context/config-and-layout.md`](docs/context/config-and-layout.md)) |
| **nobody** | **the syntax of `public/_redirects` and `public/_headers`**. Neither the gate nor `wrangler --dry-run`: a garbage line passes both silently (measured, in [`docs/context/cloudflare.md`](docs/context/cloudflare.md)). Errors are reported by Cloudflare on deploy. Their **behaviour** can be observed locally, which is a different thing: `wrangler dev` + `curl`, recipe in [`docs/context/seo.md`](docs/context/seo.md) |
| **nobody** | **whether the CDN really serves what's in `dist/`**. The gate's seam is the disk, and `/robots.txt` is the case where that isn't enough: it exists as a file and could still arrive redirected to `/robots.txt/`. It's measured with `curl` (same recipe) |
| **nobody** | **the YAML in `.github/`**: neither the workflows nor `dependabot.yml`. `oxfmt` doesn't touch `.yml` and the gate doesn't open it: a badly indented workflow passes `pnpm check` and fails on GitHub, and a made-up key in `dependabot.yml` fails nowhere — it only shows up in the bot's log. And the gate **can't** cover the workflows, because what runs it is the workflow itself (see [`docs/context/ci.md`](docs/context/ci.md)) |

Practical consequence: if you write markup, **nothing is going to warn you**
about an `<img>` without `alt` or a `<button>` without an accessible name.
Check it yourself. Same if you touch the two Cloudflare files.

The seam of `scripts/check.mjs` is `dist/`, not the code: it checks what is
really going to be served. Its header explains the two gates and, more useful
for an agent, **what it can't see**. The routes it expects aren't maintained
there: it reads them from `src/config.ts`, which it actually imports — so adding
a page means declaring it in `NAV` or `EXTRA_ROUTES` and nothing else.

---

## Tickets

They live as **GitHub issues in this repo**. There is no local markdown for
tickets.

```sh
gh issue list                 # the work front
gh issue view <n>             # read a whole ticket
gh issue comment <n> -b "…"   # record a decision
```

The rest —where a batch's long spec goes, how status is marked, where to
comment, what does **not** go in a ticket— lives in a single place,
[`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md), which is what
the skills read. Including the warning about how this differs from pasito,
which is where it bites if you come from there.

### On merge, the ticket closes itself — but only with the English keyword

The pull request body opens with the ticket reference, and **it's written
`Closes #<n>`**:

```
Closes #5.

Makes the site deployable on Cloudflare…
```

It used to be the one deliberate exception back when the repo was written in
Spanish; now it's simply consistent with everything else, but the reason behind
it doesn't show: that line isn't prose, **it's an instruction to GitHub**, and
GitHub only recognizes the English keyword set
(`close`/`closes`/`closed`, `fix`/`fixes`/`fixed`,
`resolve`/`resolves`/`resolved`). Written in another language —"Cierra #5"— it
leaves a nice link that **closes nothing**, and the failure mode is the bad
one: the PR is merged, the work lands on `main`, and the ticket stays open
pretending there's work pending. It happened with #5, and the earlier ones
were closed by hand without anyone noticing the automation didn't exist.

A few things worth knowing before relying on this:

- **CI checks that the line is there, but only its form.** The first step of
  `.github/workflows/pull-request.yml` matches the PR body against the nine
  keywords and turns the branch red if none appears. It doesn't check that the
  number is the right ticket, and merely **mentioning** the keyword anywhere in
  the body is enough to pass: a body that discusses this convention passes the
  guard without closing anything. The regex, the forms it was tested with and
  the way out if it ever gets in the way, in
  [`docs/context/ci.md`](docs/context/ci.md).
- **Dependabot is exempt; people's PRs are not.** The step has an `if` on the
  PR author: the bot can't write `Closes #n` —its body describes a bump— and
  without the exemption its updates would be born red forever. Why by author
  and not by `github.actor`, why nobody can exempt themselves by taking that
  name, and why the `if` goes on the step and not on the job, in
  [`docs/context/ci.md`](docs/context/ci.md).
- **It only closes if the PR targets the default branch.** Here they all go to
  `main`, so it doesn't get in the way — but if one day work happens on an
  integration branch, the closing stops happening and goes back to being done
  by hand.

A ticket that doesn't close with the merge —because its *Done when* delegates a
checkbox to another ticket, for example— is closed by hand with
`gh issue close <n> -c "…"`, stating why.

### The merge also deletes the branch, but only GitHub's

The repo has `delete_branch_on_merge` enabled, so when the PR is merged GitHub
deletes its *head* branch. **It can't be deduced by reading the repo** —it's a
GitHub-side setting— and that's why it's written here: without this line, the
usual thing is to leave branches untouched until they pile up, or to run a
`git push origin --delete` that no longer does anything.

What the setting does **not** cover, which is the part you need to know:

- **It only acts on future merges.** Branches already on GitHub don't go away
  on their own: the day the setting was enabled there were sixteen left from
  already-merged tickets, and clearing them is a separate cleanup.
- **It deletes nothing on your machine.** It deletes the branch on GitHub, not
  the local copy or the worktree, so the `ExitWorktree` with `remove` at the
  end of the ticket is still needed. What it saves is deleting the remote
  branch, not the local cleanup.
- **It leaves the local branch tracking a remote that no longer exists.** What
  keeps `git branch -r` clean is `git fetch --prune`, or making it the default
  with `git config fetch.prune true`.
- **A PR closed without merging keeps its branch.** Discarding work isn't the
  same as finishing it, and there the deletion is up to whoever discards it.

### `main` is protected, and that can't be deduced by reading the repo

**There's no direct push to `main`. GitHub rejects it.** Working via pull
request stopped being a habit you had to remember and became a mechanical
requirement: a ruleset on `main` requires the change to come in through a PR
and the `gate` job of `.github/workflows/pull-request.yml` to be **green**.

It's the same kind of setting as the branch deletion above —it lives on
GitHub's side, not in a file here— and that's why it's written down. What
unblocked it was making the repo public: private on the free plan, the two APIs
needed —rulesets and branch protection— answer with a **403** telling you to
pay for Pro or make the repo public. The
whole decision, with what was checked before going public, is in
[ADR-0012](docs/adr/0012-public-repo-with-mit-license.md); how the rule works,
in [`docs/context/ci.md`](docs/context/ci.md).

What changes when working, concretely:

- **The local `pnpm check` is still what saves the round trip**, not what
  authorizes the merge. The difference is minutes: locally it fails in
  seconds, in CI it costs a whole runner cycle. The rule doesn't replace the
  before-every-commit gate; it makes skipping it expensive.
- **A branch that doesn't pass the gate doesn't get in — unless the owner
  says so on purpose.** There's no "merge now and fix it on `main`" habit,
  which is precisely the one that published broken builds: `main` deploys on
  every push.
- **The owner can bypass, but only through a PR.** Since #57 the admin role
  is an exempt actor in `pull_request` mode (`current_user_can_bypass:
  "pull_requests_only"`). Direct pushes, force pushes and deleting `main` are
  still rejected for everyone, the owner included. The only new door is the
  merge button on a PR whose gate is red or missing. It exists for gates that
  fail for reasons unrelated to the code, such as a repo-wide chore with no
  ticket to close. **An agent never uses it**: agents don't merge, and a red
  gate gets fixed, not waved through. Why this isn't the `always` mode that
  was rejected when the rule was created, in [`ci.md`](docs/context/ci.md).
- **A skipped job counts as passed**, and that's why the Dependabot `if` from
  the previous section has to stay on the **step** and not on the job. Moving
  that `if` would open the gate without turning anything red; the why, in
  [`ci.md`](docs/context/ci.md).

---

## What the repo expects from skills

The *skills* that orchestrate the work —`/implement`, `/domain-modeling`,
`/wayfinder`, `/code-review`— **come from user plugins, not from this repo**.
Don't look for them here: they aren't here, and their absence isn't a gap to
fill. What the repo contributes is the pair of files those skills read to know
what *this* repo is like, and those are here:

| The skill asks | The repo answers in |
|---|---|
| where is the issue tracker and how is it operated? | [`docs/agents/issue-tracker.md`](docs/agents/issue-tracker.md) |
| where is the domain documentation? | [`docs/agents/domain.md`](docs/agents/domain.md) |
| which command is the quality gate? | this file, ["The quality gate"](#the-quality-gate) |
| how do you work when implementing a ticket? | [`CLAUDE.md`](CLAUDE.md) — in a git worktree |

The two files in `docs/agents/` are written **for a skill, not for a person**:
they're operational instructions, and if a repo convention changes they have to
be changed there and not just here. A skill that reads `issue-tracker.md` and
writes to `.scratch/` hasn't made a mistake: the file has gone stale.

If you work without those plugins, none of the above stops applying: they're
the same files any agent needs to find its way around.

---

## Conventions

- **English** for everything written to the repo or to GitHub: code,
  identifiers, comments, commits, docs, ADRs, issues, PRs. The exception is
  copy a site visitor sees —rendered page text and the placeholder values in
  `src/config.ts`— and public routes (`/aviso-legal/`, `/contacto/`…), which
  stay in Spanish because the template builds Spanish-language sites. Agents
  reply to the owner in Spanish ([`CLAUDE.md`](CLAUDE.md#language)).
- **The comment explains the *why*, it doesn't repeat the line.** It's pasito's
  style and it's the reason its configuration still makes sense a year later.
  If a comment just narrates what the code already says, it's redundant.
- **Structural decisions → [`docs/adr/`](docs/adr/)**, in pasito's format:
  `Status` with date, `Owner`, Context, Decision, Consequences, and **when it
  stops holding**. A later ADR **revises** another one; it doesn't delete it.
  The ones the template ships with are listed at the end of
  [`CONTEXT.md`](CONTEXT.md#the-decisions-are-in-docsadr).
- **No site datum duplicated**: domain, contact, navigation and owner come from
  `src/config.ts` (issue #4). If a datum appears twice, it's a bug.
- **When implementing a ticket you work in a git worktree** — see
  [`CLAUDE.md`](CLAUDE.md).
