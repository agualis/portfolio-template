# ADR-0001 — One canonical form per URL: `trailingSlash` + `build.format`

Status: Accepted (2026-12-03)
Owner: developer

## Context

A static site can serve each URL in two valid forms: `/sobre-mi` and
`/sobre-mi/`. Astro doesn't force a choice —its default is
`trailingSlash: "ignore"`— and during development both work. The problem
doesn't show up locally: it shows up scattered across production.

With two servable forms, each layer picks its own and they disagree:

- The sitemap publishes one, internal links write the other.
- Google indexes both and treats them as duplicate content.
- The CDN caches both separately.
- And any automated check of internal links has to decide whether `/sobre-mi`
  and `/sobre-mi/` are the same route, without a rule that says so.

That last point is what makes this an infrastructure decision rather than a
matter of taste: the template wants a **deterministic quality gate** that
verifies the site by looking at what is going to be served. Without a canonical
form, that verification has nothing to compare against.

The reference project (`pasito-web`) had already made this decision, and it's
what makes everything else fit together there, so it is kept rather than
reopened.

## Decision

**`trailingSlash: "always"` and `build.format: "directory"`, treated as a
single decision, not as two independent settings.**

```js
trailingSlash: "always",
build: { format: "directory" },
```

Together they produce two effects that hold each other up:

1. The canonical form of every URL **ends in `/`**. It's the only one served.
2. The disk has **the same shape as the URLs**: `/sobre-mi/` maps to
   `dist/sobre-mi/index.html`.

The second one is what pays for the decision. It's what makes it possible to
verify the site **by looking at files in `dist/`** instead of spinning up a
server and crawling it: if a route exists, it exists as a directory with its
`index.html`, and that is checked with a single filesystem call.

They're commented as a single decision in `astro.config.mjs` precisely so that
nobody changes one of the two on their own.

## Consequences

### Three places that have to stay in agreement

This decision doesn't live only in `astro.config.mjs`. It's replicated in:

| Place | What depends on this |
|---|---|
| `astro.config.mjs` | the two options; this is where it's declared |
| Deterministic dist check ([#3]) | route normalisation: which form is considered canonical when comparing internal links against files |
| Cloudflare ([#5]) | the CDN's `html_handling`, which has to serve a single form and redirect the other |

**If one changes, all three must be reviewed.** A CDN configured to serve both
forms undoes the decision without touching the config, and silently.

### The exception: endpoints with an extension in the name

Since Astro 6, endpoints whose name carries an extension (`robots.txt`, the
sitemap files) are served **only without a trailing slash**, and that holds
*regardless* of `trailingSlash`. In other words, the site has a canonical form
with `/` and a handful of exceptions without it.

It isn't a bug and doesn't need "fixing": it needs to be **anticipated** in the
SEO ([#10]) and in the check's route normalisation ([#3]), which would
otherwise flag `/robots.txt` as a malformed route.

### Cost of changing it later

While no site has been published, it's reversible: it's two lines. As soon as a
site publishes URLs, it stops being so — changing the canonical form requires
301 redirects for everything indexed. That's why it's decided in the skeleton
and not left to each site.

For a site born from this template, changing it is a decision that deserves its
own ADR, not an edit to the config.

### What this ADR doesn't decide

It says nothing about `www` or the canonical domain: that comes from
`SITE_URL`, in `src/config.ts`. They're orthogonal decisions made per site.

## When it stops holding

- **While no site has been published**, changing it is free: it's two lines.
  As soon as a site publishes URLs, it stops being free —changing the canonical
  form requires 301 redirects for everything indexed—, and then this isn't
  reviewed: it's inherited. For a site already published, changing it deserves
  its own ADR.
- **If the site ever had to serve both forms** —because of a third-party
  integration that demands slashless URLs, for example—, what falls isn't just
  this decision: it's the gate's seam. Verifying by looking at files in `dist/`
  depends on the disk having the same shape as the URLs.
- **And it doesn't stop holding** because Astro changes its default. The
  default (`"ignore"`) is already different from ours, and that is precisely the
  decision.

## Unblocks

- [#3] — the canonical form is the rule it normalises routes with.
- [#5] — `html_handling` has to replicate this, not invent its own rule.

## Verification

Checked in the skeleton: with `SITE_URL = "https://ejemplo.com"`, the generated
sitemap contains `https://ejemplo.com/` —with a trailing slash— and the home
page comes out as `dist/index.html`. The detail and the rest of the skeleton
checks are in [`docs/context/skeleton.md`](../context/skeleton.md).

[#3]: https://github.com/agualis/portfolio-template/issues/3
[#5]: https://github.com/agualis/portfolio-template/issues/5
[#10]: https://github.com/agualis/portfolio-template/issues/10
