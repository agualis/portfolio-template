# The legal pages

What you need to know before touching `aviso-legal.astro`, `privacidad.astro`,
`cookies.astro` or `LegalPage.astro`. The warning for whoever **uses** the
template isn't here, it's in plain sight in the
[README](../../README.md#the-legal-layer-is-a-starting-point-not-legal-advice).

(The three pages are, in Spanish legal terms, the *aviso legal* —the legal
notice Spain's e-commerce law, the LSSI, requires on any site with economic
activity—, the privacy policy (*política de privacidad*) the RGPD (GDPR)
requires, and the cookie policy (*política de cookies*). They stay in Spanish
because they're visitor-facing.)

## No cookies is the default path, and it's a decision

The template is born with **cookieless analytics → no consent banner**, and
that's why the cookie policy is a short text explaining exactly that. It comes
from pasito, where it's marked as a decision not to be changed lightly.

What matters about this decision is **when it's made**: the moment to decide
there are no cookies is *before* plugging in analytics, not when someone asks
for the banner. If a future site adds analytics with cookies, what comes in
with it isn't a tweak:

- rewriting `cookies.astro` with the table of cookies, their purpose and their
  expiry,
- implementing the banner **and prior blocking**: cookies can't be set before
  consent, which is the part almost every homemade implementation skips,
- and collecting consent in a way that can be withdrawn just as easily.

That is: it's a ticket, not a line. If it's going to be reopened, it's
reopened with an ADR, because it changes what the site promises the visitor.

→ The decision lives in
**[ADR-0010](../adr/0010-no-cookies-and-therefore-no-banner.md)**, which is
the only place it's argued, and it contains the trigger that would reopen it —
including the one that bites without warning: a third-party `<iframe>` that
sets cookies on its own.

There is analytics that needs none of this (the kind that doesn't write to the
device or create persistent identifiers). That's the kind that fits the
current decision, and **since #36 it comes wired in**: see below.

## Cookieless analytics, and why it touches these texts

It's plugged in with a token in `config.ts` (`CLOUDFLARE_ANALYTICS_TOKEN`) and
it's decided by
**[ADR-0011](../adr/0011-cookieless-analytics-is-declared-in-the-repo.md)**,
which is where it's argued: which service, why the token is declared in the
repo and not only in the Cloudflare dashboard, and why that revises part of
ADR-0010. What you need to know **when editing these texts** is this:

**The legal pages never said "no cookies": they said "no audience
measurement".** That's a stronger claim, it was in two places and stated
flatly, and it's what makes this more than a switch:

- `cookies.astro` said "tampoco emplea herramientas de analítica o de medición
  de audiencia que requieran almacenar información en tu dispositivo" ("nor
  does it use analytics or audience measurement tools that require storing
  information on your device") — with the storage qualifier, so read closely it
  holds;
- `privacidad.astro`, section 7, said "Esta web no utiliza cookies ni
  herramientas de medición de audiencia" ("This site uses no cookies or
  audience measurement tools") — **without the qualifier, and that doesn't
  hold**.

A site that measures with section 7 untouched publishes a false legal text. It
breaks nothing, doesn't show up in the gate and can live for years, which is
the profile of the failure this layer exists to prevent.

Hence the shape it has now: **the paragraphs hang off the same token that
emits the measurement snippet**, just as the form clauses hang off the
Web3Forms key. Consistency isn't verified: it's built in, because both things
come from a single constant.

And it's **three** paragraphs, not two. The third wasn't in the ticket and
came up during review: **section 2** of the privacy policy said "los únicos
datos que se tratan son los que tú facilitas voluntariamente" ("the only data
processed is what you voluntarily provide"), which is a claim of absence
slipped into a sentence about something else. With analytics it's false,
because measurement processes technical data from every visit without anyone
providing anything. If you edit these texts, **the claim to hunt for isn't the
word "analítica" (analytics): it's any "solo", "únicos" or "ninguno" (only,
sole, none)**, which is where it hides.

### When writing with analytics: what Cloudflare documents and what it doesn't

This is what calls for the most care, and you won't infer it by skimming their
pages. **That Cloudflare Web Analytics doesn't use cookies isn't in the
technical documentation.** Checked page by page while implementing #36:

| Where | What it says about cookies |
|---|---|
| `developers.cloudflare.com/web-analytics/` and its FAQ | **nothing** |
| `.../web-analytics/data-metrics/data-origin-and-collection/` | **nothing**; what it does say is what it collects: timing metrics via `performance.getEntriesByType('navigation')`, and that "Cloudflare does not track individual end users across our customers' Internet properties" |
| `www.cloudflare.com/web-analytics/` (product) | "does not use any client-side state, such as cookies or localStorage" and that they don't do *fingerprinting* by IP or *User Agent* |
| `blog.cloudflare.com/privacy-first-web-analytics/` | the same, and how they count a visit: by referring site, not by IP |

Hence the drafting rule: **the legal prose attributes it, it doesn't claim it
in its own name.** It says "Cloudflare declara que para hacerlo no utiliza
cookies…" ("Cloudflare states that it uses no cookies to do so…"), because
what backs the sentence is a marketing page and a blog, not a specification.
The difference matters the day someone asks for the source.

Two things the prose does **not** say, deliberately:

- **It claims nothing about the IP address.** No Cloudflare page says whether
  it's stored, truncated or discarded. Claiming it isn't stored would be
  putting an unverified fact in a legal text — the same discipline as the
  Web3Forms clause, which doesn't say what it does with submissions.
- **It doesn't promise anonymity.** It promises what actually decides the
  banner question: that no information is stored on or accessed from the
  device.

### The service is named in full in both texts

On purpose: "an analytics tool" without saying which one doesn't meet what the
RGPD (GDPR) asks, and for the same reason **its privacy policy is linked** and
not just its product page — it's the same rule the Web3Forms clause follows.
The cost is that switching services touches five places —the constant, the
layout's tag and the three paragraphs— and that's written in ADR-0011 so it
isn't discovered halfway through.

### What has no safety net, and you need to know before plugging it in

**If automatic injection is left on in the Cloudflare dashboard** —which is how
it comes when signing up a proxied site— the snippet is inserted by Cloudflare
when serving, not by the template. It measures all the same, and then **the
legal pages deny a measurement that exists without anything being able to
detect it**: the snippet isn't in `dist/`, it appears when serving, so the
gate's seam can't reach it even in principle. The README says to choose manual
installation, and the constant's comment says why.

## No owner data written into the texts

The three legal pages are filled in from `OWNER` (name, trade name, NIF —the
Spanish tax ID) and `CONTACT` (email, phone, address) in
[`src/config.ts`](../../src/config.ts). It's not about elegance: the classic
failure when copying legal texts from another site is updating the NIF in one
of the three files and leaving the other two lying for years. With a single
source, either all three are right or all three are wrong.

Two practical consequences:

- **The address and phone are optional.** Someone working from home doesn't
  publish their address, so the clauses that mention them are **composed** and
  disappear entirely if the value is missing. No gap gets printed, and
  certainly not "domicilio en undefined" ("address at undefined").

  The composition lives in `config.ts` and not in the templates:
  `postalAddress()` gives the one-line form the legal pages need and
  `postalLocality()` the second line the footer renders, siblings of
  `phoneHref()`. Written in the template, that same line ended up copied into
  three files and changing the address format meant editing all three.
- **The trade name is only mentioned if it differs from the legal name.** It
  defaults to `SITE.name`, and "X, que opera bajo el nombre comercial X" ("X,
  trading as X") tells nobody anything.

## The gotcha: in Astro, a line break is a space

This took a while and you can't infer it by reading the `.astro`. In an Astro
template, the line break between a tag (or an expression) and what follows
**is emitted as an actual space**; it doesn't collapse like in JSX. So this:

```astro
<strong>{OWNER.name}</strong>
{tradeName && <>, que opera bajo el nombre comercial «{tradeName}»</>}
```

publishes `Nombre Apellido , que opera…`, with a space before the comma. And
you don't put the line break there: `oxfmt` does, when splitting a long line,
so it shows up *after* you've written the sentence, on formatting.

Reading the code catches nothing: the gate **doesn't review markup** (the
table is in
[AGENTS.md](../../AGENTS.md#what-each-layer-checks--and-what-nobody-checks)) and
the source file reads perfectly. What catches it, since #25, is the gate
looking at the emitted HTML — below.

Hence the rule for these three pages:

> **Punctuation can't be separated from what precedes it by a line break.**
> Since the break is put there by the formatter and not by you, the rule is
> enforced by checking the built HTML *after* `pnpm format`, not by reading
> the `.astro`.

In practice:

- clauses with conditionals are composed in the *frontmatter*, final
  punctuation included, and printed as a single expression (`identification`
  in `aviso-legal.astro`, `controller` in `privacidad.astro`);
- if a sentence would end in a link, it's rewritten so the link sits in the
  middle: "ante la autoridad de control, que en España es la *AEPD*, y atiende
  reclamaciones…" instead of "… ante la *AEPD*." (the AEPD being Spain's data
  protection authority).

### Since #25 the gate checks this

**There's no command to run by hand: `pnpm check` fails** if the text of any
page in `dist/` has whitespace before `,`, `.`, `;` or `:`. It's in
`scripts/check.mjs`, whose seam was already `dist/`, and it also breaks on
regression. How it looks at the text and what it discards —numbers, among
other things— is a matter for the check and lives in
[`dist-check.md`](dist-check.md#the-only-check-that-reads-the-text-and-not-the-markup-25).

What the gate **can't** do for you is build every version of these texts: the
files are conditional and each build shows one. So the pass is still
multiple, only now it's a `pnpm check` and not a grep. There are **three**
independent switches:

| Switch | What it moves |
|---|---|
| the optional fields of `CONTACT`, **filled in** and **empty** | the address and phone in all three texts |
| `WEB3FORMS_ACCESS_KEY`, set and not set | the form clauses in the privacy policy ([`contact-form.md`](contact-form.md)) |
| `CLOUDFLARE_ANALYTICS_TOKEN`, set and not set | the audience measurement paragraphs in the cookie and privacy policies (#36) |

You don't have to run all eight combinations for every edit: **you run the two
for the switch you touched.** The four for `CONTACT` and Web3Forms came out
green in #25, and the two for the token in #36, so what a second pass catches
is what *you* just wrote.

And a detail measured in #36 that's worth not working out again: **the host of
Cloudflare's snippet passes the gate without touching
`ALLOWED_EXTERNAL_HOSTS`.** The domain check only flags hosts that *should* be
the site's own —lookalikes, subdomains, preview hosts—, and
`static.cloudflareinsights.com` doesn't look like anything. The escape valve is
still empty, which is where it should be.

The opposite was measured too, which is #36's acceptance criterion: **without
a token, `dist/` comes out identical** to before wiring anything. Identical in
content, not byte for byte: the only differences are whitespace between tags
—a `</footer>   </body>` where there used to be one space— that no browser
can tell apart and that `compressHTML` no longer collapses further.

## The routes are declared, and that makes them mandatory

All three go in `EXTRA_ROUTES` in `config.ts`, so the footer links them and
`pnpm check:release` **requires** them to exist in `dist/` (see
[`dist-check.md`](dist-check.md)). They also cite each other, so removing one
from `EXTRA_ROUTES` without deleting its page leaves `pnpm check` red for an
internal link to an undeclared route. That it costs something is the point.

## What these texts don't do

- **They don't carry `noindex`.** They're mandatory information about the site
  and they get indexed.
- **They don't print any warning to the visitor.** Telling them the text "may
  not be valid" would be worse than not having it; the warning is for whoever
  starts a new site from the template and lives in the README.
- **They don't talk about a form the site doesn't have.** This is the easiest
  one to get wrong, and since #9 the rule is enforced in a way you need to know
  before editing `privacidad.astro`: **the form clauses are conditional**. The
  purpose with its fields (section 2), the consent checkbox (3) and the data
  processor (*encargado del tratamiento*) (4) hang off `WEB3FORMS_ACCESS_KEY`,
  which is what actually decides whether `/contacto/` renders a form.

  No key, no form, so the text goes back to describing a single processing
  activity —whoever writes by email— and mentions no processor at all. It's
  the same discipline as the optional address: the clause disappears entirely
  instead of printing a half truth. A text describing a nonexistent form
  wouldn't be a fill-in template: it would be a published false statement.

  Consequence when reviewing: **that file is two texts and a build only shows
  one.** The details, in [`contact-form.md`](contact-form.md).
