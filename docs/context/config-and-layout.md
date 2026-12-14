# `config.ts` and the minimal layout

## `config.ts`: three places where the reference project duplicated a value

The "no site value twice" convention (AGENTS.md) was applied when porting
`src/config.ts`, and doing so turned up three copies that go unnoticed in the
reference project because both values happen to match. They're written down
here so nobody "fixes" them back:

- **The phone number was there twice**, as `telefono` ("692 622 220") and
  `telefonoLink` ("+34692622220"): the same number in two formats. Here it
  lives only in `phone`, and the link is built by `phoneHref()`, stripping
  everything that isn't a digit and prepending `countryCode` (Spain by
  default). The duplicated version fails the bad way: one gets updated and the
  other doesn't, and the call button dials the old number for months without
  anything failing.
- **The city was there twice**, in `SITE.ciudad` and in `CONTACTO.ciudad`. It
  stays in `SITE.city`, and from there it's read by the footer's `address` and
  the JSON-LD's `areaServed` (#10). `CONTACT` only holds what belongs to the
  postal address: street and postal code.
- **The legal routes were written in the footer**, not in the config. They go
  in `EXTRA_ROUTES`, which is both the footer's secondary strip and the list of
  routes outside `NAV` that #3 counts for route coverage.

And one decision that isn't about duplication but about **failure mode**: the
optional fields of `CONTACT` ship **commented out**, not with an example value.
A placeholder someone forgets to delete ends up published —"Calle Falsa 123"
on a real site—, while a commented-out one simply doesn't exist. This also
makes the repo's default state the case #4 asked to verify: the site builds
with `CONTACT` reduced to just `email`.

## The template's header has no JavaScript

The reference project's header has a hamburger, submenus on hover, closing
with Escape and on outside click: about 70 lines of script and a *breakpoint*
at 1160px **calculated by hand for six specific links and a button**. None of
that can be ported to a template, which doesn't know how many links it will
have: the same cutoff with nine links leaves the row broken, and with three it
wastes the width.

Here the navigation is a nested list that wraps across several lines when it
doesn't fit (`flex-wrap`), with children indented and always visible. It works
with a keyboard, with a screen reader and without JS, and it behaves the same
with three links as with twelve. The first site that needs a collapsible menu
adds it once it knows its real menu, which is when that *breakpoint* can be
calculated.

## The first approved design goes into the chrome, not into one page (#64)

A site's design usually arrives as **one** page —the home— and that's where
the trap is. On the first site built from the template, the home got its own
header and footer inside its component, and the layout grew a prop to skip
the shared ones on that page. Every other page kept the template's bare
chrome, and the client saw the difference before anyone else did: the same
site with two menus, one of them looking like it was from another decade.

The rule, for whoever turns the first approved design into code:

- **Header, footer, palette and fonts are the site's, not the page's.** They go
  into `Header.astro`, `Footer.astro`, `global.css` and the layout's imports,
  so every route gets them on the same commit. The home keeps only what is
  really its own: the hero, the featured work.
- **The layout has no switch to skip the chrome.** A page that needs a
  different width gets a prop for **that** (full-bleed `main`), and the header
  and footer are still rendered. A second header inside a page is the symptom.
- **The menu marks where you are.** The section the current route belongs to,
  and `aria-current="page"` only on the exact page: on a work page inside a
  portfolio category, "Portfolio" is the active section and no link is the
  current page.
- **Check it on an inner page**, not on the home: a category or a legal page
  is where a page-scoped design shows. `pnpm screenshot` takes both widths in
  one go ([`screenshots.md`](screenshots.md)).

When that site needed submenus, they stayed without JavaScript: the children
open on `:hover` and `:focus-within` under `@media (hover: hover)` with a
desktop width, and on phones the menu is a centred row with no dropdown.

## The layout doesn't set `og:image` by default

The reference project uses its homepage illustration as the fallback image
when sharing. The template ships no images, and an `og:image` pointing to a
file that doesn't exist is **worse** than not setting it: social networks
render a broken gap instead of ignoring the tag. Without the `image` prop,
`BaseLayout` emits neither `og:image` nor `twitter:card`. Whoever starts a new
site from the template (#11) is the one who has a real image to put there.

**#10 had to decide whether to generate one by default, and decided not to**:
what ships is the wiring —`src/og-image.ts`, one line pointing to a file in
`src/assets/`— and not the image. A filler image someone forgets to replace
gets published exactly where it's most visible, which is the WhatsApp card.
The full reasoning and what was measured when wiring it are in
[`seo.md`](seo.md).

## The icon does ship, and that's why it lives in `public/` (#35)

#35's decision is the opposite of the sharing image's, and the two files in
the repo that argue them say opposite things on purpose. What separates them
is **who requests the URL**:

- The sharing image is requested by WhatsApp's or LinkedIn's servers **after**
  reading the `<head>`, so it can have a hash in its name: it goes through
  `astro:assets`, gets optimised and the CDN caches it forever.
- The icon is requested by browsers that sometimes **don't read the HTML**
  (`/favicon.ico` is requested by default, and so do RSS readers and the odd
  bot), and besides it almost never changes. A hashed name is exactly what it
  doesn't want. It goes in `public/`, which Astro copies as-is, and the
  layout's tag points to a fixed path.

And since it ships **in place**, the icon can't repeat the trick of the
optional fields in `config.ts` —commenting out the line— nor that of
`og-image.ts` —not shipping the file—: a browser without an icon isn't left
without an icon, it draws its own. Hence the placeholder with a brake in the
gate, whose design is in [`dist-check.md`](dist-check.md).

### The tag is hard-wired, and what protects it is the gate

Making the `<link>` conditional on the file existing wasn't possible without
leaving the model: `public/` isn't in Astro's module graph, so the layout
can't know whether the file is there without going to disk on its own. And it
doesn't need to — an `href` to a file that doesn't exist is exactly what the
internal links check looks at. Measured by deleting `dist/favicon.svg` with
the line in place: `pnpm check` exits with 1 and **six** failures, one per
page. The "no icon" state is still legitimate, but you can't get there
halfway.

### Nobody validates the SVG, and it bites on the first try

The placeholder was written with the reference to the colours as-is
(`--ink`, `--background`) inside the header comment, and that **invalidates the
file**: an XML comment can't contain a double hyphen. The gate doesn't open
the SVG —`oxfmt` doesn't format it, and `check.mjs` doesn't look at it beyond
searching for the marker— and Astro copies it from `public/` without reading
it, so the failure would have travelled all the way to the browser, which does
reject it. It came up when rendering it with `sharp` to look at it. If you
touch the file, open it afterwards.

### What `Cache-Control` it gets, measured

An icon in `public/` doesn't fall under the `/_astro/*` rule in
`public/_headers`, and the question of whether it deserves its own was
answered by measuring, with `wrangler dev` and `curl` (the setup from
[`seo.md`](seo.md)):

| Request | `Cache-Control` |
|---|---|
| `/favicon.svg` | `public, max-age=0, must-revalidate`, with `ETag` |
| `/_astro/…css` (for contrast) | `public, max-age=31536000, immutable` |
| `/favicon.ico` | — **404**: there's no fallback, and with the SVG declared nothing modern requests it |

**It gets no rule**, and the reason is the opposite of `/_astro/*`'s: the name
has no hash, so an `immutable` would leave the old icon cached for a year after
a rebrand — the same trap as the commented-out `/fonts/*` template in
`public/_headers`. What it gets by default is revalidation with `ETag`: one 304
per visit, which for a file under a kilobyte is the right trade-off.
