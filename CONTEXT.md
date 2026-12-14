# CONTEXT.md

The repo's technical memory: what was found out while working and can't be
deduced by reading the code. If something here becomes a structural decision,
its place is an ADR under [`docs/adr/`](docs/adr/) and only the link stays
here, so we don't maintain two copies of the same why. The decisions the
template **already ships with** are all written down: the list is at the end of
this index.

**This file is an index, not the memory.** Each topic lives in its own file
under [`docs/context/`](docs/context/). Read the one you need, not all of them:
in full, this is about 43,000 tokens spread over **eleven** topics, and no job
needs more than one or two.

That figure was measured, not estimated (#59, measured again in #64): the earlier "about 20,000" was
a guess from the byte count and was off by half. It's the difference in input
tokens reported by `claude -p --output-format json` for a one-line prompt with
and without every `docs/context/*.md` appended, on Claude Opus 5.5, in
December 2026. Another model's tokenizer can give a different number.

The count lives only here, and that is on purpose: it was also written in
AGENTS.md and in CLAUDE.md, and all three copies had been out of date for two
tickets when the tenth was added. It is the same bug as a repeated site datum,
only in the documentation.

---

## What to read depending on what you're going to touch

| If you're going to touch… | Read |
|---|---|
| `astro.config.mjs`, `package.json`, `.nvmrc`, `tsconfig.json`, or port something from pasito that runs on Astro 5 | [`astro-7.md`](docs/context/astro-7.md) — what changed from 5.18.2 to 7.4.14 and what bites when adapting |
| the `astro.config.mjs` options: `compressHTML`, `trailingSlash`, images, or the Node floor | [`skeleton.md`](docs/context/skeleton.md) — why each value is what it is; `compressHTML` and the Node floor are pointers to their ADR |
| `src/config.ts`, `BaseLayout.astro`, `Header`/`Footer`, page metadata, the site icon | [`config-and-layout.md`](docs/context/config-and-layout.md) — the single source of truth and what the layout deliberately doesn't include |
| `.oxlintrc.json`, `.oxfmtrc.json`, the lint/format/types/test scripts, or the insides of `pnpm check` | [`static-gate.md`](docs/context/static-gate.md) — what was measured when setting it up, each layer's blind spots and why the tests sit where they do |
| `scripts/check.mjs`, its tests, the declared routes, internal links or the domain check | [`dist-check.md`](docs/context/dist-check.md) — why the seam is `dist/`, what it can't see, and how it is tested |
| `scripts/screenshot.mjs`, or checking a design, a layout or a menu by looking at the built site | [`screenshots.md`](docs/context/screenshots.md) — `pnpm screenshot` at desktop and phone width, and the ways the usual screenshot routes lie |
| `wrangler.jsonc`, `public/_headers`, `public/_redirects`, `404.astro`, the domain or the deploy | [`cloudflare.md`](docs/context/cloudflare.md) — including two claims that didn't hold up when checked |
| `robots.txt.ts`, the sitemap, the JSON-LD, Open Graph or the share image | [`seo.md`](docs/context/seo.md) — the failures that break nothing and just drop you from Google, and what was measured with `curl` against the Workers runtime |
| `.github/workflows/`, `.github/dependabot.yml`, `pnpm-workspace.yaml` or the pnpm version: which gate runs where, the deploy secrets, the ticket-reference guard, the rules protecting `main` or dependency updates | [`ci.md`](docs/context/ci.md) — the two failures CI commits silently, the blind spot the gate can't cover, and what a bump can switch off without turning red |
| the legal pages, the cookie text, or adding analytics or a consent banner | [`legal.md`](docs/context/legal.md) — why "no cookies" is a decision and not a gap, and the extra space Astro prints in the prose |
| `contacto.astro`, the Web3Forms key, the form's RGPD (GDPR) consent or the privacy clauses that hang off it | [`contact-form.md`](docs/context/contact-form.md) — why the key is public, why there's no form without it, and what can only be checked by really sending |

---

## The decisions are in `docs/adr/`

If what you're looking for is **the decision** and not how it was measured, it
is here. These twelve are the decisions the template already ships with, and
each one says **when it would stop holding**, which is the half that is usually
missing:

| ADR | Decides |
|---|---|
| [0001](docs/adr/0001-one-canonical-form-per-url.md) | a single canonical form per URL: `trailingSlash` + `build.format` |
| [0002](docs/adr/0002-static-gate-on-oxc.md) | the static gate on oxc, with types from `astro check` |
| [0003](docs/adr/0003-bootstrap-is-a-checklist-not-a-script.md) | bootstrap is a checklist, not a script |
| [0004](docs/adr/0004-hosting-cloudflare-workers-static-assets.md) | hosting is Cloudflare Workers static assets |
| [0005](docs/adr/0005-no-cms-content-lives-in-git.md) | no CMS: content lives in the repo, and **the client writes, the developer applies** |
| [0006](docs/adr/0006-astro-7-as-the-starting-version.md) | Astro 7 is the starting version, not the reference project's 5 |
| [0007](docs/adr/0007-compresshtml-true-against-astro-7-new-default.md) | `compressHTML: true`: the template stays where Astro 7 no longer is |
| [0008](docs/adr/0008-node-24-one-lts-behind-on-purpose.md) | Node 24, one LTS behind: the hosting sets the ceiling |
| [0009](docs/adr/0009-form-is-delivered-by-an-external-service.md) | no backend: the form is delivered by an external service |
| [0010](docs/adr/0010-no-cookies-and-therefore-no-banner.md) | no cookies and, therefore, no consent banner |
| [0011](docs/adr/0011-cookieless-analytics-is-declared-in-the-repo.md) | cookieless analytics is declared in the repo, and it changes the legal pages |
| [0012](docs/adr/0012-public-repo-with-mit-license.md) | the repo is public with an MIT license, and that is why `main` can be protected |

If you're going to use this template for a client's site, the one to read
before saying yes is **[0005](docs/adr/0005-no-cms-content-lives-in-git.md)**:
it says who this template is the wrong tool for.

---

## Where to write a new finding

In the file of the relevant topic, not here. This index only grows when a topic
is born that doesn't fit any of the ten —and then a row is added, not a
section.
