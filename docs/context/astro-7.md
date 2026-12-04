# Astro: from the reference project (5.18.2) to the template (7.4.14)

`pasito-web` runs **Astro 5.18.2** and this template starts on **7.4.14**.
That's two *majors* apart, so **whatever is extracted from pasito gets adapted,
not copied verbatim**. Checked against the official
[v6](https://docs.astro.build/en/guides/upgrade-to/v6/) and
[v7](https://docs.astro.build/en/guides/upgrade-to/v7/) guides and, where
noted, reproduced by hand in this repo.

### What the skeleton already handles

| Change | How it's set up here |
|---|---|
| **Node floor**: the v6 guide asks for ≥22.12.0; the `engines` of `astro@7.4.14` as published on npm raises it to **`>=22.23.4`** (checked with `npm view astro@latest engines`, the only source that states it exactly: the upgrade guides don't mention 7's floor) | `.nvmrc` pins *major* `24` and `engines.node` declares `>=22.23.4`. The ceiling isn't set by Astro, which has none: Cloudflare sets it. See ["Why Node 24"](skeleton.md#why-node-24-and-not-the-current-lts). **Constraint for #6**: CI has to read `.nvmrc` instead of repeating the number by hand, because they are two places edited separately and today nothing stops them from drifting. Until #6 exists, consistency is an intention written down here, not something the repo guarantees. |
| **`compressHTML` changes from `true` to `'jsx'`** | Explicitly set to `true`: it's the only option where Astro moved and the template stayed where it was. The why is in [ADR-0007](../adr/0007-compresshtml-true-against-astro-7-new-default.md). |
| **`image.responsiveStyles`** — we had to check whether it still existed in 7 or had become the default behaviour | **It still exists and it still defaults to `false`.** What changed in v6 is *how* those styles are emitted (they used to be computed at runtime and injected into a `style` attribute; now they're generated into a virtual module at build time), not the option itself. It stays on, **paired with `image.layout`**: see below, because on its own it does nothing. |

### What bites when porting the next tickets

- **Zod comes from `astro/zod`**, not from `astro:content` or `astro:schema`: v6
  deprecated those. Astro 7 ships **Zod 4**. This affects any site that defines
  collections (the template ships none, on purpose).
- **Gone in v6**: `Astro.glob()`, `emitESMImage()`, `<ViewTransitions />` and
  *legacy* content collections.
- **The image service never upscales** any more, and it crops by default
  without needing `fit`.
- **Endpoints with an extension in their name** are served **only without a
  trailing slash**, and that holds *regardless* of `trailingSlash`. With
  `trailingSlash: "always"` on the rest of the site, that leaves an exception
  to keep in mind for SEO (#10) and for the dist check's route normalisation
  (#3): `/robots.txt` has no trailing `/` and **that's not a failure**. It also
  affects the files `@astrojs/sitemap` emits (`sitemap-index.xml` and
  `sitemap-0.xml`, not `sitemap.xml`), in case the check ends up verifying them.
- **Rust compiler** by default in 7, and stricter: an unclosed tag is an error
  and invalid nesting is no longer auto-corrected. When porting templates from
  pasito, what passed silently there breaks the build here. That's an
  improvement: it breaks in CI instead of in production.
- **Markdown defaults to Sätteri**, not remark/rehype, and
  `@astrojs/markdown-remark` **is no longer installed automatically**. To use
  remark/rehype plugins you have to install it and set
  `markdown: { processor: unified() }`. The `markdown.remarkPlugins` and
  `markdown.rehypePlugins` options still work and now also require that
  package, but **they are marked deprecated** in 7.4.14's own types ("will be
  removed in a future major version. Pass plugins to the configured
  `markdown.processor` instead"). In other words: if a site needs plugins, the
  way in is `markdown.processor`, not those two options, even if the examples
  you find out there use the old ones.
- **`src/fetch.ts` is a reserved name** in 7 (advanced routing is enabled by
  default). Don't create that file.
- **`@astrojs/db` no longer exists**, and underneath it all runs **Vite 8**.
