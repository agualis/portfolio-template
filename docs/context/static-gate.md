# The static gate: what was measured when setting it up

The decision is in
[ADR-0002](../adr/0002-static-gate-on-oxc.md). What stays here are the
checks, which are what you can't deduce by reading the configuration.

### The bundler was already from the same family

Before adding anything it's worth looking at what's there: `astro@7.4.14`
depends on **Vite 8.4** and **Rolldown 1.3**
(`node -e "require('astro/package.json').dependencies"`). So half of the
oxc/VoidZero stack —the compiling half— was already inside the framework, and
all that was missing was the reviewing half. Vitest wasn't added: back then
this repo didn't have a single test, and a test runner without tests is exactly
the kind of configuration that looks active that this file chases. When it did
get them —#39— it wasn't added either, and the why is further down, in
["Tests run on `node:test`"](#tests-run-on-nodetest-before-the-build-39).

### `tsrs` doesn't see the *frontmatter* of `.astro` files

This is the fact that decided who checks types. The same error seeded in two
places, with `tsrs@7.1.0-beta.tsrs9`:

| Where `const n: number = "text"` is | `tsrs --noEmit` | `astro check` |
|---|---|---|
| in `src/config.ts` | `error TS2322` | `1 error` |
| in the *frontmatter* of `index.astro` | **no output, exit 0** | `1 error` |

The reason is prosaic: `.astro` isn't an extension `tsc` —or its Rust port—
knows how to open, and `tsconfig.json` includes it in `**/*` without that
changing anything. What reads them is Astro's language server, which is what's
inside `@astrojs/check`.

Two side effects worth keeping on file:

- oxlint's type-aware rules (`"typeAware": true`) inherit the same limit: they
  catch `no-floating-promises` in a `.ts`, and in a `.astro` they catch
  nothing.
- If the `tsrs` dependency is missing, oxlint prints *"Failed to find
  type-aware linter executable"* and **exits with 0**. Verified in a clean
  project with only oxlint installed. It's the worst possible failure mode
  —to stop checking without going red—, and it's the reason the version is
  pinned exactly.

### `oxfmt` silently ignores `.astro` files unless asked

`oxfmt --check` on a `.astro` replies *"Expected at least one target file. All
matched files may have been excluded by ignore rules"*, which sounds like a
`.gitignore` problem and isn't: support exists but it's opt-in. With
`"astro": true` in `.oxfmtrc.json` it starts formatting the *frontmatter* and
the template —from 8 files to 13—. Without that line the template stays
unformatted and nothing warns.

In the same family of surprises: `oxfmt` does format markdown, JSON and CSS,
and it reorders the keys of `package.json` into npm's conventional order
(`sortPackageJson`, on by default). That reordering is the only change it made
to `package.json` when it was adopted.

### oxlint's categories were chosen by trying them

`oxlint -A all -D <category>` on the skeleton, one by one. `correctness` and
`suspicious` came out clean; `perf` produced a false positive; the other three
clash with deliberate decisions in the repo (`sort-keys` against the semantic
order of `config.ts`, `no-undefined` against the documented `return undefined`
of `phoneHref()`, and `nursery`'s `no-undef` against Astro's globals, which it
doesn't know about). The reason for each exclusion is in `.oxlintrc.json`, next
to the exclusion.

What the lint does **not** cover, even though the plugin's name suggests it: an
`import` path that doesn't exist and a name the module doesn't export.
`import/no-unresolved` and `import/named` aren't included in these categories,
so those two cases are caught by the typecheck. Checked by seeding both.

### `astro check` runs with `--minimumFailingSeverity warning`

By default it only fails on errors, and lets warnings through. The threshold is
lowered to `warning` for the same reason as `denyWarnings` in oxlint: whatever
doesn't deserve to break the gate gets switched off with its reason written
down, not left in yellow. The language server's *hints* are still shown
without breaking anything, because they're suggestions, not problems.

### Formatting the template didn't change the page, and that wasn't luck

Adopting `oxfmt` rewrote the skeleton's five files, markup included: it splits
long lines and puts line breaks inside text nodes —exactly what
["Why `compressHTML: true`"](skeleton.md#why-compresshtml-true-and-not-the-default-jsx)
warns a formatter will do on its own—.

Checked by building `dist/index.html` before and after formatting: the HTML
differs by **4 bytes**, two spaces at the start and end of two text nodes
(`<a class="sr-only">` and the copyright `<p>`). Collapsing whitespace the way
the browser does, the two documents are identical; there's no `<pre>` on the
site where those spaces would matter.

If this repo were on the `compressHTML: 'jsx'` that Astro 7 ships by default,
the same formatting would have eaten the spaces between adjacent *inline*
elements, and the failure —visual, silent, without breaking the build— would
have been introduced by the formatting tool. It's the first time that skeleton
decision pays off.

### `astro check` reaches further than it seems: `.mjs` files too

While setting up the gate the question came up of who checks the types of
`astro.config.mjs` and of #3's future `scripts/*.mjs`, which aren't part of
the site. Answer measured with a `scripts/probe.mjs` with `// @ts-check` and
an argument of the wrong type: **all three catch it** —`astro check` (which
went from 8 to 9 files and reported it as `ts(2345)`), `tsrs --noEmit` and
oxlint with `typeCheck`—.

That's why `typeCheck` stays off in `.oxlintrc.json`: it covers nothing
`astro check` doesn't already cover, and turning both on just prints the same
error in two outputs. The redundancy that is kept is the `tsrs --version`
guard at the start of `pnpm lint`, which doesn't check code: it checks that
the engine for the type-aware rules exists, because without it oxlint keeps
exiting with 0.

A detail of `astro.config.mjs` not to be confused: there `astro check` fails
even if the error is a type error, but **not as a diagnostic, rather when
evaluating it** —it loads the config to start up—. A failure in that file
breaks the gate in three places at once, and the message that comes out isn't
the checker's.


### Tests run on `node:test`, before the build (#39)

#39 gave `scripts/check.mjs` something to watch over it, and that added a
fifth step to the chain. Three decisions, with what was measured for each.

**The runner is `node --test`, which comes with the repo's Node.** Zero
dependencies and zero configuration, which is exactly the criterion the rest
of the gate was chosen by
([ADR-0002](../adr/0002-static-gate-on-oxc.md)): deterministic and cheap, and
inheritable by every site born from here without anyone having to understand a
runner. What a third-party one brings —watch mode, test doubles, snapshots,
coverage— isn't needed by a harness that writes four files to a temporary
directory and reads two lists; bringing one in would have needed a
justification, and there wasn't one.

**The step goes in `check:pre`, between `typecheck` and `build`.** Both things
were chosen, and each has its reason:

- *In `check:pre`* and not in `pnpm check`, because of why that script exists:
  that way the regression gate and the release gate can't drift apart when
  only one of them is edited.
- *Before the build* because the tests **don't need `dist/`** —they set up
  their own in a temp dir—, so putting them first means a broken `check.mjs`
  shows up in the 0.2 s they take instead of after building the site. The
  trade-off, in case it ever gets in the way: with the build broken the tests
  run anyway, and that costs those 0.2 s.

Checked that the gate really goes red, which is the half that's usually
missing: with a change seeded in a `check.mjs` message, `pnpm check` exits
with 1 at the test step and **the build never gets to run**.

**Two details that bite when writing the script and the test file:**

- The pattern is quoted (`node --test "scripts/**/*.test.mjs"`) and expanded
  by Node, not the shell. A bare directory does **not** work: `node --test
  scripts/` tries to load `scripts` as a test file and stops with
  `Cannot find module …/scripts` —measured on Node 24.13.0—, because in this
  version positional arguments are patterns and not roots to walk.
- Every `test()` has a `void` in front of it. `test()` returns a promise that
  the runner itself awaits, and the type-aware rule `no-floating-promises`
  flags it as an unhandled promise. It's silenced case by case, with the
  `void` the rule itself suggests, instead of turning it off for test files:
  there a forgotten `await` before an async helper is a real bug, and turning
  off the rule would stop catching it.

What isn't here is what the tests look like inside —the seam that had to be
opened, the harness and what they deliberately don't cover—: that goes with
the piece, in [`dist-check.md`](dist-check.md).

A note on ADR-0002, in case someone compares: its table says `pnpm check` is
"the previous three **and** `pnpm build`", which is what was decided then and
is still true of the pieces the ADR chooses. The living chain is
`package.json` and the gates table in AGENTS.md; a later ADR revises an
earlier one, it doesn't get rewritten.

### `pnpm check` locally isn't `pnpm check` in CI: the generated types

The order of `check:pre` is `lint && format:check && typecheck && test &&
build`, and
from that comes a blind spot that **only shows up in CI**: `lint` runs before
`build`, and there are global types that **the build generates**.

It happened to #10. `src/og-image.ts` used `ImageMetadata`, which Astro
declares in `.astro/types.d.ts`. Locally the gate came out green all twenty
times, because that directory was already there from a previous build. In CI,
with the tree freshly cloned, oxlint stopped with:

```
src/og-image.ts: 'ImageMetadata' is an 'error' type that acts as 'any' and
overrides all other types in this union type.
```

Two things to learn from this, in order of usefulness:

- **The rule for writing code**: in `.ts` and `.mjs` files, Astro's types are
  **imported** (`import type { ImageMetadata } from "astro"`) instead of taken
  from the global. The global is legitimate inside a `.astro` —those are
  checked by `astro check`, which syncs on its own— but in a `.ts` that oxlint
  reads before the build it doesn't exist yet.
- **How to reproduce a CI failure locally**: move the generated types out of
  the way and run the gate again. It's the only way to make the local tree
  look like CI's.

  ```sh
  mv .astro /tmp/astro-generated && pnpm check
  ```

Reordering `check:pre` to build before linting would be the other way out, and
it wasn't taken: it would put the slowest step in front of the three fastest,
and what you'd gain is covering up a case the rule above already handles.
