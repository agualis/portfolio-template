# The contact form

What you need to know before touching `contacto.astro`, the Web3Forms key or
the privacy clauses that hang off it. The step-by-step to **sign up** for the
account isn't here, it's in the
[README](../../README.md#the-contact-form), which is where whoever
starts a new site from the template looks for it.

## Never our own server, and why that's a decision and not a limitation

This comes from pasito: **the form is handled by an external service or it
isn't handled at all.** A showcase site doesn't justify maintaining a backend,
and the cost of having one isn't writing it —that's an afternoon— but what
comes after: updating it, watching it when it stops responding, and paying for
it. For an endpoint that receives four messages a month.

The chosen transport is **Web3Forms**: free, serverless, the browser POSTs to
its endpoint and the submission arrives at the email address used to sign up.

If someday you want to switch services, what needs touching is bounded on
purpose: the `action` URL and the hidden fields in `contacto.astro`, and the
name of the data processor in `privacidad.astro`. If you want your own
backend, that reopens the decision, and it gets reopened with an ADR.

→ The decision lives in
**[ADR-0009](../adr/0009-form-is-delivered-by-an-external-service.md)**, which
is the only place it's argued. It contains a distinction worth having clear
before touching anything: **switching services** doesn't reopen the decision
—it's three bounded places—, but **building your own backend** does, and with
it reopens the hosting one
([ADR-0004](../adr/0004-hosting-cloudflare-workers-static-assets.md)), which
rests on there being nothing that runs per request.

## The key is public by design. It's not a leaked secret

This is what will most often get "fixed" the wrong way, and that's why the
comment lives right next to the constant in
[`src/config.ts`](../../src/config.ts) and not only here.

The Web3Forms *access key* **travels in the HTML the browser is served**.
There's no way to hide it and no need to: what protects it is that **it can
only deliver to the account it was signed up with**. Whoever copies it can't
read messages or redirect deliveries; at most they can send submissions to
your own inbox.

The failure this prevents is concrete: someone sees a key in the HTML, treats
it as a leaked secret and moves it into a CI secret. There **it achieves
nothing** —the build inlines it all the same, because it has to be in the HTML
for the form to work— and on top of that there's now one more secret to
maintain. If a key ever becomes a nuisance, what you do is **revoke it** in the
Web3Forms dashboard.

## No key, no form, and that's deliberate

`WEB3FORMS_ACCESS_KEY` starts out empty, like the optional fields of
`CONTACT`. With the key set, `/contacto/` renders the form; without it, it
renders the invitation to write by email and says it isn't configured.

The alternative —rendering the form with a sample key— was worse in the
least noticeable way: the form *seems* to work, accepts the submission, fails,
and whoever wrote is left believing they've been heard while nobody receives
anything. A freshly launched site is exactly when that happens.

This has an honest trade-off: **the form's code path isn't built by the gate
by default.** `pnpm check` compiles the no-key branch, so a markup error inside
the `<form>` isn't caught by anyone until someone sets a key. When touching
that branch you have to build it by hand (below, "How to review it").

## Two things in the form that look superfluous and hold up the legal requirement

The **mandatory** RGPD (GDPR) consent is half the ticket, and what makes it
truly mandatory isn't a bare `required`:

- **The `<form>` has a real `action` and `method`**, not just an
  `addEventListener`. Without JS the browser does the POST and Web3Forms
  replies with its thank-you page: you lose the polish, not the message.
- **And that's why the form has no `novalidate`** (pasito does have it). With
  native validation on, the browser blocks submission with the box unticked
  **even without JS**. With `novalidate`, the mandatory consent would go away
  with the script, and it's precisely the check that can't depend on the
  script arriving.

The `<script>` only intercepts to show the status without reloading. The fact
that the no-JS path still delivers is what lets native validation be the only
guard, with no need to duplicate it in JS.

The checkbox travels in the submission (`name="consentimiento"`) so the email
keeps a record that it was ticked.

## The privacy clauses are conditional

`privacidad.astro` has **two texts** and only one shows up in a build: the
clauses that talk about the form —the fields in section 2, the checkbox in 3,
the processor in 4— hang off `WEB3FORMS_ACCESS_KEY`.

It's not about elegance. A privacy text describing a form the site doesn't
have is a published false statement, and that's the mistake
[`legal.md`](legal.md) exists to prevent. It's the same discipline as the
optional address: the clause disappears entirely instead of printing a half
truth.

Consequence when reviewing: **you have to read both texts**, with the key and
without it.

## The space before the comma that `legal.md`'s recipe doesn't catch

Measured in this ticket, and it's an extension of what
[`legal.md`](legal.md) says, not a contradiction.

Section 4 of the privacy page links to Web3Forms with `ExternalLink`. Written
the natural way —the link with a comma after it— it gets published like this:

> El envío del formulario lo gestiona Web3Forms **,** que actúa como encargado…

(The site copy, in Spanish: "The form submission is handled by Web3Forms ,
which acts as processor…".)

The source HTML is spotless (`</a>, que actúa`): the space comes from the
**line break `ExternalLink` has inside the `<a>`**, after its `sr-only` note.
Any punctuation mark stuck to that component comes out detached.

And here's the important part: **`legal.md`'s check recipe doesn't detect
it.** Its regex is `.{40}\s[,.;:]` and `.` doesn't match line breaks, so the
space it's looking for is exactly the one it can't see. Checked both ways:
with the defect present, the old recipe gives 0 warnings.

Two ways out, and the first one is the good one:

1. **Don't stick punctuation to an `ExternalLink`.** That's what section 4
   does: after the link comes " en calidad de encargado…" ("as processor…").
   Same rule the AEPD (Spain's data protection authority) link already
   followed, now with the reason written down.
2. If it's ever really needed, the root fix is removing the inner whitespace
   from `ExternalLink`. That affects every use of it, so it isn't done in
   passing in a form ticket.

To catch it you have to look at the **visible** text, and **that's what the
gate does since #25**: `scripts/check.mjs` checks it on every page in `dist/`,
so this is no longer looked at by hand. How it looks at it, and which form of
the defect depends on which piece of the extractor, is in
[`dist-check.md`](dist-check.md#the-only-check-that-reads-the-text-and-not-the-markup-25).

Of the two ways out above, the good one is still the first: **don't stick
punctuation to an `ExternalLink`.** The gate catching it doesn't make it a
correct way to write it, just one that doesn't get published.

## How to review it

The gate doesn't build the form branch or have opinions about markup, so this
part is manual. It does know about prose spacing since #25 — but only about
the text the build emits, and the default build doesn't emit this one.

```sh
# 1. No-key branch (the default): the email invitation, not a form.
pnpm build && grep -c "<form" dist/contacto/index.html   # → 0

# 2. Branch with a key: put any key in config.ts and rebuild.
pnpm build && grep -c "<form" dist/contacto/index.html   # → 1
```

Prose spacing no longer needs a script: `pnpm check` checks it. What you have
to remember is to **rebuild with each combination**, because there are four
texts —`CONTACT` optional fields filled in and empty × key set and not set—
and each build only shows one.

```sh
# With the key set in config.ts, and then again with the optional fields:
pnpm check
```

## What isn't automated: the real submission

This comes from experience with pasito and it's the only step of the signup
that can't be verified from the repo: **you have to send a real message
through the published form and check it arrives — and that it doesn't land in
spam.**

The POST returning `success: true` only says Web3Forms accepted it. Whether
the submission lands in the inbox and not in the junk folder depends on the
destination mailbox's provider, and it's a perfect silent failure: everything
green and nobody receives anything.

The verification that has been done, with a browser and a sample key:

- with the box **unticked**, the browser blocks submission and **no request
  goes out** to `api.web3forms.com`;
- with the box ticked, the POST goes out;
- when the response isn't good, the error state appears in view and offers
  the `CONTACT.email` address as a way out.
