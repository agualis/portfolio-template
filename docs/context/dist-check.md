# The `dist/` check: what was decided when porting it

The piece was extracted from the reference project's `scripts/check.mjs`,
which is where the idea of the two gates comes from. What can't be ported is
what's specific to that project, and each case was resolved in a different
way.

### `config.ts` is actually imported; the regex went entirely

The reference project reads the `NAV` routes with a regular expression over
the **text** of `config.ts` —a regex that looks for `href:` followed by a
quoted route, with any of the three quote types—. It works, and it's fragile
for the obvious reason: it depends on how the file is formatted. In a
template, every site inherits that, and `oxfmt` rewrites `config.ts` every
time someone runs `pnpm format`.

Measured before deciding, with the Node from `.nvmrc` (v24.13.0) and no flag
at all:

```sh
node -e 'import("./src/config.ts").then(m => console.log(m.NAV))'
# [ { text: 'Inicio', href: '/' } ]
```

Out comes the object, with no experimental warning and no flags: *type
stripping* has been on by default since 22.18 and in 24 it no longer prints
`ExperimentalWarning`. So the script does a normal static `import` and the
regex **doesn't stay as plan B**: a second path that almost never runs is a
path nobody tests, and the silent fallback is precisely what this file chases
elsewhere (`image.responsiveStyles`).

That imposes a real condition on `config.ts` —only "erasable" syntax—, and
**the condition is kept in the script's header**, which is where whoever
breaks it will read it. Here, only the measurement backing it: seeding an
`enum` in `config.ts`, Node stops with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` and
the exact line. That's a perfectly acceptable failure mode —loud and
immediate—, and it's the reason the condition doesn't need a check of its own.

### From one specific domain's typo to a rule with no proper names

The reference project checked for a typo inherited **from its own past** —its
domain written with a syllable missing— with a `test()` over the text of
`config.ts`. That doesn't generalise by looking for another string: it
generalises by changing the question. The version here doesn't know which
domain is the right one; it knows which one `SITE_URL` says it is, and checks
that **the built HTML agrees**. The same mechanism catches three accidents
that are the same one wearing a different face:

| What shows up in `dist/` | How it's detected |
|---|---|
| `https://ejmplo.com/` | edit distance ≤ 2 from `SITE_URL`'s host |
| `https://staging.ejemplo.com/` | it's a subdomain of ours (or we're one of its) |
| `https://algo.pages.dev/` | the stack's preview suffix |
| `http://localhost:4321/` | development host, or an explicit port on one of our URLs |

What the rule does **not** do is forbid foreign hosts: a link to
`instagram.com` is at distance 10 and passes without a word, which is what has
to happen on a site with links to social networks.

And from that comes the deviation worth keeping on file, because issue #3
literally asked that *"no absolute URL in the HTML points to a host other than
`SITE_URL`"* and **that's not what's implemented**: as written, the rule would
break on the first Instagram link. What's implemented is narrower —only the
hosts that *should* be ours—, with the resulting hole: a test domain with its
own name (`otro-nombre.net`) passes. The limits are in the script's header,
under "What this check CANNOT see", which is where whoever depends on them
will read them; they aren't repeated here.

A legitimate case the heuristic flags all the same —a subdomain of our own
hosted elsewhere— is the reason `ALLOWED_EXTERNAL_HOSTS` exists, and the
reason it's at the top of the script and not in a separate config file: an
exception has to cost writing the reason next to it.

### Two checks the issue didn't ask for

They're there because they're the **non-heuristic** form of the same rule, and
they earned their place when tested: `canonical` and `og:url` aren't links,
they're the page declaring its own address, so there a foreign host is never
legitimate and the check needs no threshold and no allowlist. The same goes
for the sitemap's `<loc>` entries. When seeding a `canonical` to
`otrodominio.net` —distance 10, its own name— it turned out to be the **only**
one of the checks that catches it: it's exactly the hole the host heuristic
leaves open, and it's where it costs the most, because a canonical pointing to
another domain tells Google to index the other one.

### The only check that reads the text and not the markup (#25)

Everything else in this script looks at attributes and tags. Punctuation
spacing looks at **the text you see**, and that forces it to have its own
extractor: comments, `<script>` and `<style>` are removed, tags are deleted
along with their attributes, `&nbsp;` is undone and whitespace is collapsed
the way the browser collapses it. The defect it's after is described in
[`legal.md`](legal.md): in Astro the line break between a tag and what follows
is emitted as an actual space, so `</a>` and a comma on the next line publish
`hola@ejemplo.com ,`.

**Collapsing whitespace is the piece that makes this work**, and it's exactly
what the manual recipes that existed before didn't do: their regex was
`.{40}\s[,.;:]` over the raw HTML, and `.` doesn't match line breaks — that
is, it couldn't see the one character the defect is about. Checked both ways:
with the defect present in front of an `ExternalLink`, the old recipe gave 0
warnings.

Four decisions made while implementing it:

- **It runs in regression, not only in `--release`.** It is a publishing
  failure, yes, but it's deterministic and costs nothing: every page was
  already being walked. Leaving it for the release gate would mean finding out
  about the defect when it can no longer be fixed without another deployment.
- **`sr-only` text is removed**, and that isn't cosmetic. Measured both ways:
  the real `ExternalLink` case is caught with the note inside or outside —its
  line break comes after the note—, but the sibling form
  `Visible <span class="sr-only">note</span>, comma` is **only** caught by
  removing it, and on screen it reads `Visible , comma`.

  The pattern only removes a note **with no markup inside**. The one that
  allowed nesting closed on the wrong `</span>` and swallowed surrounding text,
  which is a check lying; this way, a note with a tag inside stays and the only
  thing lost is *its* case.
- **`<script>` and `<style>` are removed preventively, and it's worth saying
  so.** Measured: today they don't change this site's verdict —the only inline
  script is the JSON-LD and Astro bundles the rest into a separate `.js`, and
  there's no `url(` in the CSS—. They're removed because their content isn't
  prose and the pattern would fire on it: a method chain split by the
  formatter (`fetch(x)` and `.then(…)` on the next line) is exactly whitespace
  before a dot. What does **not** need guarding is a `>` inside an attribute
  value: Astro emits it as `&gt;` (checked by seeding it), so tag deletion
  doesn't get thrown off.
- **Numbers are discarded by the digit on the right**, which is what #8's
  manual check did, and it leaves a residue that was deliberately **not**
  covered up: `1 . 2`, with whitespace on both sides, gets flagged. The issue
  mentioned it as a case to exclude and here it's flagged on purpose — on
  screen it's just as broken, and the way it appears is exactly the Astro
  gotcha, not a correctly written number.

And the blind spot, which is the same one this whole script has: it only sees
the text the build **emits**. `privacidad.astro` and `contacto.astro` are
conditional, so one pass of the gate covers one text out of four
([`contact-form.md`](contact-form.md)).

### The legal routes and the 301 map came out of the script

Two things the reference project has hard-wired and this one doesn't:

- Its three legal routes, which lived in a constant in the script itself
  (`PLANNED_EXTRA`) because they aren't in `NAV`. Now they're `EXTRA_ROUTES`
  in `config.ts` (#4), and the script doesn't distinguish: it adds up the two
  lists and that's it.
- Coverage of the 301 map against its old domain's inventory. That's
  scaffolding for **its** migration, not for a template. A generic version
  —"every destination in `public/_redirects` resolves in `dist/`"— makes
  sense, but that file comes with #5: writing it now would be a check that
  skips itself for lack of a file, i.e. inert.

And a simplification that came up when testing it: the reference project
reports a declared-but-unbuilt route twice —once for coverage and once for
"linked but not built"— because its coverage only walked `NAV` and the legal
pages slipped past it. Here coverage walks `NAV` **and** `EXTRA_ROUTES`, so
the second branch didn't add a single case: it only tripled the output. It's
been removed.

### The icon is the only placeholder with a brake (#35)

The repo has placeholders everywhere —`ejemplo.com`, `Nombre del sitio`,
`template-not-renamed`— and **none** of them breaks the gate. Careful with
that last point, because there's a sentence that says the opposite: the
context of [ADR-0003](../adr/0003-bootstrap-is-a-checklist-not-a-script.md)
treats `https://ejemplo.com` as handled "because it breaks the domain
consistency of `scripts/check.mjs`", and **that's not so** — that check
compares the HTML against `SITE_URL`, and an example domain is perfectly
consistent with itself. Checked: until #35, this repo passed
`pnpm check:release` green with `ejemplo.com` as its domain. The icon does
break it, and that's not inconsistent: the others ship commented out or
empty, and the icon ships in place because a browser without an icon draws
its own (why it lives in `public/` is in
[`config-and-layout.md`](config-and-layout.md)).

What's searched for is **a comment inside the SVG** (`ICON NOT REPLACED`)
and not the file's hash. With the hash, tweaking the
placeholder's colour —which is exactly what someone does right before
replacing it— would silently switch off the brake; with the comment, what
switches it off is replacing the file, which is the usual case, or deleting
the line by hand, which is a decision.

It goes through `notePending`, meaning it's bootstrap work and not a failure,
and from that comes what was seeded:

| State of `dist/favicon.svg` | `pnpm check` | `pnpm check:release` |
|---|---|---|
| the template's | 0, with one pending item | **1** |
| replaced (without the marker) | 0 | 0 |
| deleted, with the `<link>` in place | **1**, six link failures | 1 |

Two known ways to switch off the brake without replacing the icon, in case
they ever need explaining: running the SVG through an optimiser that strips
comments —svgo does so by default, and none is set up here— and renaming the
file along with its tag, because the check looks for `dist/favicon.svg` by
name. Both require a deliberate action, which is exactly what the hash
alternative didn't require.

The row above has a consequence to keep in mind when working in this repo:
**the template, before anyone starts a site from it, doesn't pass its own
release gate**, and that's intended —with `ejemplo.com` as its domain it isn't
publishable—. The gate for commits and pull requests is `pnpm check`, which
stays green. And it's also the only one that runs on a push to the template's
`main`: its `deploy.yml` skips the release gate and wrangler (#49, in
[`ci.md`](ci.md)), because with this brake its `main` was red by
construction.

#### A provisional icon is a reminder, not a pending item (#64)

The first site built from the template had a real icon on the way —the
client's logo existed only as a JPEG— and a deploy blocked by this brake. The
way out was cropping the logo into the SVG and deleting the marker, and that
deleted the only trace that the icon was temporary: the gate went green and
stayed green with no way of knowing something was left to do.

So there's a second marker, `ICON PROVISIONAL`, and a third list in the
result next to `failures` and `warnings`: **`reminders`**. A reminder is printed
by both gates and fails neither, because it doesn't describe unfinished
bootstrap but a temporary choice someone made knowingly. It doesn't go through
`notePending` for that reason: in `--release` it would become a failure, and
the release is exactly what a provisional icon must not stop.

If both markers are in the file —someone tagged the placeholder as provisional
instead of replacing it— the template's wins and the release still fails.
Seeded both ways: switching off the provisional branch turns its test red.

### Check 11: links to another site open in another tab (#64)

The convention already had a component, `ExternalLink.astro`, and the first
site still shipped its social icons as plain `<a>` that left the page. The
reason was the component: it took only `href`, and an icon-only link needs an
`aria-label`, so the icons were written by hand. Two fixes, because each one
alone leaves the hole open: the component now passes every attribute through,
and the check fails on any `<a>` in `dist/` whose `href` is an absolute or
protocol-relative URL to a host other than `SITE_URL`'s without
`target="_blank"` and a `rel` containing `noopener` (or `noreferrer`, which
implies it).

It's a failure in both gates and not a pending item: an external link in the
same tab is a defect the visitor sees, not unfinished bootstrap. `mailto:` and
`tel:` don't match the URL shape and stay out, as do the site's own absolute
URLs. The tests of check 3 seed their external links through a `newTab()`
helper for that reason, so they keep failing only on their own defect.

### It used to be verified by hand, and that was the problem (#39)

Until #39, every check in the script was verified by hand by seeding its
failure on `dist/`: broken internal link, declared route not built (in both
modes), the four hosts in the table above, explicit port, foreign `canonical`,
missing sitemap, missing `dist/`, `SITE_URL` without a scheme, the allowlist
escape valve, and a `data-href` that must **not** count as a link. #25 added
punctuation spacing, seeded with a throwaway page reproducing both forms of
the defect —a comma after a `</a>` and another after an `ExternalLink`—: gate
red with the page, green without it, and green too in all four combinations of
conditional text.

That left the script with the worst failure mode a safety net can have: if a
check stops detecting what it used to detect, **the gate goes green**. No
error, no warning, no signal — just a net that's no longer there, and on top
of that it gets copied into every site cloned from the template. It's #25's
reasoning one step further: a rule that depends on someone remembering to
check it is, in the long run, a rule that doesn't exist; a check without a
test is a rule that **seems** to exist.

Which runner was chosen and why the step goes where it goes, in
[`static-gate.md`](static-gate.md). Here, what belongs to the piece itself.

#### The seam was the prefactor, not the tests

Before, there was no way to feed it a fake `dist/`: the directory came from a
constant computed from the repo root, and the script ran for its side effects
—it accumulated failures and warnings in two module-level lists and exited
with a code—. Now the file is **a module first and a program second**:
`checkDist({ dist, release })` receives the directory and returns
`{ failures, warnings, pages }`, and the shell at the end prints the report
and picks the exit code. Without that cut, every test would have to spawn a
process and parse text, which is slow and fragile; with it, a test is three
lines.

Two things stayed in the shell on purpose, because they aren't checks on the
site but checks that there's something to check: that `dist/` exists and that
`SITE_URL` can be parsed. The second forced moving the host computation
**inside** the function — at module level, an unreadable `SITE_URL` blew up
with a `new URL` exception on importing the file, i.e. before the shell could
explain what shape was expected.

The four outputs were compared one by one with those from before the
prefactor —regression, release, no `dist/` and `SITE_URL` without a scheme—:
same text, same exit code. And importing the module checks nothing and prints
nothing, which is what's needed to be able to test it.

#### The harness, and why it counts failures

`scripts/check.test.mjs` sets up a `dist/` in a temporary directory from a
"route → content" map. It starts from a **healthy** site —zero failures and
zero warnings in both gates— and each test seeds **one** defect on top. That's
what allows asserting "exactly one failure" instead of "at least one", and
that requirement is half the test: a check that starts firing where it
shouldn't breaks the tests of the others.

The cases are **derived** from `config.ts` instead of writing `ejemplo.com` by
hand —the typo is the site's host with one letter fewer, the subdomain is
`www.` plus the host—, so renaming the template's domain doesn't leave a test
lying here.

#### Seeding in reverse: fourteen mutations

Tests passing doesn't prove they guard anything. What was measured is the
opposite: breaking the script on purpose, one at a time, and seeing whether
the tests go red. Fourteen mutations, **all fourteen red**:

- **Nine checks switched off at the root**: route coverage, internal links,
  host heuristic, self-references, `og:image`, missing sitemap, missing
  `robots.txt`, canonical form and template icon.
- **Four details that avoiding false positives depends on**: the `\s` that
  separates `href` from `data-href`, the removal of `<script>` and `<style>`,
  the removal of `sr-only` text, and the numbers exception. The last three
  belong to the tenth check —spacing—, which is thus covered from both sides:
  ceasing to see its case and starting to see what isn't one.
- **The contract between the two gates**: removing `--release`'s hardening of
  warnings.

It's the measurement that justifies everything above. Without it, all you'd
know is that the script passes its own tests, which is compatible with testing
nothing.

There's a fifteenth mutation, seeded during review, that did **not** go red:
the allowed-hosts escape valve. It's below, with what the tests don't cover,
which is where it belongs.

#### What the tests don't cover

- **The shell's two preconditions**, for the reason given above: they're
  `console` and `process.exit`, and checking them requires spawning the
  process the harness exists to avoid spawning. They're still verified by
  hand, and they're on the list of seeded failures at the start of this
  section.
- **The `ALLOWED_EXTERNAL_HOSTS` escape valve**, and this one really is a check
  that can't be tested through the seam #39 opened: the list is a module
  constant and doesn't come in through `checkDist({ dist, release })`, so no
  test can fill it. Measured by seeding in reverse: switching off its
  `|| allowedHosts.has(host)` leaves the tests **green** —the only mutant that
  survived—. It wasn't fixed by passing it in as a parameter, which would mean
  widening the signature just for the tests and for a list that ships empty in
  the template. So it's noted down: whoever adds a host to that valve is left
  with no net underneath, and the only thing replacing it is the reason
  written next to it that the constant's comment demands. The day that list
  stops being empty on a real site, that's what will have changed.
- **Nothing that needs the network**, and while writing them no check came up
  that asked for it: `check.mjs`'s seam is the disk, so its tests' seam is a
  temporary directory. What does need the network is still where it was —in
  "what this check cannot see", in the script's header, and in the `curl`
  recipe in [`seo.md`](seo.md)— and #39 didn't move it a millimetre.
