// @ts-check
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import { SITE_URL } from "./src/config.ts";

// The long reasoning behind these decisions is in docs/context/skeleton.md,
// along with the checks that back them. Only what you need to know so you
// don't undo them by mistake stays here.
// https://docs.astro.build/en/reference/configuration-reference/
export default defineConfig({
  // The domain isn't written here: it comes from src/config.ts, which is the
  // site's single source of truth. If it appears twice, it's a bug.
  site: SITE_URL,

  // trailingSlash and build.format are a single decision, not two independent
  // settings: together they leave a single canonical form of each URL —the one
  // ending in "/"— and make the disk have the same shape as the URLs
  // (/sobre-mi/ ↔ dist/sobre-mi/index.html). That's what makes it possible to
  // verify the site by looking at files instead of serving it, and it's what
  // has to be replicated on the CDN so it doesn't serve a second form of each
  // URL. If one of the two is touched, the check (#3) and Cloudflare (#5) need
  // reviewing.
  trailingSlash: "always",
  build: {
    format: "directory",
  },

  // Astro 7 introduced 'jsx' as the default value, which applies JSX's
  // whitespace rules and eats the space between two inline elements separated
  // by a line break (<em>one</em>⏎<em>two</em> → "onetwo").
  // The formatter splits those lines on its own, so the bug introduces itself,
  // and it doesn't break the build: it shows up as a visual error someone has
  // to catch by reading the page. With true there's no need to sprinkle {" "}
  // by hand; the price is giving up JSX's rules, which aren't needed here.
  compressHTML: true,

  integrations: [sitemap()],

  image: {
    // The two options necessarily go together: responsiveStyles does nothing
    // without a layout ("constrained", "full-width" or "fixed"), either in the
    // config or in the component prop. Turning it on alone —as the reference
    // site does— leaves an inert setting that looks active.
    // "constrained" is the right one for a showcase site: the image adapts to
    // its slot without exceeding its original size, which is exactly what
    // avoids serving huge images to small screens.
    layout: "constrained",
    responsiveStyles: true,
  },
});
