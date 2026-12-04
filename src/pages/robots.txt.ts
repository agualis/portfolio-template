/*
 * `/robots.txt` — an endpoint, not a static file in `public/`.
 *
 * The difference isn't one of style: the `Sitemap:` line has to carry the
 * **absolute** domain, and a file in `public/` would force writing it there by
 * hand. That's the site's domain a second time, which is a bug according to
 * AGENTS.md — and one of the kind that doesn't warn you: when starting a new
 * site from the template `SITE_URL` gets filled in and robots is left pointing
 * at `ejemplo.com`'s sitemap.
 *
 * It's `text/plain` on purpose and not the header Astro would set from the
 * extension: without it some crawlers don't parse it.
 *
 * ## Two things worth knowing before touching it
 *
 * **It's served without a trailing slash** —`/robots.txt`, never
 * `/robots.txt/`— even though the rest of the site runs on
 * `trailingSlash: "always"`. That's Astro 7's behaviour for endpoints with an
 * extension in their name, and it's independent of that option
 * (docs/context/astro-7.md). The exception doesn't stop at Astro: the CDN also
 * has to serve it without forcing the slash, and that's checked with `curl`
 * against the deployment, not in `dist/` (docs/context/seo.md).
 *
 * **It opens the whole site to crawlers**, and the staging host's `noindex`
 * doesn't come from here: it's an `X-Robots-Tag` header in `public/_headers`.
 * It can't be solved in this file because a robots.txt can't tell which host
 * it's served from, and a `Disallow: /` here would also keep the real domain
 * out of Google.
 */
import type { APIRoute } from "astro";
import { SITE_URL } from "../config";

export const GET: APIRoute = () => {
  // `sitemap-index.xml` and not `sitemap.xml`: it's the name `@astrojs/sitemap`
  // emits. The other one is the classic mistake, and it fails silently — that's
  // why `scripts/check.mjs` checks that this URL really exists in `dist/`.
  const content = [
    "User-agent: *",
    "Allow: /",
    "",
    `Sitemap: ${SITE_URL}/sitemap-index.xml`,
    "",
  ].join("\n");

  return new Response(content, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
};
