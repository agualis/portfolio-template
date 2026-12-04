# ADR-0006 — Astro 7 is the starting version, and the reference project's 5 isn't inherited

Status: Accepted (2026-12-03)
Owner: developer

## Context

Almost everything in this repo was extracted from a real project that runs on
**Astro 5.18.2**. The template could be born there —copy it and have it work
first time— or be born on the current version, **7.4.14**, and pay for the
adaptation.

What drives the decision is the asymmetry of the cost over time. A template has
a different life from a project: every site born from it starts on whatever
version the template brings, and **stays there** until someone decides to
upgrade it. Being born two *majors* behind isn't starting with debt: it's
handing that debt out to every site to come, each with its own pending upgrade.
And the upgrade is cheaper now, with a home page and four pages, than two years
from now across five different repos with real content.

The cost of being born on 7 is concrete and bounded: **what's extracted from
the reference project has to be adapted, not copied verbatim**, and you have to
find out what changed across two *majors*. That finding-out is done once;
copying verbatim postpones it and multiplies it.

## Decision

**The template runs on Astro 7.4.14 (`astro@^7`), and what was learned crossing
the two *majors* is written down so nobody repeats it.**

What this imposes, as a permanent rule of the repo for as long as the
extraction scaffolding exists:

> What comes from the reference project **gets adapted**. A file copied as-is
> from a repo on Astro 5 is suspect by default.

The inventory of 5 → 7 changes, with the detail of each one and how it was
verified, lives in [`docs/context/astro-7.md`](../context/astro-7.md) and **is
not copied here**: it's what turns this decision into something usable rather
than a version number, and keeping it in two places guarantees they diverge.

What does belong to the decision is the **index of what breaks silently**,
because it's the list someone must have read before porting anything from the
reference project. Each row is expanded in that file:

| Change | What it means here |
|---|---|
| `compressHTML` goes from `true` to `'jsx'` | it's pinned explicitly to `true`; it's the only option where Astro moved and the template stayed, and it has its own ADR ([ADR-0007](0007-compresshtml-true-against-astro-7-new-default.md)) |
| Zod comes from `astro/zod`, and it's **Zod 4** | affects any site that defines collections; the template brings none |
| **Removed** in v6: `Astro.glob()`, `emitESMImage()`, `<ViewTransitions />`, *legacy* collections | these are the names an example from the internet or an agent with memories of v5 will write |
| Endpoints with an extension in the name are served **only without a trailing slash** | it's the documented exception in [ADR-0001](0001-one-canonical-form-per-url.md): `/robots.txt` doesn't take a `/` and **isn't a bug** |
| Compiler in Rust, stricter | an unclosed tag is a build error, and invalid nesting is no longer auto-corrected |
| Markdown defaults to Sätteri, and `markdown.remarkPlugins`/`rehypePlugins` are **deprecated** in 7.4.14's own types | if a site needs plugins, the way is `markdown.processor`, not the two old options every example uses |
| `src/fetch.ts` is a **reserved name** | don't create that file |
| `image.responsiveStyles` still exists and still defaults to `false` | it didn't become the default behaviour; and on its own it does nothing without `image.layout` |

The Node floor is set by this version —the `engines` of `astro@7.4.14` as
published on npm says `>=22.23.4`, which is the only source that states it
exactly: the upgrade guides don't cite 7's floor—. The **ceiling** isn't set by
Astro, which has none: it's set by the hosting, and that's another decision
([ADR-0008](0008-node-24-one-lts-behind-on-purpose.md)).

## Consequences

### The strict compiler is an advantage, not a toll

What passed silently in the reference project breaks the build here. That's
exactly what this template wants from all its layers: to break in CI and not in
production. The flip side is measured: an unclosed `<div>` is caught by three
layers at once, one of them the compiler itself.

### There's a path this decision leaves untested

The reference project has things this template deliberately doesn't port
—content collections, its palette, its client components—. They're exactly the
areas that changed most from 5 → 7 (Zod 4, the image service, Markdown). So the
inventory above **covers what was ported, not everything that could be
ported**: the first site that defines collections is going to hit the Zod 4
part untravelled. It's said there; it isn't something to discover.

### Sites born from here inherit a `^7`

With `^7`, *minors* and patches come in, and *majors* don't. Upgrading a
*major* is each site's job, and its own decision: this template doesn't push
improvements down to the repos already born from it (the
[README](../../README.md#what-this-template-does-not-do) says so).

## When it stops holding

- **When Astro 8 comes out.** Then this decision isn't renewed automatically:
  the same reasoning is repeated, and the default answer for the **template**
  is to upgrade —with the inventory of changes written down, as was done
  here—. For an already published site the default answer is the opposite: stay
  put, and upgrade when there's a reason.
- **If a site needs something that only exists in an earlier version.** The
  template isn't downgraded: that site pins its version and writes its own ADR
  explaining why it stays behind.
- **If the Node floor of a future Astro version rises above what the hosting
  preinstalls.** Then the hosting rules and the Astro version is capped by it,
  not the other way round — see
  [ADR-0008](0008-node-24-one-lts-behind-on-purpose.md), which is where that
  criterion lives.

## Verification

- `pnpm check` green on the complete skeleton on 7.4.14: lint, format, types,
  build and the dist check.
- The Node floor, checked with `npm view astro@latest engines` and not deduced
  from the guides.
- `image.responsiveStyles` and its dependency on `image.layout`, verified in
  Astro's own types (`astro/dist/types/public/config.d.ts`) and not by analogy
  with the reference project.
- The effect of `compressHTML` reproduced in this repo with a test page, same
  source and changing only the option — the table is in
  [ADR-0007](0007-compresshtml-true-against-astro-7-new-default.md).

The rest of the inventory is verified **against the official guides** for
[v6](https://docs.astro.build/en/guides/upgrade-to/v6/) and
[v7](https://docs.astro.build/en/guides/upgrade-to/v7/), which is
documentation and not measurement: what has been reproduced by hand is marked
as such in `docs/context/astro-7.md`, and so is what hasn't.
