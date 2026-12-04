# ADR-0011 — Cookieless analytics is declared in the repo, and it moves the legal pages

Status: Accepted (2026-12-04)
Owner: developer
Revises: [ADR-0010](0010-no-cookies-and-therefore-no-banner.md), whose
"Verification" section took for granted that the template embeds no third
parties.

## Context

[ADR-0010](0010-no-cookies-and-therefore-no-banner.md) decided that analytics,
if a site wants it, has to be **cookieless**, and stated that wanting to know
how many visits there are does **not** reopen the decision. What it didn't
leave was a single line of code: the data point a client asks for in the first
week had no path in the template, so the first site was going to solve it by
hand and the second some other way.

And there was something worse than a gap. The three legal pages don't say "no
cookies": they say **no audience measurement**, flatly and in two places.

- `cookies.astro`: "tampoco emplea herramientas de analítica o de medición de
  audiencia que requieran almacenar información en tu dispositivo" ("nor does
  it use analytics or audience measurement tools that require storing
  information on your device"), and the page's `description` claimed the same
  without nuance.
- `privacidad.astro`, section 7: "Esta web no utiliza cookies ni herramientas
  de medición de audiencia" ("This website uses no cookies or audience
  measurement tools").

The first sentence holds up under close reading if the analytics doesn't write
to the device. **The second doesn't.** A site with analytics plugged in and
that section published is publishing a false legal text — and it's the kind of
failure that breaks nothing, doesn't show up in the quality gate and can live
for years.

### What was checked before adding a script

The prior question was whether the HTML needed touching at all, because the
hosting is already Cloudflare
([ADR-0004](0004-hosting-cloudflare-workers-static-assets.md)) and a dashboard
that already counts requests would be the best version of this: documentation
and nothing more. **It doesn't work**, for two different reasons:

- **The dashboard's zone analytics don't answer the question on the free
  plan.** Cloudflare documents that the Free plan gives *Requests*,
  *Bandwidth* and *Unique Visitors*; **"Page views", "Visits" and the "Path"
  filter are in Pro, Business and Enterprise**. "Requests" isn't "visits": it
  counts every stylesheet, every image and every bot, and can't be broken down
  by page.
- **Workers metrics don't cover this case, and the docs don't deny it: they're
  silent.** An assets-only site serves the files *without running* the Worker
  ("without invoking Worker code", say the static assets docs), and the
  Workers metrics page doesn't say anywhere whether those requests show up.
  It's not a measurement of ours, it's a silence in the documentation — and you
  don't build on a silence.

So measuring requires a client-side snippet. What was left to decide wasn't
*whether* there's a script, but **who writes it**.

### The two Cloudflare Web Analytics installations, and why it makes no difference for privacy

Cloudflare offers two paths, and the reflex is to think the automatic one is
cleaner because it doesn't touch the repo. It isn't:

| | Automatic (injected at the edge) | Manual (in the layout) |
|---|---|---|
| Who adds the snippet | Cloudflare, when serving | this template, when building |
| Where the script loads from | `static.cloudflareinsights.com` | `static.cloudflareinsights.com` |
| Where it reports to | `yourdomain.com/cdn-cgi/rum` | `cloudflareinsights.com/cdn-cgi/rum` |
| Visible in `dist/` | **no** | yes |
| Requires the zone to be proxied | yes | no |

The deciding row is the second one: **the browser downloads the script from
the same third party in both cases**, because that's how Cloudflare documents
it ("The Web Analytics performance beacon loads from
`https://static.cloudflareinsights.com/beacon.min.js`"). Automatic injection
doesn't avoid the third party; it only makes the *reporting* first-party. So it
doesn't buy privacy: it buys invisibility.

## Decision

**Cookieless analytics is plugged in with a token in `src/config.ts`
(`CLOUDFLARE_ANALYTICS_TOKEN`), the service is Cloudflare Web Analytics, and
the same token that emits the snippet is the one that rewrites the legal
paragraphs claiming there's no measurement.**

Three parts, and each one solves something different:

1. **A token and not a boolean**, because the token *causes* the measurement.
   A switch that only said "this site measures" would be an unfalsifiable
   claim: it could be on without measuring, or off while measuring. The token
   can't: with it there's measurement, without it nothing is emitted.
2. **Manual installation, not automatic.** It's the decision you don't see, and
   it goes against the dashboard's default path, which is automatic when you
   register a proxied site. Manual is chosen because **the repo has to be able
   to see that this site measures**: it's the only thing that keeps the snippet
   and the legal prose tied together. With automatic injection the measurement
   lives only in a dashboard, `dist/` doesn't contain it, and nothing —not the
   gate, not a review, not a `grep`— can notice the legal pages are denying it.
3. **The legal pages hang off the same token.** It isn't a convenience: it's
   what makes the failure that gave rise to this ADR impossible. With a single
   source, either the measurement and its text are both there, or neither is.

   There are **three** places that change, and the third is the one that
   wasn't in the ticket and turned up during review: besides the paragraph in
   `cookies.astro` and section 7 of `privacidad.astro`, **section 2** of the
   privacy policy claimed in passing that "los únicos datos que se tratan son
   los que tú facilitas" ("the only data processed is what you provide"), and
   that stops being true as soon as the site measures. It's the
   same failure written without noticing, and it's the argument that this
   wasn't a switch: a claim of absence sneaks into any sentence.

Put the other way round, which is how it's understood: **what isn't declared in
the repo doesn't exist for the legal pages**, so whatever measures has to be
declared in the repo.

## Consequences

### A third party enters the HTML, and that revises ADR-0010

[ADR-0010](0010-no-cookies-and-therefore-no-banner.md) said in "Verification"
that the template makes its promise true by construction because there are "no
analytics, no embedded third parties, no code that writes to the device". With
a token set, **two of those three things stop being true**: there's analytics
and there's an embedded third party.

The third —the one that holds up the decision— still stands: **nothing is
written to the device.** And it's the only one that matters for the banner,
because what requires consent is storing or accessing information on the
visitor's equipment. So ADR-0010 **isn't revoked, it's revised**: its decision
holds intact and its verification goes from trivial to necessary. What has to
be checked, below.

Two things this ADR does **not** authorise, so it isn't read as an open door:

- **Analytics with cookies is still out.** That trigger belongs to ADR-0010 and
  drags in the banner with prior blocking. It hasn't changed.
- **Embedding third parties in general is still out.** What comes in is a
  measurement snippet that doesn't write to the device. A video or map
  `<iframe>` sets cookies on its own and is still the trigger that bites
  without warning.

### The gate doesn't check this, and shouldn't

The consistency between the measurement and the prose **isn't verified, it's
built**: both come from the same constant, so they can't diverge. A check in
`scripts/check.mjs` that looked for the phrase "no utiliza cookies ni
herramientas de medición de audiencia" in `dist/` would add no guarantee and
would add fragility: changing one word of the legal text would turn the gate
red for a reason that isn't a failure. It was decided not to add it.

What is left without a safety net, and can't be covered from here:

- **Automatic injection enabled in the dashboard with no token in the repo.**
  It measures, and the legal pages deny it. The snippet isn't in `dist/` —it
  appears when serving—, so the gate can't see it even in principle. It lives
  as a warning in the constant's comment and in the README.
- **Both installations at once.** Every visit counts twice. That can't be seen
  from the repo either.

### There's no CSP today, and the day there is one the snippet needs two lines

Checked when implementing it: `public/_headers` declares no
`Content-Security-Policy`, so nothing blocks the snippet. If a site adds one
—and it's a good idea—, the beacon needs `static.cloudflareinsights.com` in
`script-src` and, with manual installation, `cloudflareinsights.com` in
`connect-src`. It's written down here because the symptom of forgetting it is
the worst possible: the site works, the dashboard receives nothing, and the
only trace is in the browser console of whoever visits.

### Switching services means changing three places, and it's written down

The service is named in both legal pages on purpose: a text that said "an
analytics tool" without saying which doesn't meet what the RGPD (GDPR)
requires. If a site moves to Plausible or Umami, what gets touched is the
constant, the layout tag and the three paragraphs. That's five places and not
one, and it's the price of the legal pages telling the truth rather than a
generality.

## When it stops holding

- **When Cloudflare stops serving the beacon from its own domain** and starts
  injecting it as first-party in manual installation too. Then the only
  downside of this path disappears and the table above is worth revisiting.
- **When the site's plan includes the paid HTTP Analytics.** With *Page views*,
  *Visits* and the *Path* filter in the dashboard, the question "how many
  visits do I get" is answered **without a snippet and without a third party**,
  and then the right thing is to remove the token and leave the legal pages in
  their no-measurement version. It's the version of this that isn't available
  for free today.
- **When something needs measuring that requires state in the browser**
  —funnels, returning users, campaign attribution—. That trigger isn't this
  ADR's: it's [ADR-0010](0010-no-cookies-and-therefore-no-banner.md)'s, and
  what comes in with it is the full banner ticket.

## Verification

What this ADR claims is checkable, and worth checking in **both states**,
because they're two different sites:

- **Without a token.** What was measured when implementing it: `dist/` comes
  out identical to before the change in the six served files —identical in
  content; the only differences are whitespace between tags that no browser
  distinguishes— and there's not a single occurrence of `cloudflareinsights`
  anywhere in `dist/`.
- **With a token.** The snippet appears once per page in all six, the two
  legal sections describe the measurement instead of denying it, and
  `pnpm check` and `pnpm check:release` stay green. **Both gates in both
  states** —four runs— were run when implementing #36.
- **And what can only be seen once published:** that the Cloudflare dashboard
  receives visits and that **no response carries `Set-Cookie`** or leaves
  anything in the browser's storage. That's the ADR-0010 check that stopped
  being trivial, and it's among the ones the
  [README](../../README.md#what-can-only-be-checked-with-the-site-published)
  leaves for when the site is up.

A warning about sources, because it affects a legal text: that Cloudflare Web
Analytics uses no cookies or browser storage **isn't in the technical
documentation**. It's on its product page and in the launch blog post, and the
template's legal prose attributes it —"Cloudflare declara que…" ("Cloudflare
states that…")— rather than asserting it in its own name. The detail of which
page says what, in [`docs/context/legal.md`](../context/legal.md).
