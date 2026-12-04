# ADR-0002 — The static gate is built on oxc, and the types come from `astro check`

Status: Accepted (2026-12-03)
Owner: developer

## Context

[#2] asks for the static quality gate —lint and type checking— and for
`pnpm check` to be the only command anyone needs to remember. Unlike almost
everything else in this repo, **there's nothing to extract from the reference
project**: `pasito-web` has no linter, and its `@astrojs/check` is declared as
a dependency but no script invokes it. It's a gap, not a port.

A gap like that can be filled with the usual —ESLint plus plugins, Prettier— or
with the ecosystem that's replacing both on speed and on having a single
configuration. Astro 7 has already made part of that decision for us: its
`package.json` depends on **Vite 8 and Rolldown 1.3**, so this repo's bundler
already belongs to that family even though it isn't declared anywhere.

What conditions the rest is a limit you need to know before choosing, not
after: **no JS linter reads the template part of an `.astro` file**. Oxlint
—like ESLint without specific plugins— only sees the script block, the
*frontmatter* between `---`. And general-purpose type checkers don't either: an
`.astro` file isn't something `tsc` or its Rust rewrite know how to open.

## Decision

**The three oxc pieces that exist today —oxlint for lint, oxfmt for
formatting, tsrs as the engine for type-aware rules— and `astro check` as the
real type checker.** Four commands, one that chains them:

| Command | What it runs |
|---|---|
| `pnpm lint` | `oxlint` (configuration in `.oxlintrc.json`) |
| `pnpm format` / `pnpm format:check` | `oxfmt` (configuration in `.oxfmtrc.json`) |
| `pnpm typecheck` | `astro check --minimumFailingSeverity warning` |
| `pnpm check` | the three above **and** `pnpm build`, in that order |

Three decisions inside that table that aren't obvious:

**1. The type checker is `astro check`, not tsrs.** `tsrs` is the Rust port of
`tsc` and is much faster, but **it doesn't see the *frontmatter* of `.astro`
files** —checked: a `const n: number = "text"` inside an `.astro` file slips
past it without a blink, and `astro check` catches it—. And the *frontmatter*
is where almost all the logic of an Astro site lives. A type checker that
doesn't look at most of the code isn't a gate, it's the feeling of a gate.

So tsrs stays, but in its place: it's the engine for the oxlint rules that need
types (`typeAware`), which on `.ts` and `.mjs` files add what `astro check`
doesn't give —`no-floating-promises` and friends are lint rules, not type
errors—.

And it isn't asked for more than that. Oxlint can also serve the compiler's
diagnostics (`typeCheck`), but that would be a second copy of work already
done: `astro check` **does** typecheck `.ts` and `.mjs` files, including those
in `scripts/` that [#3] will bring —checked—. Two checkers over the same files
don't give more coverage, just the same error printed twice.

**2. The order of `pnpm check` is by cost, not by importance.** Lint and format
take milliseconds; `astro check` takes about two seconds; the build, a bit
more. The cheapest fails first.

**3. `oxfmt` has to be asked for `.astro` files explicitly**
(`"astro": true`). Without that line it silently ignores them, and they're
almost all the code in the repo. It's the only piece of this gate that goes
into the template part, and it goes in to format, not to review.

## Consequences

### The split is written down, and with it the gap

What each layer covers is kept in a single place, and it isn't this one: the
living table is in
[`AGENTS.md`](../../AGENTS.md#what-each-layer-checks--and-what-nobody-checks),
because it will grow a row when [#3] adds `scripts/check.mjs`. An ADR records a
decision with its date; it isn't edited every time reality moves on.

What is a consequence of this decision, and has to be accepted with eyes open:
the last row of that table says **nobody**. **Nothing in this gate has an
opinion on the markup**: no a11y, no `<img>` without `alt`. Covering that means
bringing ESLint and `eslint-plugin-astro` into a repo that wanted to live with
a single lint configuration, and that's a separate ticket with its own
decision, not something slipped in here on the quiet.

### A *prerelease* dependency

`tsrs` is at `7.1.0-beta.tsrs9`, **pinned to the exact version** and not with
`^`: it's a *prerelease* and its diagnostics API can still move. Two things
worth knowing about it:

- If the dependency is missing, oxlint warns on the console that it can't find
  the executable and **exits with code 0**. So the type leg of the lint can
  disappear without the gate going red: the worst failure mode a gate can
  have. That's why `pnpm lint` is `tsrs --version && oxlint`. That `--version`
  is the guard: it prints one line and, if the platform binary didn't resolve,
  breaks the chain with an error instead of letting an incomplete green
  through.
- What it contributes today is modest: in this skeleton there are only two
  files that aren't `.astro`. It grows with [#3], which brings
  `scripts/check.mjs`.

If having a *prerelease* in a template bothers you, the way out is to remove
`"typeAware": true` from `.oxlintrc.json` and the dependency: the rest of the
gate doesn't depend on it.

### What every site born from here inherits

The oxlint categories that are in are `correctness`, `suspicious` and `perf`,
and the four that aren't —`pedantic`, `style`, `restriction`, `nursery`— are
out with the measured reason written in `.oxlintrc.json`, not out of generic
caution. Two rules carry a documented exception right there. The criterion for
opening that file is the same as for closing it: **nothing in yellow**
(`denyWarnings: true`), because a warning that doesn't fail gets inherited,
gets ignored, and teaches people to ignore the next one.

Markdown is left out of `oxfmt` (`ignorePatterns`). It isn't sloppiness: the
formatter aligns tables by padding with spaces, and this repo's documentation
is hand-written at 80 columns.

### Debts this leaves open

- **`pnpm check:release` is identical to `pnpm check` today.** The difference
  —requiring every route in `NAV` to exist in `dist/`— is introduced by [#3]
  with `scripts/check.mjs --release`. The script already exists so that [#6]
  can write the CI against a stable name.
- **[#6] has to install dependencies before the gate**: oxlint, oxfmt and tsrs
  are native binaries and resolve per platform (`linux-x64-gnu` in CI,
  `darwin-arm64` locally).

## When it stops holding

- **When the markup needs covering** —a11y, an `<img>` without `alt`—, which is
  the "nobody" row in the table. That means bringing ESLint and
  `eslint-plugin-astro` into a repo that wanted to live with a single lint
  configuration: it's a ticket with its own decision, not something slipped in
  here on the quiet.
- **When oxc can read the *frontmatter* of an `.astro` file.** It's the only
  thing that forces two type checkers today; if tsrs gets there, `astro check`
  becomes the redundant one and the gate gets simpler.
- **If the `tsrs` *prerelease* breaks its API** or stops publishing binaries
  for some platform. The way out is written down and cheap: remove
  `"typeAware": true` and the dependency; the rest of the gate doesn't need it.
- **And it doesn't stop holding** because oxlint doesn't see templates. That
  isn't a defect that gets fixed by waiting: it's the known limit it was chosen
  with, and it's declared in the table in `AGENTS.md`.

## Unblocks

- [#3] — hooks into `pnpm check` and `pnpm check:release`, which already exist.
- [#6] — the CI runs `pnpm check:release`, a single command.

## Verification

Checked by planting one error of each kind and running the four legs
separately (`·` passes, `X` fails):

| Planted error | lint | fmt | types | build |
|---|---|---|---|---|
| (clean) | · | · | · | · |
| `debugger` in the *frontmatter* | **X** | · | · | · |
| type error in an `.astro` file | · | · | **X** | · |
| type error in a `.ts` file | · | · | **X** | · |
| unclosed `<div>` | · | **X** | **X** | **X** |
| `throw` in the *frontmatter* | · | · | · | **X** |
| disastrous indentation | · | **X** | · | · |
| `import` of a non-existent file | · | · | **X** | · |
| name the module doesn't export | · | · | **X** | · |

The two most telling rows are the ones that aren't in the column you'd expect:
the broken `import` is caught by the **typecheck**, not the lint
—`import/no-unresolved` isn't in with these categories—, and the unclosed
`<div>` is caught by three layers at once, one of them Astro 7's own compiler.

The detail of how each thing was measured is in
[`docs/context/static-gate.md`](../context/static-gate.md).

[#2]: https://github.com/agualis/portfolio-template/issues/2
[#3]: https://github.com/agualis/portfolio-template/issues/3
[#6]: https://github.com/agualis/portfolio-template/issues/6
