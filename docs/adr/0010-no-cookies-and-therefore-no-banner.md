# ADR-0010 — No cookies and, therefore, no consent banner

Status: Accepted (2026-12-03)
Owner: developer
Revised by: [ADR-0011](0011-cookieless-analytics-is-declared-in-the-repo.md)
(2026-12-04), which wires up cookieless analytics and invalidates **part of the
"Verification" below**: with analytics plugged in there is an embedded third
party. This ADR's decision doesn't change.

## Context

Every showcase site ends up wanting to know how many people visit it, and the
industry's default path —analytics with cookies— drags a consent banner along
with it. This template is born **without cookies**, and that's why its cookie
policy is a short text explaining exactly that: there are none.

What makes this a decision and not a gap is **when it's made**. The moment to
decide there are no cookies is *before* plugging in analytics, not when someone
asks for the banner. Once analytics with cookies is in, the banner is no longer
optional and what comes with it isn't a tweak:

- rewriting the cookie policy with the table of cookies, their purpose and
  their expiry;
- implementing the banner **and prior blocking** — cookies can't be set before
  consent, which is the part almost every home-made implementation skips;
- and collecting consent in a way that can be **withdrawn as easily** as it was
  given.

In other words: it's a ticket, not a line. And until it's done properly, what's
published is a non-compliant banner, which is worse than having no banner —
because it claims a consent that isn't being collected.

On the other side there's an option the industry reflex doesn't consider:
**there's analytics that needs none of this**. The kind that doesn't write to
the device or create persistent identifiers doesn't require consent, and for a
five-page site it gives exactly the information someone is going to look at —
how many visits and where they come from.

## Decision

**The template sets no cookies. None. And therefore it carries no consent
banner.** Analytics, if a site wants it, has to be **cookieless**: no writing
to the device and no persistent identifiers.

The order of the sentence is the decision: **"no banner" isn't the goal, it's
the consequence.** What's decided is not to set cookies; the banner disappears
on its own. The other way round —wanting to get rid of the banner and fixing it
from the banner side— is what produces the notices that don't comply.

The cookie policy **exists anyway** and says there are no cookies. It isn't an
empty file left out of carelessness: it's the answer to the question a visitor
has the right to ask, and it's what makes this decision falsifiable. If a site
adds cookies and doesn't touch that text, the text is left lying, and that
shows.

## Consequences

### What's given up, and why it can be given up

There are no sessions, no preferences remembered between visits, no per-user
analytics, no campaign attribution, no cart. A showcase site needs none of
those things: there's nothing to personalise and nothing to sell on the site.
If the site needed any of them, this template isn't what it needs.

### The visitor sees no warning, and that's part of the decision

The legal pages don't print notices to the visitor about their own possible
inadequacy. Telling them the text "may not be valid" would be worse than not
having it. The warning that the legal texts aren't legal advice is for whoever
**starts a new site from** the template and lives in the
[README](../../README.md#the-legal-layer-is-a-starting-point-not-legal-advice).

### This is the only thing a visitor notices of the whole set of decisions

The other decisions in this template affect whoever maintains it. This one
changes what whoever visits the site sees: there's nothing to accept or close
before reading. It is, incidentally, the only one that visibly improves the
page for its audience.

### There's a third party receiving data even without cookies

[ADR-0009](0009-form-is-delivered-by-an-external-service.md) says it: the form
is delivered by an external service, which is a data processor. "No cookies"
doesn't mean "no processing of personal data" — it means the visitor isn't
tracked on their device. The two things are different and both are declared in
the privacy policy.

## When it stops holding

The trigger isn't wanting analytics: it's **needing something that requires
writing to the visitor's device**.

- **When analytics with cookies is needed** —campaign attribution, funnels,
  identified returning users— or **any functionality with state in the
  browser**. Then it's reopened with an ADR, because **it changes what the site
  promises the visitor**, and what comes in is the full ticket: rewritten
  policy, banner with prior blocking, and consent withdrawal. You don't start
  with the banner.
- **When third-party content that sets cookies on its own is embedded** — a
  video, a map, a widget. This is the one that bites without warning: nobody
  "decides" to set cookies, they arrive with the `<iframe>`. A third-party
  `<iframe>` can leave this decision broken without anyone having reopened it,
  and nothing in the repo is going to detect it.
- **And it doesn't stop holding because of this:** someone wanting to know how
  many visits the site gets. That's solved with cookieless analytics and
  without touching any of this.

## Verification

Checkable, and worth checking because it's a claim about what the site does
**not** do: with the site built and served, **no response carries `Set-Cookie`
and the browser's storage stays empty** after going through every page.

What this template ships today makes it true by construction —no analytics, no
embedded third parties, no code that writes to the device—, so the check is
trivial now and stops being so as soon as a site adds something. That's when
it's worth running.

**And there's already a case where it stops being trivial, inside the template
itself.** Since
[ADR-0011](0011-cookieless-analytics-is-declared-in-the-repo.md), a site can
plug in cookieless analytics by putting a token in `config.ts`, and then there
is analytics and there is an embedded third party: of the three things that
made this check trivial, only the one that really holds it up remains —that
**nothing is written to the device**—, and that's exactly the one that has to
be measured. With a token set, this verification goes from formality to work.

The why of each piece of the legal layer, and the spacing gotcha you need to
know before editing those three texts, in
[`docs/context/legal.md`](../context/legal.md).
