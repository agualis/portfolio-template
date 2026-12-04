# ADR-0007 — `compressHTML: true`: the template stays where Astro 7 no longer is

Status: Accepted (2026-12-03)
Owner: developer

## Context

Astro 7 changed the default of `compressHTML` from `true` to `'jsx'`, which
applies JSX whitespace rules when compressing the HTML. Reproduced in this repo
with a test page, same source and changing only the option:

```astro
<p>
  <em>one</em>
  <em>two</em>
</p>
```

| `compressHTML` | Output |
|---|---|
| `'jsx'` (default in 7) | `<p><em>one</em><em>two</em></p>` → **"onetwo"** |
| `true` (what we use) | `<p> <em>one</em> <em>two</em> </p>` → "one two" |

`'jsx'` keeps the space only if the two elements are on the **same line**; if
the separator is a line break, it swallows it.

And here's what turns a formatting detail into a structural decision: **the
line break isn't put there by whoever writes the sentence, it's put there by
the formatter**. `oxfmt` splits long lines on its own when running
`pnpm format`, so the defect is introduced **after** the text is written, in
prose that was already fine. In Spanish prose with links and bold text —which
is exactly what a showcase site and its legal pages contain— it happens on its
own.

The failure mode is the worst possible: **it doesn't break the build**. No
layer of the quality gate sees it —the gate has no opinion on markup— and the
source file reads perfectly. It comes out as a visual error someone has to
catch by reading the published page, word by word.

## Decision

**`compressHTML: true`, set explicitly in `astro.config.mjs` with the why next
to it.**

This template departs from Astro's default in five options
—`trailingSlash` and `build.format` are [ADR-0001](0001-one-canonical-form-per-url.md),
and `image.layout` with `image.responsiveStyles` go together and their why is in
[`skeleton.md`](../context/skeleton.md#imageresponsivestyles-does-nothing-without-imagelayout)—,
but `compressHTML` is the only one where **Astro moved and we stayed**: the
other four pick a value over a default that never changed. That difference is
what earns it its own ADR rather than a line of comment, because it's the one
that creates the risk: a value that contradicts the **new** default is exactly
what someone "fixes" later —an agent normalising the configuration, or a person
reading the release notes— by putting it back to the default without knowing
what it was buying.

The real alternative, which exists, is rejected: keep `'jsx'` and sprinkle
`{" "}` by hand where needed. It requires remembering it in every paragraph of
every page, forever, in a repo whose content will be written by people who
haven't read this document.

## Consequences

### What's given up, stated plainly

JSX whitespace rules. They can't be used, and with them goes the ability to
control spacing by placing elements on the same line or not. They aren't
needed here: there's no JSX in this repo, and `true` compresses losslessly.

### This doesn't cover the other spacing problem, which is a different one

It's worth not confusing them, because both are "a space where there shouldn't
be one". `compressHTML: 'jsx'` **removes** a space that was needed. The Astro
prose gotcha —documented in [`legal.md`](../context/legal.md) and expanded in
[`contact-form.md`](../context/contact-form.md)— **adds** one before a
punctuation mark, because in an Astro template the line break is emitted as a
real space.

`compressHTML: true` is the reason the second one exists: the space is kept.
They're the same coin and both sides have to be accepted. The good side —not
losing spaces in prose— pays better than the bad one, because the extra space
can be caught with a check on the built HTML and the missing space can't be
told apart from a compound word. That check is on its way to being mechanical
in [issue
#25](https://github.com/agualis/portfolio-template/issues/25).

### If a site wants the JSX behaviour

It's a one-line change in `astro.config.mjs`. What isn't one line is what
comes after: reviewing the prose of every page looking for words stuck
together, and picking up the `{" "}` habit. That's why it isn't left as "tweak
this if you like" but as a decision that gets reopened.

## When it stops holding

- **When Astro stops offering `true`** and `'jsx'` is the only behaviour. Then
  this can't be sustained and what comes in is the `{" "}` discipline, with a
  check on `dist/` that looks for words stuck together — which is new work and
  not a line of config.
- **When prose spacing stops depending on the formatter.** If `oxfmt` ever
  stopped splitting lines inside paragraphs, or the documentation and content
  stopped going through it, the central argument —"the defect is introduced by
  the formatter, not the author"— falls and the decision can be reopened at no
  cost.
- **And it doesn't stop holding because of this:** someone noticing that
  `'jsx'` is the framework's default and that going against the default is odd.
  That's the reason this ADR exists, not an argument for revising it.

## Verification

Reproduced in this repo, not deduced from the documentation: the table above
comes from building the same test page with both options and reading the
emitted HTML. That measurement is all there is, and it lives here —
`skeleton.md` had its own and was reduced to a pointer to this ADR so as not
to maintain two copies.

The other side of spacing —the **extra** space before a punctuation mark, which
this decision makes possible— is measured in
[`legal.md`](../context/legal.md) and in
[`contact-form.md`](../context/contact-form.md), with the recipe for catching
it.
