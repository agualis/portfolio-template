# SEO: what was measured when setting it up

The template's technical SEO —sitemap, `robots.txt`, `canonical`, Open Graph
and JSON-LD— has one trait that sets it apart from the rest of the repo:
**almost everything that can break here breaks without anything failing**. The
build passes, the pages look fine, the gate goes green, and all that happens is
that Google can't find the sitemap or the shared link comes out without a card.
That's why this file is written around failure modes and not around options.

## `/robots.txt` is an endpoint, and that forces checking it on the CDN

There are two chained decisions, and the second one is the surprising one.

The first: `src/pages/robots.txt.ts` is an **endpoint**, not a file in
`public/`. The reason is the `Sitemap:` line, which needs the absolute domain:
in `public/robots.txt` you'd have to write it by hand, and that's the site's
domain a second time. The static version's failure mode isn't dramatic but
it's certain: someone starts a new site from the template, fills in
`SITE_URL`, and robots keeps pointing at `ejemplo.com`'s sitemap forever.

The second: in Astro 6+ **endpoints with an extension in their name are served
only without a trailing slash**, and that's independent of `trailingSlash`
([`astro-7.md`](astro-7.md)). So the whole site uses a trailing slash and
`/robots.txt` is the only exception. The real risk isn't in Astro, which
already does it this way, but in the CDN: `wrangler.jsonc` has
`html_handling: "force-trailing-slash"`, and if that reached files with an
extension, `/robots.txt` would arrive redirected to `/robots.txt/` and no
crawler would read it. The file would be perfect in `dist/` and the whole site
would work.

### Measured, and not against `dist/`

That check **can't be done by looking at files**, which is
`scripts/check.mjs`'s seam. It needs the runtime. It was measured with
`wrangler dev` —which serves `dist/` with the same asset router Cloudflare
uses in production, reading this very `wrangler.jsonc`— and `curl` without
`-L`:

| Request | Response |
|---|---|
| `/robots.txt` | **200**, `text/plain` — no redirect |
| `/robots.txt/` | 404 — there's no second form of the same URL |
| `/sitemap-index.xml` | **200**, `application/xml` |
| `/sitemap-0.xml` | **200**, `application/xml` |
| `/contacto` | **307** → `/contacto/` |
| `/contacto/` | 200 |

The `/contacto` row is what gives the others their value: it proves
`force-trailing-slash` **was active** during the measurement, so the 200 for
`/robots.txt` isn't that of a switched-off option. `html_handling` doesn't
reach files with an extension, and Astro's exception survives the CDN.

Recipe, to repeat it whenever `wrangler.jsonc` or the endpoint is touched:

```sh
pnpm build
pnpm exec wrangler dev --port 8791 &
curl -s -o /dev/null -D - http://127.0.0.1:8791/robots.txt   # 200, no Location
curl -s -o /dev/null -D - http://127.0.0.1:8791/contacto     # 307, with Location
```

**What this isn't**: a deployment. It's the same runtime and the same config,
locally. There's one check left that can only be done with the site published
—the same `curl` against the Workers host or the real domain— and it's the
last step of the bootstrap ritual, in the README. What is settled here is the
design question: the shape of `/robots.txt` doesn't depend on anything that
changes on deploy.

### And while at it, two claims in `cloudflare.md` that hadn't been reproduced

The same setup works for measuring `public/_headers`, which until now was
inference (see [`cloudflare.md`](cloudflare.md), "The staging `noindex`").
With `curl -H "Host: ..."`:

| Request `Host` | `X-Robots-Tag` |
|---|---|
| `miproyecto.micuenta.workers.dev` | `noindex` |
| `ejemplo.com` (the real domain) | **absent** |
| `a.b.c.workers.dev` (three labels) | absent |

The first two rows are that rule's whole contract: staging isn't indexed and
the real domain does **not** inherit the `noindex` —which is the expensive
failure, a published and invisible site—. The third confirms the limit that
was written down there as a deduction: a `:placeholder` stops at the dot, so a
host with one more label doesn't match.

Note the nuance, because the table in AGENTS.md is still true: this doesn't
**validate the syntax** of `_headers` —a garbage line still passes silently—
but **observes its behaviour**. They're different things, and the second is
what we actually wanted to know.

## The JSON-LD: a single `@id`, and the type is chosen

Two things the reference site solved that are worth not rediscovering, and one
that had to be generalised.

**The `@id` is the same on every page** (`<SITE_URL>/#entidad`). That's what
tells Google the twenty pages are about one business and not twenty. The easy
slip is composing it with each page's URL, and then as many entities as pages
get published and none accumulates the authority of the others. That's why
the record is emitted by `BaseLayout` and not by each page.

**A field that isn't known isn't emitted.** A JSON-LD with empty fields is
worse than none: `"telephone": ""` isn't "I don't have a phone", it's a wrong
answer. The mechanism is that `JSON.stringify` drops `undefined` properties, so
loose fields get assigned and vanish on their own. What **can't** be left to
that are objects and arrays: `{ field: undefined }` survives as `{}` and
`[undefined]` as `[null]`. Those are built separately in
`src/structured-data.ts`.

**What had to be generalised is the entity type.** The reference project is a
`LocalBusiness` with address, coordinates, `hasMap` and opening hours, because
it's a centre people go to. **A self-employed professional (*autónomo*) without
premises isn't a `LocalBusiness`**: that type is a business *at a place*, so
Google expects a postal address and opening hours from it — and publishing
their home address is exactly what someone working from home doesn't want. So
the type is chosen in `ENTITY_TYPE` (`Person`, `ProfessionalService` or
`LocalBusiness`) and defaults to `ProfessionalService`, which assumes the
least.

From that comes a rule that **filters even when the value is set**:
coordinates, map, opening hours and `areaServed` are only emitted if the type
is a place in schema.org's eyes, i.e. never for `Person`. It's not
overzealousness: the real case is someone who filled in the whole config and
then changed `ENTITY_TYPE` to `Person`, and has no reason to remember to go and
empty four fields that no longer apply.

**The postal address is the exception**, and it's worth knowing why before
"fixing" it: `address` is a valid property of `Person`, and above all the
address is already published in the footer and in the legal pages as soon as
`CONTACT.address` is filled in. Keeping it out of the JSON-LD alone wouldn't
protect anything —it would be hiding from Google something visible on every
page— so the decision not to publish a home address is made where it can be
made: by leaving that field empty, which is how the template ships.

`OPENING_HOURS` was ported as a **list of slots** and not as the reference's
flat `{ dias, abre, cierra }`, because with a single one you can't say "Monday
to Friday 9 to 2 and Saturday mornings", which is the common case. And the
days are typed in English (`"Monday"`) because writing "Lunes" doesn't break
anything: Google silently discards the whole opening hours block.

## The sharing image: the wiring yes, the image no

#4 left this decision open and it gets closed here: **the template ships the
mechanism and not the image** (the long why is in the header of
`src/og-image.ts`). Without an image neither `og:image` nor `twitter:card` is
emitted, and the card shows title and description, which looks fine. What
looks bad is an `og:image` pointing to a file that doesn't exist: networks
render a broken gap instead of ignoring the tag, and a filler image someone
forgets to replace gets published exactly where it's most visible.

Three things that were measured when wiring it:

- **It goes through `astro:assets` (`getImage`), not a copy in `public/`.**
  That way it's optimised and comes out with a hash in its name, which is what
  makes it cacheable forever under the `/_astro/*` rule in `public/_headers`
  (checked: the response carries `Cache-Control: ..., immutable`).
- **Only the width is requested.** That's the note the reference project left
  and it still holds: if the original doesn't have the height, demanding it
  forces cropping or upscaling. Measured with a 1500 × 500 original and
  `OG_WIDTH = 1200`: it comes out 1200 × 400, uncropped and not upscaled.
- **It's requested as JPEG, the only image in the repo where WebP isn't
  wanted.** Astro converts to WebP by default, and for an image on the page
  that's right; for a social card the risk is asymmetric —you save a few
  kilobytes the visitor never downloads and you can lose the whole card— and
  the failure isn't visible from the site. With `layout: "none"` it also comes
  out as **one** file: without it, Astro generates the `image.layout` width
  set and emits six variants for a tag that has no `srcset`.

## What the gate learned to see (and what nobody sees yet)

`scripts/check.mjs` gained three checks, all three against silent failures and
all three verified by seeding the failure:

| Check | Seeded failure | What comes out |
|---|---|---|
| `og:image` resolves in `dist/` | the hash changed by hand | `og:image points to a file that doesn't exist in dist` |
| `robots.txt` exists and so does its `Sitemap:` | `Sitemap: /sitemap.xml` (the classic mistake, versus the `sitemap-index.xml` that `@astrojs/sitemap` emits) | `robots.txt declares a sitemap that doesn't exist in dist` |
| the sitemap publishes every URL **in its canonical form** | `/contacto` instead of `/contacto/` | `The sitemap publishes a URL that dist/ doesn't serve in that form` |

The third has fine print that explains why it's a separate function and not a
call to `routeFile`: that helper **normalises the trailing slash** —it has
to, because it compares hand-written routes— so it accepts `/contacto`. For a
link that's correct, the CDN redirects and the visitor gets there; for a
sitemap it isn't, because what's handed to Google is a list of 307s. It's the
second half of [ADR-0001](../adr/0001-one-canonical-form-per-url.md).

And what nobody sees yet, which is what has to be reviewed by hand:

- **Whether the JSON-LD tells the truth.** That it has no empty fields is
  checked automatically; that `ENTITY_TYPE` is the right one for the business,
  isn't. A `ProfessionalService` with a home address is valid and is a
  mistake.
- **Google's validator.** The structure was checked by hand for all three
  types, with every optional field set and with none. Running it through
  [Rich Results Test](https://search.google.com/test/rich-results) needs a
  public URL, so it's a bootstrap step and not a gate step.
- **Whether the card looks good.** The `og:image` exists and has the right
  size; whether the image is legible at card size is a judgement no gate
  makes.
