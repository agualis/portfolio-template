# ADR-0009 — No backend: the contact form is delivered by an external service

Status: Accepted (2026-12-03)
Owner: developer

## Context

A showcase site needs a contact form, and a form needs someone to receive the
POST. That's the only thing that stops the site from being entirely static, and
that's why it's a backbone decision and not a per-site one.

The three ways out, with their real cost:

- **A backend of our own** —a function, an endpoint, a `contacto.php`—. The
  cost isn't writing it, which takes an afternoon: it's what comes after.
  Updating it, monitoring it when it stops responding, paying for it, and
  remembering it exists. For an endpoint that receives four messages a month.
- **An external form delivery service**: the browser POSTs to the service's
  endpoint and the submission arrives at the email address it was registered
  with. Nothing to maintain.
- **Just a `mailto:`**. It works and costs nothing, but it loses anyone who
  uses webmail and has no email client configured, which is almost everyone.

There's also a knock-on consequence: a backend of our own would break the
hosting decision. What holds up
[ADR-0004](0004-hosting-cloudflare-workers-static-assets.md) —and with it the
near-zero bill and the absence of maintenance— is that **nothing runs per
request**. Adding an endpoint isn't extending the config: it's changing the
category of project.

## Decision

**The form is solved with an external service or not at all. Never with a
server of our own.** The chosen transport is **Web3Forms**: free, serverless,
POST from the browser to its endpoint.

And the second half of the decision, which is the one that prevents the
expensive failure: **no key configured, no form.** `WEB3FORMS_ACCESS_KEY` starts
out unset in `src/config.ts`. With the key set, `/contacto/` renders the form;
without it, it renders the invitation to write by email and says it isn't
configured.

Rendering the form with a sample key is rejected. It was worse in the way that
shows least: the form *seems* to work, accepts the submission, fails, and
whoever wrote is left believing they've been heard while nobody receives
anything. And a freshly launched site is exactly when that happens.

What's deliberately kept contained, so that switching services doesn't mean
redoing anything: the `action` URL and the hidden fields in `contacto.astro`,
and the name of the data processor in `privacidad.astro`.

## Consequences

### The key is public by design, and that has to be written where it's seen

The *access key* **travels in the HTML the browser serves**. There's no way to
hide it and no need to: what protects it is that it can only deliver to the
account it was registered with. Whoever copies it can't read messages or
redirect deliveries; at most, send submissions to its owner's mailbox.

The failure this prevents is concrete and predictable: someone sees a key in
the HTML, treats it as a leaked secret and moves it to a CI secret. There **it
does nothing** —the build inlines it all the same, because it has to be in the
HTML for the form to work— and on top of that there's one more secret to
maintain. If a key ever becomes a nuisance, it gets **revoked** in the
service's dashboard. That's why the comment lives right next to the constant in
`src/config.ts` and not only in the documentation.

### RGPD (GDPR) consent can't depend on JavaScript

This is the part where the "no backend" decision has legal consequences, and
that's why it goes in the ADR and not just in a comment:

- **The `<form>` has a real `action` and `method`**, not just an
  `addEventListener`. Without JS the browser does the POST and the service
  responds with its own thank-you page: you lose the polish, not the message.
- **And that's why the form doesn't carry `novalidate`.** With native
  validation on, the browser blocks submission with the consent checkbox
  unticked **even without JS**. With `novalidate`, the mandatory consent would
  go away with the script — and it's exactly the check that can't depend on the
  script arriving.

The script only intercepts to show the status without reloading. The no-JS
path still delivering is what allows native validation to be the only guard
without having to duplicate it.

### The privacy text splits in two

The clauses that talk about the form —the purpose with its fields, the consent
checkbox, and the **data processor**— hang on there being a key. Without one,
the text describes a single processing activity (whoever writes by email) and
mentions no processor at all.

It isn't elegance: a privacy text describing a form the site doesn't have is
**a published false statement**. And naming a data processor is a direct
consequence of this decision — choosing an external service is bringing a
third party into the processing of personal data, and that has to be declared.
It's the legal price of having no backend, and it's paid with a paragraph.

Consequence when reviewing: `privacidad.astro` is **two texts, and only one
shows when building**.

### The gate doesn't build the form path

`pnpm check` builds the keyless branch, which is the default one. So a markup
error inside the `<form>` isn't caught by anyone until someone sets a key. When
touching that branch it has to be built by hand; the recipe is in
[`contact-form.md`](../context/contact-form.md#how-to-review-it).

### And there's a failure that can never be automated

**You have to send a real message through the published form and check that it
arrives — and that it doesn't land in spam.** The POST returning
`success: true` only says the service accepted it. Whether the submission lands
in the inbox depends on the destination mailbox's provider, and it's a perfect
silent failure: everything green and nobody receives anything. It's in the
bootstrap ritual in the [README](../../README.md#the-contact-form) because it's
the only setup step that can't be checked from the repo.

## When it stops holding

- **When the form has to do something with the data besides delivering it**:
  store it, check availability, take payment, integrate with a calendar. Then
  it's no longer a contact form, and a delivery service doesn't stretch that
  far. It also reopens
  [ADR-0004](0004-hosting-cloudflare-workers-static-assets.md), because static
  hosting rested on there being nothing to run.
- **When the volume or sensitivity of the data makes the third party
  unacceptable.** A form that collects health data, for example, requires
  looking at the data processing agreement with a different lens — and the
  answer may be not to use a free service.
- **If the service shuts down, starts charging or stops delivering.** That does
  **not** reopen this decision, only the transport: you switch services by
  touching the three contained places above. The underlying decision —no
  server of our own— still stands.
- **And it doesn't stop holding because of this:** the key being visible in the
  HTML. That's the design, not a leak.

## Verification

Checked with a browser and a sample key:

- with the consent checkbox **unticked**, the browser blocks submission and
  **no request goes out** to the service's endpoint;
- with the checkbox ticked, the POST goes out;
- when the response isn't good, the error state appears on screen and offers
  the contact email as a way out.

And the site's two branches, built separately: without a key, `/contacto/`
contains no `<form>`; with a key, it contains one. The detail, the two branches
of the privacy text and the prose spacing that has to be reviewed by hand are
in [`docs/context/contact-form.md`](../context/contact-form.md).

What is **not** measured: a real submission against a real account. That's a
bootstrap step, not a repo one.
