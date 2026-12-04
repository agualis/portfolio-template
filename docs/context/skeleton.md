# The skeleton: `astro.config.mjs`, Node and images

## Why `compressHTML: true` and not the default `'jsx'`

→ **[ADR-0007](../adr/0007-compresshtml-true-against-astro-7-new-default.md)**,
which is where this decision lives and the only place it's argued. It contains
the measurement: the same page built with both options and the HTML each one
produces.

The summary, so you don't have to open it: Astro 7 changed the default to
`'jsx'`, which **eats the space between two elements separated by a line
break** —and the line break is put there by the formatter, not by whoever
wrote the sentence—. Of the options where this template doesn't use the
default, it's the only one where **Astro moved and the template stayed put**;
the others choose against a default that never changed. That's why it has an
ADR: so nobody "fixes" it by putting it back to the new default. (The list of
which ones those are lives in the ADR, not here: a count written in two places
is the bug this repo keeps chasing.)

---

## Why Node 24 and not the current LTS

→ **[ADR-0008](../adr/0008-node-24-one-lts-behind-on-purpose.md)**, which is
where this decision lives and the only place it's argued. It contains the
versions the Workers Builds image preinstalls, the split between `.nvmrc` and
`engines.node`, and the `packageManager` versus the image's pnpm question.

The summary, so you don't have to open it: **the ceiling is set by Cloudflare,
not Astro**, and Cloudflare stays one LTS behind on purpose. The template does
the same, for the same reason. The review trigger is concrete: when Cloudflare
announces the move to the next LTS in its *changelog*, bump `.nvmrc` and
nothing else.

---

## `image.responsiveStyles` does nothing without `image.layout`

Pasito has `image: { responsiveStyles: true }` and nothing more. Checking the
option in 7 turned up the fine print, in Astro's own types
(`astro/dist/types/public/config.d.ts`):

> This option is only used when `layout` is set to `constrained`, `full-width`,
> or `fixed` using the configuration or the `layout` prop on the image
> component.

Without `layout` —neither in the config nor in each `<Image />`'s prop— the
option is **inert**. That is: the setting extracted from the reference project
because it "optimises images" wasn't optimising anything on its own there
either. It's the worst kind of configuration: the kind that looks active and
isn't, and that nobody reviews because it's already in place.

Here the two go together, with `layout: "constrained"`: the image adapts to its
slot keeping its aspect ratio, without exceeding its original size. That's the
right value for a showcase site and the one that avoids the real problem,
serving huge images to small screens. It can be overridden image by image with
the `layout` prop.

Two notes for later: `image.objectFit` also requires `layout`, and the site
that starts from the template (#11) is the first one that will have real
images to check this looks as expected. Until then, the decision is verified
against the documentation but not by eye.

---

## `trailingSlash: "always"` + `build.format: "directory"`

→ **[ADR-0001](../adr/0001-one-canonical-form-per-url.md)**, which is where
this decision lives and the only place it's argued.

The summary, so you don't have to open it: these aren't two independent
settings, they're **one** decision, and both the dist check's route
normalisation (#3) and Cloudflare's `html_handling` (#5) hang off it. If you
change either of the two options, you have to review all three.
