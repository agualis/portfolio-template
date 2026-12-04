# Cloudflare: what was measured when setting up deployment

The decision —**Workers static assets and not Pages**— is structural and lives
in **[ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md)**; the
operational summary is in the header of
[`wrangler.jsonc`](../../wrangler.jsonc), next to the config it describes. What
stays here are the checks, and above all **what is documented and what
isn't**: several of the claims this config rests on were first written from
memory, and when checked **two didn't hold up** — the evaluation order of
`_redirects` and, more costly, the idea that the nameservers don't move. Both
are below with what the docs actually say.

### `wrangler` 4.x accepts the config without a word… and doesn't look at `_redirects`

Verified with `wrangler@4.170.0` and `wrangler deploy --dry-run` (needs no
credentials): it reads `wrangler.jsonc`, resolves `assets.directory`, reports
*"Read 6 files from the assets directory"* and exits without a single warning.
Neither `html_handling` nor `not_found_handling` strikes it as odd, and it
doesn't miss a `main`: an assets-only project is a supported case, not a hack.

Since #38 that "4.x" is no longer a moving target: the version is pinned
exactly in `devDependencies`, so the command is
`pnpm exec wrangler deploy --dry-run` and which one is in use can be read in
`package.json`. The why and what it costs, in [`ci.md`](ci.md).

The valuable part is the limit that came up when checking it. **The *dry run*
doesn't validate `_redirects` or `_headers`.** Measured by seeding a garbage
line in `dist/_redirects`:

```
this is not a valid rule 999 extra
```

wrangler exits with the **same** success output, without warning. That is:
those two files are the only ones in the repo whose syntax **nobody checks**
—neither the quality gate nor the *dry run*—. Parse errors are reported by
Cloudflare in the output of the real deployment, with the site already being
published. It's in the table in AGENTS.md, in the row for what nobody reviews,
because that's where people look.

### The staging `noindex` could be left **active**, and that improves on the reference project

This is the finding that changes the most compared to pasito. There the rule
has the literal host (`https://pasito-web.dadentaku.workers.dev/*`), which is
right for one project and **useless for a template**: it requires the project
name and the account's subdomain, which aren't known until the first
deployment. The first version here left it commented out for that reason,
which meant every site born from the template started with an indexable
staging and a manual task nobody remembers.

There's no need. `_headers` supports **placeholders in the host** (`:name`),
and Cloudflare's documentation has this exact recipe under *"Prevent your
workers.dev URLs showing in search results"*:

```
https://:proyecto.:subdominio.workers.dev/*
  X-Robots-Tag: noindex
```

A `:placeholder` "matches all characters apart from the delimiter, which when
part of the host, is a period (`.`)", so each one covers one label and the
rule matches any `<something>.<something>.workers.dev` with nothing to fill
in. The `.workers.dev` is literal, so it still doesn't travel to the real
domain.

What's documented and what's inference, because the limit matters: Cloudflare
publishes the two-placeholder pattern and says it works for
`*.*.workers.dev`; it does **not** say that a host with one more label won't
match. By the delimiter rule it shouldn't, and that's how it's written in
`_headers`.

**Reproduced later, in #10**, and all three rows came out as expected: with
`wrangler dev` serving `dist/` and `curl -H "Host: ..."`, the `workers.dev`
host gets `X-Robots-Tag: noindex`, the real domain does **not** inherit it
—which is the expensive failure— and a host with three labels doesn't match.
The table and the recipe are in [`seo.md`](seo.md). It still hasn't been
measured against a real deployment, but it's no longer a deduction: it's the
same runtime and the same file.

Two details from the same page worth not discovering by trial and error:
absolute URLs **must start with `https`**, no port is allowed in the rule, and
when matching, the request's port and protocol are ignored.

### The asymmetry behind the cross-domain 301 mistake

Same format, same directory, two different scopes — and this time with the
explicit backing of the docs, not by analogy:

| File | Routes by path | Discriminates by hostname |
|---|---|---|
| `public/_redirects` | yes | **no** — the "Advanced redirects" table marks *Domain-level redirects* as ❌ |
| `public/_headers` | yes | **yes**, with an absolute host or with placeholders |

The `noindex` rule lives off the second row. The usual mistake comes from the
first: the 301 from `ejemplo.com` to the canonical one written in `_redirects`
**doesn't fail, it does nothing**, and the old domain keeps serving a copy of
the site. It's solved with a zone *Redirect Rule* in the dashboard, which isn't
versioned in any file and that's why it's documented in
[ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md).

### The domain cutover: what you don't touch

This applies to any migration and doesn't fit in a redirects file, which is
where it was moved from. What you don't touch is **email**: neither the `MX`
records nor the records that support it, and the email `A` records are **never
proxied** (DNS only), because proxying them is what breaks SMTP. Moving email
to Cloudflare "to keep everything together" is the usual way to take down the
client's mailbox on cutover day.

**The nameservers, on the other hand, do move, and this note used to say the
opposite.** It's the second claim in this file that didn't hold up when
checked: it came from the first version of the reference project's plan, which
was revised later without the change making it here. If the site is served on
the **apex**, Workers *custom domains* require the zone to be on Cloudflare and
the apex doesn't allow a `CNAME` from an external DNS, so there's no way to
leave the zone out. The "only the host record gets repointed" idea holds
**only** if it's served on a subdomain (`www.`) with the zone at another
provider, which is a different decision.

The why and the full operation —which records get recreated and which go DNS
only— are in
[ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md).

### The claim that didn't hold up: evaluation order

Written from memory in the first version of `_redirects`: *"it's evaluated
**before** `html_handling`, so a rule here wins over the trailing-slash
redirect"*. **That isn't documented anywhere** in the static assets pages.
What Cloudflare does say:

- *"Redirects execute before headers"* — that orders `_redirects` against
  `_headers`, not against `html_handling`.
- *"Redirects are always followed, regardless of whether or not an asset
  matches the incoming request"* — suggests a rule isn't skipped because the
  file exists, which isn't the same thing.

So the sentence was removed, and the advice that needed it —**write sources
with a trailing slash**— holds up better without it: if the indexed URL is
`/old-slug/` and the rule says `/old-slug/`, there's no trailing-slash
redirect to compete with and the order stops mattering. It stays on file as
the place to look if a `_redirects` rule ever behaves oddly.

The 307, on the other hand, **is** documented: it appears in the table on the
*html-handling* page (`/file` → `307 to /file/`), in all three slash modes,
and the page offers no option to change it.

### `404.astro` and `not_found_handling` fit together with no configuration

`not_found_handling: "404-page"` looks for a `dist/404.html`. Measured: Astro
treats `404.astro` as a special case and emits it there, **not** in
`dist/404/index.html`, even though the site uses `build.format: "directory"`.
And `@astrojs/sitemap` excludes it on its own —`sitemap-0.xml` has a single
`<loc>`, the homepage—, so there's no need to filter it by hand.

That's why the page exists, and it's work #5 didn't ask for: the option
**without** a `404.html` would be configuration that looks active and does
nothing, which is what this file chases in `image.responsiveStyles`. It
carries `noindex` through `BaseLayout`'s `head` slot, which is that slot's
first real use in the repo. #10 reviewed its text and left it as it was: it's
neutral and promises nothing the template doesn't have, which was exactly the
criterion.

### The `workers.dev` host in `_headers` doesn't trip the check

A near-collision worth keeping on file, because it's fragile by accident and
not by design: `check.mjs` flags any URL with a `.workers.dev` suffix
(`UNPUBLISHABLE_SUFFIXES`), and the `noindex` rule in `public/_headers` has a
`workers.dev` host **on purpose**. They don't clash because `check.mjs` only
opens `.html` and `.xml` files, and `dist/_headers` has no extension.

If the check is ever extended to `_redirects` or `_headers` —the generic
version #3 left pending, "every `_redirects` destination resolves in
`dist/`"—, that host has to be explicitly exempted. Otherwise the gate would
break on the only line in the repo that *must* name the staging domain.

### `oxfmt` does handle `.jsonc` files

`wrangler.jsonc` went into the formatting gate on the first try —from 15 files
to 16— and the formatter **keeps the comments**: the only thing that changed
was adding trailing commas to the last member of each object. It's valid JSONC
and wrangler accepts it. It was worth checking before trusting a file with 40
lines of comments to a tool that could have treated it as strict JSON.
