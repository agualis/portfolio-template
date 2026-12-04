# ADR-0004 — Hosting is Cloudflare Workers static assets

Status: Accepted (2026-12-03)
Owner: developer

## Context

A static showcase site needs somewhere to be served from, and the choice drags
along almost everything else in the template: how it's published, where the
redirects live, what the form can do and what has to be touched on the day of a
domain cutover. That's why it's decided in the backbone and not per site.

The requirements are those of a self-employed professional's site, not an
application's:

- **Publish with a push to `main`**, without a manual step someone has to
  remember.
- **HTTPS and CDN at no cost** and with nothing to administer.
- **301 redirects versioned in the repo.** A site that replaces another arrives
  with a map of old URLs, and that map has to live in git, not in anybody's
  dashboard.
- **Per-host headers**, so the staging domain doesn't get indexed.
- **No server of our own**, which is the decision in
  [ADR-0009](0009-form-is-delivered-by-an-external-service.md).

The classic candidate —FTP to shared hosting, `.htaccess` for the 301s, PHP for
the form— meets the first two halfway and costs a manual deploy. And it drags
in PHP for an endpoint that receives four messages a month.

The part you won't deduce from reading year-old documentation: **Cloudflare
merged Pages into Workers**. `wrangler pages deploy` and `wrangler pages
project create` no longer do what they say —they announce it on the console,
*"Delegating to the latest version of Cloudflare Pages, now part of Cloudflare
Workers"*— and delegate to Workers static assets. The `--force` flag still runs
classic Pages. Cloudflare has **not** announced a deprecation or a shutdown
date for Pages, so there's no forced migration; the direction, on the other
hand, is unmistakable.

The reference project (`pasito-web`) went through this in two steps: it chose
Pages and six weeks later moved to Workers static assets after running into
that message. This template **is born at the destination**, so the decision is
written from the end and the intermediate path isn't inherited.

## Decision

**The site is served as Cloudflare Workers static assets**, configured in
[`wrangler.jsonc`](../../wrangler.jsonc) and published with a plain
`wrangler deploy` from GitHub Actions, with `pnpm check:release` as the gate in
front.

**Staying on classic Pages with `--force` is rejected.** It works today and
changes nothing, but it leaves every site born from here on the path Cloudflare
is abandoning, and the migration would have to be done later anyway — with the
domain already pointing, which is exactly when it gets expensive.

The serious doubt that could have sunk the choice was resolved before making
it: **`public/_redirects` and `public/_headers` work natively in Workers static
assets**, both of them, with the same files in the same place. They're copied
verbatim from `public/` to `dist/` in the build and Cloudflare interprets them
from there. They were the reason this family of hosting beat FTP, so if they'd
been lost in the merge, the decision would be a different one. The limits
Workers imposes according to its docs —2,100 redirects and 100 header rules—
are generous for a showcase site: they haven't been measured and don't need to
be, because a showcase site uses a handful of the former and one of the latter.

Three options in `wrangler.jsonc` aren't the default, and they're commented
there:

| Option | Why not the default |
|---|---|
| `assets.directory: "./dist"` | it's the only thing tying the Worker to the build output |
| `html_handling: "force-trailing-slash"` | it's the CDN side of [ADR-0001](0001-one-canonical-form-per-url.md): the default would serve the same page at `/contacto` and at `/contacto/` |
| `not_found_handling: "404-page"` | without this, Workers serves its generic error page and the project's own goes unused |

## Consequences

### It's published from Actions, not with the dashboard's Git integration

This is the other half of this decision and comes from the reference project,
which reasoned it separately: `dist/` is uploaded by **a GitHub Actions
workflow** with the quality gate in front, not by the Cloudflare dashboard's
Git integration. Three reasons, and the first is what makes it hold for a
template:

- **A token with a single permission is enough** (`Account · Workers Scripts ·
  Edit`) instead of granting OAuth access to the repo. That matters when the
  Cloudflare account belongs to a third party —the client, for example—, which
  is a common case in this kind of job.
- **The gate is a condition for publishing.** `pnpm check:release` runs before
  the deploy, in the same workflow. With the dashboard integration, Cloudflare
  does the building and the gate is left out of the path.
- **The destination lives in `wrangler.jsonc`**, not on the command line or in
  a dashboard form: plain `wrangler deploy`.

The cost, which is accepted: **per-branch *previews* stop being automatic.**
The dashboard integration gives them for free; here they'd have to be set up as
a separate job, and that hasn't been done. For a showcase site reviewed by one
person locally, they haven't been missed.

### The nameservers move, and that's why email becomes part of the operation

This is the expensive consequence, the one you don't see when choosing — and
the easiest to get wrong in writing: the first version of this reasoning, in
the reference project and here, said the nameservers did **not** move, and it
had to be revised. What backs it is a documented Cloudflare requirement plus
the reference project's real cutover, not a measurement from this repo.

Workers *custom domains* **require the DNS zone to be on Cloudflare**, and a
domain's apex doesn't accept a `CNAME` from external DNS. So serving at the
apex —which is what a self-employed professional's site wants— forces moving
the nameservers.

And moving the nameservers of a domain that already has email is the usual way
of taking down the client's mailbox on cutover day. The rule, which fits in no
file in the repo and therefore lives here:

> **Don't touch the MX records and don't proxy the email records.** Recreate on
> Cloudflare the records that support it —the `MX`, the DKIM, and the `A`
> records for `mail`, `autodiscover`, `autoconfig`— with the `A` records set to
> **DNS only**: proxying them is what breaks SMTP. Only the web host gets
> repointed.

The domain stays registered to whoever had it; what changes is who serves the
records. In exchange, Cloudflare does *CNAME flattening* at the apex natively,
so the canonical can be the bare domain without `www`.

### Cross-domain 301s don't go in `_redirects`

`public/_redirects` routes by path and **doesn't discriminate by hostname** —
Cloudflare's *Advanced redirects* table marks *domain-level redirects* as
unsupported. `public/_headers` does, with an absolute host or with
placeholders.

Hence the mistake this template wants nobody to repeat: a 301 from an old
domain to the canonical one written in `_redirects` **doesn't fail, it does
nothing**, and the old domain keeps serving an entire copy of the site. It's
solved with a zone *Redirect Rule* in the dashboard, which **isn't versioned in
any file in the repo**: it's cutover work and has to be noted wherever the rest
of the operation is noted.

### What this choice leaves unwatched

- **Nobody checks the syntax of `_redirects` and `_headers`**: neither the
  quality gate nor `wrangler deploy --dry-run`, which given a garbage line
  exits with the same success output (measured, in
  [`cloudflare.md`](../context/cloudflare.md)). Parse errors are reported by
  Cloudflare with the site already being published.
- **The trailing-slash redirect comes out as a 307, not a 301**, and
  Cloudflare has it hard-wired. It isn't fixed: it's **avoided**, by writing
  the `_redirects` sources with a trailing slash, which is how the URLs with
  real SEO are indexed.

### What every site born from here inherits

- A `wrangler.jsonc` with a `name` that **is annoying on purpose**
  (`plantilla-sin-renombrar`): the Worker's name can't be changed later without
  creating another project, so a plausible-looking name left unrenamed would be
  the silent failure.
- A deploy token with the `Account · Workers Scripts · Edit` permission.
- A staging URL of the form `<project>.<subdomain>.workers.dev`, which **must
  not be indexed**. The `noindex` rule in `public/_headers` covers it with
  placeholders (`https://:proyecto.:subdominio.workers.dev/*`), so it comes in
  active with nothing to fill in — unlike the reference project, which carries
  the literal host and forces editing it after the first deploy.

## When it stops holding

- **If the site needs to run something per request** —an endpoint, an API,
  server-side rendering—, this stops being a static site and the whole choice
  is reopened. There's no `main` or Worker code here: adding it is changing the
  category of project, not extending the config.
- **If Cloudflare announces the deprecation of the `_redirects` and `_headers`
  files** in favour of dashboard-only configuration. They're half the reason
  for this decision; without them versioned in git, FTP with `.htaccess` is
  back on the table.
- **If the site has to be served from someone else's account** that won't
  accept moving the DNS zone. Without a zone on Cloudflare there's no custom
  domain at the apex, and serving on `www.` with a 301 from the apex is another
  decision, with its own ADR.
- **And it doesn't stop holding because of this:** Cloudflare reviving Pages as
  the recommended path. Workers static assets serves the same thing with the
  same files; going back would be work with no gain.

## Verification

- `wrangler deploy --dry-run` (needs no credentials) reads `wrangler.jsonc`,
  resolves `assets.directory` and exits without a single warning: an
  assets-only project is a supported case, not a hack.
- The `noindex` rule with placeholders, reproduced with `wrangler dev` and
  `curl -H "Host: …"`: the `workers.dev` host gets `X-Robots-Tag: noindex`, the
  real domain **doesn't inherit it** —which is the expensive failure— and a
  host with three labels doesn't match.
- `not_found_handling: "404-page"` fits without configuring anything: Astro
  emits `404.astro` as `dist/404.html` and not as `dist/404/index.html`, even
  though the site uses `build.format: "directory"`.

What is **not** measured: a real deploy against a real domain. Everything above
was checked against the Workers runtime locally and against the documentation.
The detail of each check, and the three claims that were written from memory
and had to be verified —one didn't hold up—, in
[`docs/context/cloudflare.md`](../context/cloudflare.md).
