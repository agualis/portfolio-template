# ADR-0005 — No CMS: content lives in the repo, versioned in git

Status: Accepted (2026-12-03)
Owner: developer

## Context

It's the quietest decision in this template and the one that most determines
who it's for. It doesn't appear in any line of configuration: it appears in
what **isn't** there — no admin panel, no database, no visual editor, no users.
The site's content is files in the repo, and changing it is a commit.

A template that doesn't write this down gets found by the first project that
uses it **as a result and not as reasoning**, and then that project does one of
two things, both bad: it changes it on a hunch —"this needs a CMS"— or it keeps
it without understanding it and sells a client a site they can't edit.

This template's audience is a showcase site for a self-employed professional or
a small business: a few pages, content that changes two or three times a year,
and a non-technical person on the other end who **has no time to spare**. The
CMS they'd be offered —headless with its panel, or WordPress— has a cost that
isn't paid once:

- **Stateful hosting**: a CDN is no longer enough. There's a service to keep
  running, with its paid plan and its monthly bill.
- **Perpetual maintenance**: security updates that can't be postponed, and an
  attack surface where there used to be static files.
- **And the cost that really decides it: nobody uses it.** A panel visited
  twice a year doesn't get learned. What happens in practice is that the client
  writes the text in an email and asks for it to be changed — exactly what
  they'd have done without a CMS, but paying for the CMS.

And there's an advantage on the other side that doesn't get named enough: with
the content in git, **content comes in through the same gate as the code**. The
quality gate ([ADR-0002](0002-static-gate-on-oxc.md)) and the dist check review
the internal links, the domain and the SEO of every text change. A CMS
publishes directly: a broken link written in the panel goes to production
without anything looking at it.

## Decision

**There's no CMS. Content lives in the repo —Markdown and `.astro`—, versioned
in git, and is published with a push to `main`.** `src/config.ts` is the single
source of truth for the site's data; long-form content, when a site needs it,
goes in Astro collections that **each site defines** (the template brings none,
on purpose).

And the consequence is declared as part of the decision, not left implicit:

> **The editing model is "the client writes, the developer applies".**

It isn't a side effect to be hidden: it's the contract. The client sends the
text through whatever channel feels natural to them —an email, a message— and
whoever maintains the site applies it in a commit. With the response times that
implies and the dependency it creates.

## Consequences

### When this template is the wrong tool

This is what you need to read before using it, and it's the useful half of this
ADR. **Don't use it** if:

- **The client wants to publish themselves, without an intermediary.** It's a
  legitimate requirement and it can't be met here. Promising "just send me the
  texts" to someone who asked for autonomy is selling something else.
- **The content changes often or is urgent.** Prices that move every month,
  availability, seasonal opening hours, a blog with a cadence. Every change is
  someone else's commit: if the site needs to change today and that person is
  on holiday, the site doesn't change.
- **Several people edit**, or someone who isn't the one who built the site.
  Without a panel there are no permissions or review; there's repo access or
  nothing.
- **The relationship with the client is going to end.** A site that only its
  developer can maintain is a site that dies with the relationship — unless
  it's said up front and the client accepts it with eyes open. Saying it is
  part of the job, not small print.

If any of those four applies, the way to go is a CMS, and this template isn't
the starting point: it's the wrong starting point.

### What you gain, so as not to count only the cost

A hosting bill close to zero, nothing to update for security, no stateful
attack surface, and a git history where **every text change has a date, an
author and the possibility of being reverted**. Plus the quality gate running
ahead of every content change, which is what no panel offers.

### The template brings no content model, and that's consistent with this

There are no collections or schemas. Collections are cut to fit what each site
publishes, and a template that brought those of its first project would be
imposing that project's shape on the next ones. It's declared in
[`AGENTS.md`](../../AGENTS.md) among the things the repo deliberately doesn't
bring, and in the first section of the
[README](../../README.md#what-this-template-does-not-do).

### The client has to find out before saying yes

An operational consequence, not a technical one: the editing model is explained
**before** starting, not when the first change request arrives. It's the
conversation that prevents the only serious way this decision can go wrong,
which is a client discovering in month three that they can't touch their own
site.

## When it stops holding

The trigger isn't the size of the site or the number of pages: it's **who
needs to edit**.

- **When the client asks to publish themselves and that's a requirement, not a
  wish.** Then it's reopened with an ADR, and the natural way out isn't to
  throw the template away: it's a *git-backed* CMS —an editor that commits to
  this same repo— which keeps the static hosting, the quality gate and the
  history, and only adds the panel. It's the cheap migration, and it exists
  precisely because the content was in git.
- **When the content starts changing several times a month.** That's the
  useful threshold: at that frequency, the cost of "the client writes, the
  developer applies" exceeds that of maintaining a panel.
- **When several people edit**, because then permissions and review are
  needed, and that can't be improvised on top of repo access.
- **And it doesn't stop holding because of this:** the site growing to thirty
  pages, or a blog having to be added. Both are solved with Astro collections
  and Markdown content, without reopening anything.

## Verification

There's nothing to measure: it's a scope decision, not a configuration. What
can be checked is that the repo respects it —no stateful service, no database
dependency, no content collection— and that what the decision promises is
written where whoever starts a new site from the template reads it: the first
section of the README, before the list of virtues.
