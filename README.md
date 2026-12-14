# portfolio-template

Starter template for static showcase sites (portfolios, freelancer sites,
informational brochures with no CMS or backend): **static Astro 7** +
**Cloudflare Workers static assets**, with a deterministic quality gate and the
legal and contact layer any Spanish *autónomo* (self-employed) site needs.

It's used with GitHub's **"Use this template"** button —which gives you a clean
repo, without inheriting this history— and then you follow the ritual below.

## What this template does NOT do

This comes before the list of virtues on purpose: it's cheaper to disappoint
here than in the third hour of use.

- **It doesn't include a content model.** No collections, no schemas, no blog.
  It ships a home page and the legal pages; each site defines the rest of the
  structure. If you need profiles, a catalogue or posts, that's your work from
  scratch —with the advantage that the quality gate will already watch them.
- **It doesn't include a CMS, and that decides who can edit the site.** The
  content lives in the repo and is published with a commit, so the editing
  model is **"the client writes, the developer applies"**. It doesn't show on
  any screen and it's what makes this template useless for some jobs: if your
  client wants to publish themselves, or the content changes every week, this
  isn't what they need. The four cases where this template is the wrong tool
  are in [ADR-0005](docs/adr/0005-no-cms-content-lives-in-git.md), and it's
  worth reading them **before** taking the job.
- **It doesn't include a design or palette.** Just a minimal, readable layout,
  with no custom fonts, no UI components and no token system. A freshly started
  site looks plain and bland, and that's expected.
- **It doesn't include the full icon set.** It ships one placeholder
  (`public/favicon.svg`) and one tag, and that's it: no `favicon.ico`, no
  `apple-touch-icon` that iOS uses on the home screen, no
  `manifest.webmanifest`. The first two are a file and a line when they're
  needed; the last one isn't considered. And the one it does ship **has to be
  replaced**: the publishing gate won't let it through
  ([The site icon](#the-site-icon)).
- **The legal texts are not legal advice.** They haven't been reviewed by
  anyone who knows the law. The details, and the cases where they're simply not
  enough, in [the section further down](#the-legal-layer-is-a-starting-point-not-legal-advice).
- **It isn't a `create-*` or a published package.** There's no installer and no
  updates: what you take is a copy, and from the first commit it's your repo.
  Improvements made here later **don't flow down** to your site.
- **Bootstrap is manual, and that's a decision.** There's no `scripts/init.mjs`
  that asks and substitutes; there's a checklist a human reads, so starting a
  site from the template costs a work session and not a command. The why —and
  the trigger that would get the script written— is in
  [ADR-0003](docs/adr/0003-bootstrap-is-a-checklist-not-a-script.md).

## What it does include

- Static Astro 7 on pnpm ([ADR-0006](docs/adr/0006-astro-7-as-the-starting-version.md)),
  with `trailingSlash` and `canonical` consistent end to end
  ([ADR-0001](docs/adr/0001-one-canonical-form-per-url.md)).
- Two deterministic quality gates —**`pnpm check`** before every commit and
  `pnpm check:release` before publishing— that catch the failures of a static
  site that break nothing and only show up in production. What each one
  requires is maintained in a single place, and this isn't it: the table is in
  [`AGENTS.md`](AGENTS.md#the-quality-gate) and the why in
  [ADR-0002](docs/adr/0002-static-gate-on-oxc.md).
- Deploy to Cloudflare with a push to `main`, with the gate in front
  ([ADR-0004](docs/adr/0004-hosting-cloudflare-workers-static-assets.md), which
  includes what **not** to touch when moving a domain that has email).
- Dependencies update themselves, **grouped**, so a batch is one or two pull
  requests and not eleven, with the gate in front of each one
  ([`.github/dependabot.yml`](.github/dependabot.yml)). *Majors* arrive
  separately, which is how they should be read. There's one GitHub setting you
  do have to turn on yourself: [security
  alerts](#dependencies-update-themselves-security-alerts-dont).
- `src/config.ts` as the single source of truth: navigation, footer, legal
  pages, JSON-LD and form all come from there.
- Legal notice, privacy, cookies, a contact form **with no backend**
  ([ADR-0009](docs/adr/0009-form-is-delivered-by-an-external-service.md)) and
  RGPD (GDPR) consent. No cookies and therefore **no banner**
  ([ADR-0010](docs/adr/0010-no-cookies-and-therefore-no-banner.md)).
- **Cookieless** analytics ready to plug in with a token, and the legal
  paragraphs that today say this site doesn't measure audience change with it
  ([ADR-0011](docs/adr/0011-cookieless-analytics-is-declared-in-the-repo.md)).
- Base SEO: sitemap, `robots.txt`, `canonical`, Open Graph and JSON-LD.
- The orientation layer for AI agents ([`AGENTS.md`](AGENTS.md),
  [`CONTEXT.md`](CONTEXT.md) + [`docs/context/`](docs/context/),
  [`docs/adr/`](docs/adr/)).

---

## The bootstrap ritual

This table is the index for the rest of the README: each step links to the
section that explains it, and they're done top to bottom. **The end goes in
that order and no other** —the gate being green is a requirement for the
deploy— and what's in the last row **doesn't exist until the site is
published**.

<!-- Don't write here how many steps there are, or how many checks there are at
     the end, or refer to a step by its number: the table gains rows and the
     figure goes stale on its own, and then it has to be fixed from a ticket
     that wasn't about this —it already happened twice in a row—. References
     cite the section and are linked, which is what gets you there. The why,
     in ADR-0003. -->

| # | Step | Where it's explained |
|---|---|---|
| 1 | Get the repo running and see the gate green **before touching anything** | [Before you start](#before-you-start) |
| 2 | Fill in `src/config.ts` | [First and almost only](#first-and-almost-only-srcconfigts) |
| 3 | Rename the project in `package.json` and `wrangler.jsonc` | [Rename the project](#rename-the-project) |
| 4 | Decide the two SEO things that have no good default | [SEO](#seo-two-decisions-and-one-check) |
| 5 | Replace the placeholder icon the template ships with | [The site icon](#the-site-icon) |
| 6 | Read the three legal pages and check they tell the truth about your business | [The legal layer](#the-legal-layer-is-a-starting-point-not-legal-advice) |
| 7 | Sign up for Web3Forms and paste the key | [The contact form](#the-contact-form) |
| 8 | Plug in the cookieless analytics, if you want to know how many visits you get | [Cookieless analytics](#cookieless-analytics) |
| 9 | Write the home page and whatever pages the site needs | [Writing the pages](#writing-the-pages) |
| 10 | Delete the template's scaffolding, and write the vocabulary only you can write | [What to delete from the template](#what-to-delete-from-the-template) |
| 11 | `pnpm check` green | [Before you start](#before-you-start) |
| 12 | Add the two CI secrets, turn on Dependabot alerts and publish | [Publishing](#publishing-the-two-ci-secrets) |
| 13 | The checks that only exist with the site live | [With the site published](#what-can-only-be-checked-with-the-site-published) |

**Two can be skipped, and only those two.** The
[Web3Forms](#the-contact-form) one, if the site won't have a form: without a
key, `/contacto/` shows the email address and says the form isn't configured.
And the [analytics](#cookieless-analytics) one, if you don't need the data:
without a token, the site measures nothing and its legal pages say it doesn't.
Both are valid states and not half-fixed errors: it's the difference between an
optional thing that's missing and an optional thing that's set up wrong.

---

## Before you start

The first thing is to have the repo in front of you. **"Use this template"
creates your repo on GitHub, but doesn't download it**: you have to clone the
one it just created for you —yours, not this one.

```sh
git clone git@github.com:your-user/your-repo.git
cd your-repo
```

And what you need installed:

- **Node 24** — the *major* is pinned in [`.nvmrc`](.nvmrc), so with `nvm`
  `nvm use` is enough. The floor the repo accepts is Node 22.23.4 (`engines` in
  [`package.json`](package.json)).
- **pnpm**, pinned by `packageManager`. With Corepack enabled
  (`corepack enable`) you don't have to install it by hand. If you already
  have pnpm installed globally it has to be on **the same major as
  `packageManager`**: an older one tries to switch itself to the pinned
  version and can fail
  ([`docs/context/ci.md`](docs/context/ci.md)).
- A **Cloudflare account**, to
  [publish](#publishing-the-two-ci-secrets) —and for
  [analytics](#cookieless-analytics), if you want it—. You don't need it until
  then.
- Optional, but recommended: an account at
  [web3forms.com](https://web3forms.com) for the form.

```sh
pnpm install
pnpm check
```

**That first `pnpm check` has to come out green with the template untouched**,
and that's the reason to run it before editing anything: if it fails here, the
problem is your environment —Node version, half-done install— and not your
work. Finding out now costs a minute; finding out after three hours of changes
costs the afternoon.

`pnpm check` is the only command to remember: it goes before every commit and
it's what runs on every pull request. What it chains and what it requires is in
[`AGENTS.md`](AGENTS.md#the-quality-gate), which is where it's maintained.

```sh
pnpm dev       # local server at http://localhost:4321
pnpm format    # if the gate complains about formatting, don't fix it by hand
```

## First and almost only: `src/config.ts`

[`src/config.ts`](src/config.ts) is the site's single source of truth: the
navigation, the footer, the `canonical`s, the JSON-LD, the three legal texts
and the form's recipient all come from there. **90% of a site's customization
lives in this file**, and it's the one worth reading in full —it's commented
field by field— before writing anything.

What you must fill in:

| Constant | What it is |
|---|---|
| `SITE_URL` | the canonical domain, without `www` and without a trailing slash. Leaving it as `https://ejemplo.com` shows in production: the sitemap and the `canonical`s come from here |
| `SITE` | name, short name and the sentence that shows up in Google |
| `CONTACT.email` | the inbox. It's the only mandatory contact field |
| `OWNER` | legal name and NIF (Spanish tax ID), which is what the LSSI (Spain's e-commerce law) requires and what fills in the legal notice |
| `NAV` | the navigation. Declaring a route here is what makes the gate require that page to exist |

And a rule worth understanding before fighting with the file: **every value
that comes written in is a placeholder, and whatever doesn't apply gets
deleted**. The optional fields are meant to be missing —address, phone,
coordinates, opening hours, social links— and the templates handle their
absence without printing empty gaps. A practice with a street-front premises
publishes its address; an illustrator who works from home doesn't want to
publish hers, and the template shouldn't push her to. That's why several
optional fields come **commented out** and not empty: a placeholder someone
forgets to delete ends up published, and a commented one simply doesn't exist.

The why of the file's shape, and what the layout deliberately doesn't include,
in [`docs/context/config-and-layout.md`](docs/context/config-and-layout.md).

## Rename the project

Two files, and the second matters more than it seems:

1. **[`package.json`](package.json)** → `name` and `description`. It's
   cosmetic: the package is private and isn't published.
2. **[`wrangler.jsonc`](wrangler.jsonc)** → `name`, which comes as
   `template-not-renamed`. **This is not cosmetic.** It's the Worker's name,
   that is, the project's name on Cloudflare, and it's what can't be changed
   later without creating another project. The value is written to be
   annoying: without renaming, the site is published at
   `template-not-renamed.<subdomain>.workers.dev` and you can read it in the
   first line of the deploy output.

## SEO: two decisions and one check

The sitemap, `robots.txt` and the `canonical`s come out of `SITE_URL` on their
own: there's nothing to do with them besides filling in the domain. What
**can't** be left at the default are two things in
[`src/config.ts`](src/config.ts) and [`src/og-image.ts`](src/og-image.ts):

1. **`ENTITY_TYPE`** — what this site is for Google: `Person` (someone offering
   themselves), `ProfessionalService` (a named service, with or without
   premises) or `LocalBusiness` (a business people go to). It comes as
   `ProfessionalService`, which assumes the least. Choosing `LocalBusiness` by
   inertia —it's what almost every example you find uses— makes Google expect
   a postal address and opening hours from a freelancer who works from home.
2. **The share image.** The template ships the wiring and not the image, on
   purpose: without it the card shows title and description, which looks fine,
   and a placeholder nobody replaces gets published exactly where it's most
   visible. To add it: create `src/assets/` —in `src/` and not in `public/`,
   which is what puts the image into Astro's pipeline— drop the file there, and
   change the two lines at the end of [`src/og-image.ts`](src/og-image.ts):
   uncomment the `import` **and** replace the `undefined` in `OG_IMAGE` with
   the imported name, keeping the type annotation. Both, not just the first:
   with the import uncommented and the constant still `undefined` there's no
   image and there is an unused import. The file explains it in its header,
   dimensions included.

If there's a street-front premises, also: `CONTACT.address`, `postalCode`,
`coords`, `mapsUrl` and `OPENING_HOURS`. All optional, and whatever is missing
simply isn't published — a JSON-LD with empty fields is worse than none.

The check in this section's title can't be done yet: it needs the site live
and it's among
[the ones that can only be checked by publishing](#what-can-only-be-checked-with-the-site-published).

## The site icon

The template ships **a placeholder icon** in
[`public/favicon.svg`](public/favicon.svg): a square with a ring, in the same
grey as everything else. It's the only placeholder that ships **in place** —the
ones in `config.ts` are commented out and the share image isn't shipped—, and
that's why it has its own step in the ritual: if nobody touches it, it gets
published.

To put yours in: drop your SVG at `public/favicon.svg`, **with that name**.
There's nothing else to touch; the tag is already emitted in
[`BaseLayout.astro`](src/layouts/BaseLayout.astro) and points to that fixed
path.

And the gate won't let you forget it. The template's file has a comment inside
that starts with `ICON NOT REPLACED`, and as long as that text is there:

| Command | What happens |
|---|---|
| `pnpm check` | comes out **green** and counts it as pending |
| `pnpm check:release` — that is, the deploy | **fails**, and nothing gets published |

Replacing the file takes the marker with it, which is the usual case. If
instead of replacing it you edit it —changing its colour to try it out—, delete
that comment yourself: it's what the gate reads, not the drawing.

**If the icon you ship is temporary** —cropped from the client's raster logo
while the vector one arrives—, say so inside it with a comment that contains
`ICON PROVISIONAL`, and replace the template's file as usual:

```svg
<!-- ICON PROVISIONAL · cropped from the raster logo; replace with the vector one. -->
<svg …>…</svg>
```

Both gates print it as a **reminder** and neither fails on it, so the deploy
goes through and the pending replacement stays visible on every run. Leave the
issue that asked for the icon open until the final one is in.

**If your site isn't going to have an icon**, delete the file **and** the
`<link rel="icon" …>` line in the layout. Both: with only one of the two,
`pnpm check` fails on every page for linking to a route that doesn't exist.
It's deliberate — a `<link>` pointing to nothing is worse than not having the
tag.

### One tag, and what's left out

The template emits **a single** tag, the `favicon.svg`. With that, Chrome,
Firefox and Edge paint the icon. What is **not** verified here is Safari: its
support for SVG in `rel="icon"` has changed from version to version and hasn't
been measured against a real Safari, so if your audience is on Macs and
iPhones, treat it as a gap and fill it. Each one is a file in `public/` and, at
most, a line in the layout:

- **`favicon.ico`**, 32×32, for whoever requests `/favicon.ico` by default —
  old browsers, RSS readers, the odd bot—. Right now that route returns 404,
  measured against the Cloudflare runtime. It's the only one of the three that
  does **not** need a tag: it's requested on its own.
- **`apple-touch-icon.png`**, 180×180, which is what iOS uses on the home
  screen; without it, it uses a screenshot of the page. It needs its line:
  `<link rel="apple-touch-icon" href="/apple-touch-icon.png" />`.

The template ships neither of them, and the reason is the same one the icon it
does ship has a brake: a placeholder icon nobody replaces gets published, and
two more files are two more placeholders to watch. Prefer a documented gap to
a forgotten placeholder.

And what it doesn't ship **even as a gap** is a `manifest.webmanifest`: it's
the door to a site installable as an app —name, colours, icons in every size,
splash screen— and a showcase site isn't that.

## The legal layer is a starting point, not legal advice

The template ships the three pages every Spanish *autónomo* site needs
—[legal notice](src/pages/aviso-legal.astro),
[privacy](src/pages/privacidad.astro) and
[cookies](src/pages/cookies.astro)— filled in from `OWNER` and `CONTACT` in
[`src/config.ts`](src/config.ts). You fill in the config once and the three
texts stay consistent with each other, which is exactly where everyone gets it
wrong when copying texts from another site: the NIF gets updated in one of the
three and the other two keep lying for years.

That said, and it's not a courtesy formula:

> **These texts are a technical starting point, not legal advice.** They have
> had no legal review. The template provides the structure and the wiring, not
> the validity: making them tell the truth about the real business and the
> real data processing is the responsibility of whoever publishes the site. If
> the site processes health data, takes payments online, sends a newsletter or
> shares data with third parties, these texts are **not enough** and someone
> who knows should review them.

So what the ritual asks for here is **reading all three top to bottom** with
the config already filled in, in `pnpm dev`, checking sentence by sentence that
what they say is true of your business. It's not a formatting review: it's the
only thing that turns three templates into three texts of your own.

### The default path is cookieless

The template is born with **cookieless analytics → no consent banner**, and the
cookie policy is a short text explaining exactly that.

The moment to decide it is **before** plugging in Google Analytics, not after
someone asks for a banner. If a site adds analytics with cookies, what comes
with it is new work and not a tweak: rewriting the cookies page, implementing
the banner **and blocking before consent**, and allowing consent to be
withdrawn just as easily. It's a ticket, and if the decision is reopened, it's
reopened with an ADR. The details are in
[`docs/context/legal.md`](docs/context/legal.md).

What **does** fit without reopening anything is knowing how many visits you
get: that's solved with analytics that doesn't write to the device, and it
comes ready to plug in at [its own step in the ritual](#cookieless-analytics).
If you plug it in, the two paragraphs that today say this site doesn't measure
audience **change on their own** — that's why it's a token in the config and
not a `<script>` to paste by hand.

## The contact form

`/contacto/` ships a form **with no backend**: the browser POSTs to
[Web3Forms](https://web3forms.com) and the submission reaches your email.
There's never a server of your own to maintain, monitor and pay for — and
that's a decision, not a shortcoming: the why is in
[`docs/context/contact-form.md`](docs/context/contact-form.md).

**Out of the box the form isn't rendered.** Until there's a key, `/contacto/`
shows the contact details and says it isn't configured, instead of a form that
would accept the submission and fail on every attempt.

### Signing up

1. Create an account at [web3forms.com](https://web3forms.com) with the email
   where you want to receive submissions —the same as `CONTACT.email`, usually.
2. **Verify that email.** The key only delivers to the account it was
   registered with, so without verifying nothing arrives.
3. Copy the *access key* and paste it into `WEB3FORMS_ACCESS_KEY`, in
   [`src/config.ts`](src/config.ts), replacing `undefined` and **keeping the
   type annotation** — the why is in that constant's comment.
4. Read Web3Forms' privacy policy and check it works for you: it's the **data
   processor** for whatever people write to you, and the privacy page names it
   as such. Look in particular at how long it keeps submissions and **where**
   (if there's an international data transfer, it affects you, not the
   template).

> **That key is public by design and isn't a leaked secret.** It travels in the
> HTML the browser receives, because it has to be there for the form to work.
> What protects it is that **it can only deliver to your account**. Don't move
> it to a CI secret: it's useless there —the build would inline it anyway— and
> on top of that there's one more secret to maintain. If it ever becomes a
> nuisance, **revoke** it in the Web3Forms dashboard.

The key being set doesn't mean submissions arrive. That's checked by really
sending, and that needs the site published: it's among
[the ones that can only be checked by publishing](#what-can-only-be-checked-with-the-site-published).

## Cookieless analytics

An optional step in the ritual, and the one that answers the question that
arrives in the first week: **how many people visit the site?** It's answered
without a consent banner, because the analytics the template has wired in
writes nothing to the visitor's device
([ADR-0011](docs/adr/0011-cookieless-analytics-is-declared-in-the-repo.md)).

**Out of the box it measures nothing.** Without a token, the served HTML is
that of a site without analytics —not one extra byte— and the legal pages say
audience isn't measured. If the site doesn't need the data, this step is
skipped and nothing is left half-done.

### Plugging it in

1. Go to the Cloudflare dashboard, to **Web Analytics**, and add the site's
   domain.
2. **Choose manual installation: "Enable with JS Snippet installation".** This
   is the step that gets done wrong, because the option selected by default is
   the other one —automatic injection— and it works too, so nothing seems to
   go wrong. What does go wrong is explained below.
3. Copy the *site token* and paste it into `CLOUDFLARE_ANALYTICS_TOKEN`, in
   [`src/config.ts`](src/config.ts), replacing `undefined` and **keeping the
   type annotation** — the why is in that constant's comment.
4. **Re-read the cookie policy and section 7 of the privacy page.** With the
   token set, both texts have changed: they now describe the measurement
   instead of denying it, name Cloudflare and explain why you're not asked for
   consent. They're the same texts you sign, so read them the way you read the
   three in [the legal layer](#the-legal-layer-is-a-starting-point-not-legal-advice).

> **Why manual installation and not automatic.** Automatic measures the same
> —Cloudflare injects the snippet when serving the page— but then the
> measurement lives **only in the dashboard**: the repo doesn't know this site
> measures, so the two legal paragraphs keep saying it doesn't, and **nothing
> can detect it**. The snippet isn't in `dist/`, it appears at serve time, so
> no quality gate can warn you. A false legal text published that nobody will
> notice is exactly the failure this template tries not to commit. And if you
> leave both installations enabled, every visit is counted twice.

What you get in exchange for that well-placed click: the token is in the repo,
in plain sight, and the legal prose hangs off it. **Either you measure and the
legal pages say so, or you don't measure and they say that too.** There's no
third state.

### What this analytics won't give you

Worth knowing before promising it to anyone: there are no funnels, no
identified returning users, no campaign attribution. All of that needs state in
the browser, and with it comes back the banner and the work it drags along
([ADR-0010](docs/adr/0010-no-cookies-and-therefore-no-banner.md)). What it
gives is visits per page, where they come from and how fast it loads — which
for a showcase site is what anyone will really look at.

The token being set doesn't mean the dashboard receives data. That's checked
with the site published: it's among
[the ones that can only be checked by publishing](#what-can-only-be-checked-with-the-site-published).

## Writing the pages

The template serves six routes: the home page, `/contacto/`, the three legal
pages and a 404. The home page ([`src/pages/index.astro`](src/pages/index.astro))
**isn't content**: it's the proof that the layout works and the place you start
writing from. Its text is replaced entirely; what's worth keeping is the shape
—title via prop, no site data written by hand in the page.

To add a page: create it in `src/pages/` and **declare it in `NAV` or in
`EXTRA_ROUTES`** in `config.ts`. There's no other list of routes to maintain;
the gate reads those two. And you can declare the navigation **before** writing
the pages: the asymmetry between the two gates is designed precisely for that,
and the exact breakdown is in the table in
[`AGENTS.md`](AGENTS.md#the-quality-gate).

And a warning that matters more here than elsewhere: **nothing in the quality
gate checks the markup of your `.astro` files**. No a11y, no `<img>` without
`alt`, no buttons without an accessible name — the same table has the "nobody"
rows. That's on you.

## What to delete from the template

This is the template's scaffolding, not your site's. If it survives the first
commit, it survives forever.

- [ ] **The `TEMPORARY SCAFFOLDING` section of [`AGENTS.md`](AGENTS.md), in
      full.** It's the most important item on this list: it's the file map of
      the project all this was extracted from, with the instructions to
      protect it during extraction, and it's of no use to your site. With it
      go `scripts/hooks/guard-reference.sh`, its test and its hook entry in the
      `hooks` block of `.claude/settings.json`. And so do the two warnings at
      the end of the section —that the reference project runs on Astro 5 and
      that it has no oxlint—, which only make sense during extraction.

      What you **won't** find is that project's path on anyone's disk: it never
      goes in a versioned file, and `pnpm check` fails if one gets in
      ([ADR-0012](docs/adr/0012-public-repo-with-mit-license.md), its addendum
      on #50). The `.claude/settings.json` you inherit is all template —`pnpm`,
      `git` and `gh` permissions on your own repo, and the worktrees— and
      anything machine-specific goes in `.claude/settings.local.json`, which
      isn't committed.
- [ ] **The rest of `AGENTS.md` and `CLAUDE.md`, re-read as if they were
      yours.** What talks about the quality gate and the conventions works for
      you as is; what says "this is a template under construction" and refers
      to *this* repo's issues doesn't. In `CLAUDE.md`, the reference project
      section goes with the scaffolding.
- [ ] **The issue references in code comments** (`(#3)`, `(#9)`, `#10`…).
      They belong to this template's tracker: in your repo they point to
      numbers that don't exist or, worse, to unrelated issues of yours. There
      are sixteen, spread across `src/config.ts`, `src/og-image.ts`,
      `src/styles/global.css`, `src/pages/index.astro`, `astro.config.mjs` and
      `wrangler.jsonc`:

      ```sh
      grep -rnE '#[0-9]{1,2}\b' src astro.config.mjs wrangler.jsonc   # 15, in the code
      grep -rnE '#[0-9]{1,2}\b' CONTEXT.md AGENTS.md docs             # about 85, in the docs
      ```

      The `{1,2}` is what leaves out the hex colours in `global.css`, which
      would otherwise all show up. The comment stays; what you delete is the
      number. Careful with `docs/adr/`: **it's not exempt**. Links between ADRs
      (`ADR-0004`, and the `[#3]`, `[#5]` or `#25` some of them cite) are two
      different things — an ADR's name points to a file that travels with you
      and stays; an issue number points to this template's tracker and goes.
- [ ] **This README.** Yours is a different document: what the site is, how to
      run it locally and how to publish it. What's worth taking from here,
      though, is the warning that the legal pages aren't legal advice and the
      two verification `curl`s, which are repeated every time the domain
      changes.
- [ ] **The home page text**, which literally says "plantilla recién
      estrenada" (freshly started template).
- [ ] **The placeholders in `src/config.ts`**: `https://ejemplo.com`,
      `hola@ejemplo.com`, `Nombre del sitio`, `Nombre Apellido Apellido`,
      `00000000X`. If the site is published with any of them in place, it
      shows in the footer and in the legal pages:

      ```sh
      grep -rnE 'ejemplo\.com|00000000X|Nombre del sitio|Nombre Apellido' src
      ```

      All five are in `config.ts`; the sixth result is a comment in
      `robots.txt.ts` that talks about the domain and doesn't need touching.
- [ ] **`template-not-renamed`** in `wrangler.jsonc`, if you didn't already
      do it when you [renamed the project](#rename-the-project).
- [ ] **The `LICENSE`, which is *replaced*, not deleted.** It's the
      *template's* license —MIT, because the template is meant to be copied
      ([ADR-0012](docs/adr/0012-public-repo-with-mit-license.md))— and "Use
      this template" takes it along with the other files even though it
      doesn't inherit the history. Leaving it as is says your client's code is
      MIT, which is almost never what's wanted; **but just deleting it isn't
      OK either**, because MIT allows everything it allows *in exchange for*
      one thing: that its notice travels with copies and with substantial
      portions. A site born from here is one of those portions.

      So what you do is: **write your `LICENSE`** —whichever you decide on, or
      an "all rights reserved" if the repo is private, which is the norm for a
      client's site— and **keep the template's notice where it can be seen**,
      in a `NOTICE` next to it or in a section at the end of your own license.
      It's four lines and it's the only obligation MIT imposes on you.

      Watch the holder when writing yours: the `Copyright (c)` that comes with
      it belongs to the template's author, not to you.
- [ ] **The placeholder icon**, if you didn't already do it in
      [The site icon](#the-site-icon). It's the only item on
      this list you don't need to remember: as long as it's still there,
      `pnpm check:release` won't publish.

And two things you should **not** delete, in case the temptation comes up:

- **[`CONTEXT.md`](CONTEXT.md) and [`docs/context/`](docs/context/) are
  kept.** It's tempting to empty them —they look like another project's
  documentation—, but what's inside is the why of *your* stack: what bites when
  upgrading Astro, what the gate can't see, what Cloudflare does with trailing
  slashes, what was measured with `curl` against the Workers runtime. That's
  still true for your site, and finding it out again costs days. **They're
  re-read and cleaned up**, though, just like `AGENTS.md`: out go the
  references to this repo's issues and the sentences about the extraction.
  Same with the ADRs in [`docs/adr/`](docs/adr/): they're decisions about the
  stack your site inherits, and a later ADR **revises** another one, it doesn't
  delete it.
- **[`docs/agents/`](docs/agents/) is kept.** They're the two files your
  agent's skills read to know what this repo is like: where the tracker is and
  where the domain documentation is. What they describe —GitHub issues, `gh`,
  and the `CONTEXT.md` → `docs/context/` → `docs/adr/` structure— is still true
  for your site, so they're re-read just like `AGENTS.md`, not emptied. Two
  concrete things to touch when starting a site: **the warning in
  `issue-tracker.md` that starts "If you're coming from `pasito-web`"** gets
  deleted, since it's extraction scaffolding; and the example in `domain.md`
  that cites "ADR-0002, the static gate on oxc" should cite an ADR of yours,
  or any one.
- **The whole `.github/`.** The two workflows are the deploy and the gate on
  every pull request, not examples; and `dependabot.yml` is what keeps your
  site's dependencies alive — deleting it isn't noticed on day one and is
  noticed six months later, which is the failure that configuration exists to
  prevent.

### And what you have to write

Deleting the scaffolding leaves a gap, and it's the only documentation work the
template can't do for you: **your project's vocabulary**. The template brings
the why of the *stack* and not a word of your domain — it doesn't know whether
what you publish are profiles, works, services or sessions, or what those names
mean when you and your agents use them.

Add a row to `CONTEXT.md` for each new topic that comes up —the index is made
to grow that way, with a row and not a section— and, if the project has half a
dozen terms with their own meaning, write them in a glossary. It's not needed
before the first `pnpm check`: it's needed before the second person —or the
second agent— touches the repo, which is when two names for the same thing
start costing money.

## Publishing: the two CI secrets

The site publishes itself, with every push to `main`
([`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)), and before
publishing it runs `pnpm check:release`: if the gate fails, nothing is
deployed.

For that to work you have to add **two secrets** to the repository, in
*Settings › Secrets and variables › Actions › New repository secret*. It's the
only bootstrap step that can't be deduced from the code, and the one that
causes the most friction:

### `CLOUDFLARE_API_TOKEN`

1. In the Cloudflare dashboard, go to **Manage Account › API Tokens** (the
   Workers documentation calls it *Account API tokens*; it's the same page).
2. **Create Token**.
3. Under **Permission policies**, open the **Custom** dropdown and choose
   **Edit Cloudflare Workers**. It's the entry Cloudflare prescribes on its own
   Workers with GitHub Actions page.
4. **Scope the token to the account** you deploy from, and only that one.
5. Copy it when you create it. It isn't shown again.

Two limits of the above, because it's worth knowing what is documented and
what isn't: Cloudflare **doesn't publish** on those pages which individual
permissions that entry grants —so it's selected by its name and not by
rebuilding the list by hand—, and it **says nothing** about extra permissions
for uploading *static assets*. None has been needed; if a deploy ever fails on
permissions, this is the paragraph to fix.

### `CLOUDFLARE_ACCOUNT_ID`

In the dashboard: **Account home**, open search (`⌘K` / `Ctrl+K`), type
`Copy account ID` and choose the result. It's also in **Workers & Pages**, in
the **Account Details** card, with a copy button next to **Account ID**.

The wrangler documentation marks this variable as *optional*. Add it anyway:
without it, a token that reaches more than one account leaves wrangler not
knowing which one to publish to, and the failure shows up in CI and not
locally.

With both secrets set and the Worker renamed, the push to `main` publishes.

As long as any of that is missing, or the
[placeholder icon](#the-site-icon) is still there, **your repo's `Deploy`
workflow comes out red on every push to `main`**, and that's
expected: the gate stops it, or wrangler without secrets does. The template
your repo comes from having a green `main` doesn't mean yours is born that
way: the template isn't a site, and there that workflow doesn't publish —it
only runs `pnpm check`—. In your repo that exception doesn't exist, and there's
nothing to delete to remove it: it switches itself off because your repo isn't
the template ([`docs/context/ci.md`](docs/context/ci.md)).

## Dependencies update themselves (security alerts don't)

[`.github/dependabot.yml`](.github/dependabot.yml) travels with your repo and
needs no configuring: with the file on your default branch, Dependabot opens
**at most one pull request a month per ecosystem** —pnpm dependencies in one,
the workflows' actions in another— with the minor bumps grouped inside, and
`pnpm check` runs on each one just like on yours. A *major* arrives in its own
pull request, and that's deliberate: an Astro major upgrade is read calmly, not
merged in passing. If the month goes by and none shows up, each ecosystem's
log is in *Insights › Dependency graph › Dependabot*.

What you **do** have to turn on by hand, because it's a repository setting and
not a file that can be cloned, is **security alerts**: in *Settings*, search
for "Dependabot" in the sidebar —GitHub has moved and renamed that page more
than once— and enable *Dependabot alerts* and *Dependabot security updates*.
They come switched off, and in this template they are.

It's not an extra: the file's monthly cadence was chosen **knowing** that a
security alert doesn't wait for the calendar. If you'd rather leave them off,
change `interval: monthly` to `weekly` in both entries, because then that line
is the only channel through which a CVE can reach you.

And one last thing, before merging a bump without looking at it: the body the
bot writes closes no ticket, so the `pull-request.yml` guard **exempts it by
author**. What it doesn't skip is the gate. The why of both, and what an
`oxlint` bump can switch off without anything going red, in
[`docs/context/ci.md`](docs/context/ci.md).

## What can only be checked with the site published

None of these can be done by the quality gate: its seam is `dist/`, that is,
the disk, and this is what the CDN really serves and what really reaches an
inbox. It's the nastiest failure mode this stack has: **everything green and
nothing broken, except Google can't find you and the messages don't arrive**.

1. **Send a real message through the form and check that it arrives — and
   that it doesn't land in spam.** The submission responding "success" only
   says Web3Forms accepted it. Whether the submission lands in your inbox
   depends on your email provider. If it lands in spam, mark the sender as
   trusted before calling the site ready. (Skip this one if you didn't set a
   key.)
2. **`curl -sI https://your-domain.com/robots.txt`** → 200 and **no**
   `Location`. What you're looking for is that there's no redirect to
   `/robots.txt/`: the site uses a trailing slash on all its URLs and this is
   the only exception. It's been verified against the Workers runtime locally
   —the measurement, in [`docs/context/seo.md`](docs/context/seo.md)— but
   against the real deploy it can only be checked with the site live.
3. **`curl -sI https://your-domain.com/sitemap-index.xml`** → 200.
4. **Run the home page through Google's
   [Rich Results Test](https://search.google.com/test/rich-results)**, which
   needs a public URL and is the only thing that confirms the business's
   profile is understood on the other end.
5. **Open the developer tools, go through every page and check there isn't a
   single cookie or anything in local storage.** This one is never skipped,
   and it's the only one that applies to every site born from here: it's the
   claim all three legal pages sign and the one that backs the decision not to
   have a banner
   ([ADR-0010](docs/adr/0010-no-cookies-and-therefore-no-banner.md)). So far
   nobody has checked it against the real site, and with the template
   untouched it passes by construction — the day it matters is when a site has
   added something.

   **And if you set an analytics token**, visit the site and also check that
   the Cloudflare dashboard counts the visit; it takes a couple of minutes to
   show up. If it doesn't count it and the cookies are still empty, the first
   thing to check is whether automatic injection was left selected in the
   dashboard instead of manual.

With that done, the ritual is over.

---

## Where this comes from, and working on the template itself

The template was **extracted** from
[`pasito-web`](https://github.com/agualis/pasito-web), the first real site
built with this stack, and that explains its scope: a template pulled from a
single project is a guess, so only the backbone went in here —what works for
the second site and not just the first—. It was born directly on Astro 7 even
though the reference project runs on 5, so the debt of two *majors* wouldn't be
paid by the first site to start from it.

If what you're going to do is **change the template** rather than start a site
from it, the document that explains the repo is [`AGENTS.md`](AGENTS.md): the
quality gate from the inside, where to write a new finding and the conventions.
Tickets live in the [issues](https://github.com/agualis/portfolio-template/issues).
