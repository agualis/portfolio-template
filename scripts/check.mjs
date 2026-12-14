#!/usr/bin/env node
// @ts-check
/**
 * Deterministic check of the built site.
 *
 * The seam is `dist/`, not the source code: what gets checked is what will
 * actually be served. A link can be perfect in the `.astro` and still break
 * because of the route Astro ended up emitting.
 *
 * ## Two gates, two yardsticks
 *
 *   node scripts/check.mjs            → REGRESSION (safe on every commit)
 *
 *       Fails only on what must never happen: an internal link to a route
 *       nobody has declared (that is, a typo), a URL pointing to a host that
 *       should be ours and isn't, an `og:image` pointing to a file that
 *       doesn't exist, a space before a punctuation mark in the served text,
 *       a link to another site that doesn't open in a new tab with `noopener`,
 *       and the three ways of silently breaking SEO —missing sitemap,
 *       `robots.txt` missing or pointing to a sitemap that isn't there, and a
 *       sitemap that publishes URLs in a form the site doesn't serve—. What is
 *       pending bootstrap work **warns, doesn't fail**: a route that is
 *       declared but not built yet, and the template icon not yet replaced.
 *
 *   node scripts/check.mjs --release  → COVERAGE (publication gate)
 *
 *       All of the above, plus it requires **every** route declared in `NAV`
 *       and `EXTRA_ROUTES` to exist in `dist/`. Warnings become failures, so
 *       here the unreplaced template icon stops the release.
 *
 *   Both modes also print **reminders**, which never fail: a temporary
 *   choice made on purpose, like an icon marked `ICON PROVISIONAL`.
 *
 * The split is the point, not an implementation detail: a site under
 * construction can't be measured with the yardstick of a published one.
 * Declaring in `config.ts` the pages you want before writing them is the way
 * of planning this template proposes, and with a single gate that would leave
 * the repo red from day one — which is how people learn to ignore a gate.
 *
 * They are run by `pnpm check` and `pnpm check:release`, which build first.
 *
 * ## No dependencies, and in a single file
 *
 * On purpose: every site created from the template inherits this, and it's one
 * of the first things someone will have to read and touch.
 *
 * The list of declared routes isn't maintained here either: it comes from
 * `src/config.ts`, which is **actually imported** (Node strips the types on the
 * fly; measured in docs/context/dist-check.md). That imposes a condition on
 * `config.ts`: only
 * **erasable** syntax. Type annotations, `interface` and `export type` are
 * fine; `enum`, `namespace` and constructor parameter properties are not. If
 * one slips in, Node stops with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX` and the
 * exact line.
 *
 * ## The seam for testing it: module first, program second
 *
 * The reviewer is `checkDist({ dist, release })`, which receives the directory
 * **from outside** and **returns** the failures and warnings instead of
 * printing them. At the end of the file is the command-line shell: it passes
 * in the repo's `dist/`, prints the report and picks the exit code.
 *
 * Two preconditions stay in the shell: that `dist/` exists and that `SITE_URL`
 * can be parsed. Why the cut is where it is, what it enables and what was
 * measured with it, in
 * [`dist-check.md`](../docs/context/dist-check.md).
 *
 * ## What this check CANNOT see
 *
 * It matters as much as what it does see, because it's what has to be
 * reviewed by hand:
 *
 * - **A typo in `SITE_URL`.** It's the definition of "our domain", so there's
 *   nothing to check it against. What it does catch is the rest of the HTML
 *   not matching it, which is the usual shape of the accident.
 * - **A test domain that doesn't look like ours**, such as
 *   `otro-nombre.net`. The host check can't forbid foreign domains —a site
 *   links to social networks— so it only flags the ones that *should* be ours:
 *   lookalikes, subdomains and preview domains. One with a name of its own
 *   passes without a word.
 * - **Relative links** (`../something/`) and **broken external links**: the
 *   former aren't used here (internal routes are site-absolute) and the latter
 *   would need the network, and then the check stops being deterministic.
 * - **Almost nothing about markup**: a11y, `<img>` without `alt`. The only
 *   exception is punctuation spacing, and it's here because the defect only
 *   shows in the emitted HTML: the `.astro` reads perfectly. See the table in
 *   AGENTS.md, which is where the split between layers is maintained.
 * - **Whether the CDN actually serves what's in `dist/`.** The seam is the
 *   disk, and `/robots.txt` is the case where that isn't enough: it exists as a
 *   file and could still arrive redirected to `/robots.txt/`. That's measured
 *   with `curl` against Workers, and the recipe is in docs/context/seo.md.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { EXTRA_ROUTES, NAV, SITE_URL } from "../src/config.ts";

/**
 * External hosts the site links to on purpose and that the check would flag
 * for looking too much like its own: a subdomain of yours hosted elsewhere
 * (`tienda.ejemplo.com` on an e-commerce platform) is, seen from `dist/`,
 * indistinguishable from a forgotten test domain. The difference is intent,
 * and intent is declared here.
 *
 * It's a valve, not a junk drawer: each host should carry its reason next to
 * it. A list that grows without written reasons isn't a legitimate exception,
 * it's the check being switched off bit by bit.
 */
const ALLOWED_EXTERNAL_HOSTS = /** @type {string[]} */ ([]);

/**
 * Suffixes of the stack's preview domains (Cloudflare) and development hosts.
 * One showing up in `dist/` means a test URL was left written in: the accident
 * that's hardest to notice, because the site works for whoever wrote it.
 */
const UNPUBLISHABLE_SUFFIXES = [".workers.dev", ".pages.dev"];
const DEVELOPMENT_HOSTS = new Set(["localhost", "127.0.0.1", "0.0.0.0", "[::1]", "::1"]);

/**
 * Edits up to which two hosts are considered the same misspelled domain.
 *
 * Two covers real typos —a missing letter, two swapped ones— without getting
 * close to foreign domains: `ejemplo.com` and `instagram.com` are 10 apart.
 *
 * The trade-off, in case someone sees an odd false positive: the **shorter**
 * the site's domain, the closer the others fall (with `ab.co`, `ab.io` is 1
 * away). That's what `ALLOWED_EXTERNAL_HOSTS` is for; lowering the threshold
 * to 1 would let half the typos through, and typos are what actually happens.
 */
const TYPO_THRESHOLD = 2;

/**
 * Marker carried inside the icon the template ships with. See check 10, at
 * the end of `checkDist`.
 *
 * It has to match the comment inside `public/favicon.svg`, and the README
 * tells the reader to look for it: changing it means changing all three.
 */
const TEMPLATE_ICON_MARKER = "ICON NOT REPLACED";

/**
 * Marker a site puts in an icon it ships **on purpose** as temporary. Check
 * 10 reports it as a reminder and never fails on it; the README section "The
 * site icon" is where a site learns to write it.
 */
const PROVISIONAL_ICON_MARKER = "ICON PROVISIONAL";

/**
 * `SITE_URL` is the value touched by the most hands in the whole repo, so its
 * failure is explained instead of surfacing as a `new URL` exception. Returns
 * the message to print, or `null` if the value is usable.
 *
 * @returns {string[] | null}
 */
const siteUrlProblem = () =>
  URL.canParse(SITE_URL)
    ? null
    : [
        `✗ SITE_URL is not a valid URL in src/config.ts: ${JSON.stringify(SITE_URL)}`,
        "  Expected the domain with scheme and no trailing slash: https://ejemplo.com",
      ];

const allowedHosts = new Set(ALLOWED_EXTERNAL_HOSTS.map((host) => host.toLowerCase()));

// --- Declared routes: the ones the site says it will serve -------------------
// There's no list to maintain apart from the navigation, which is why
// `config.ts` is the single source of truth. `NAV` can carry one level of
// children; `EXTRA_ROUTES` are the ones served outside the menu (legal pages).
const declaredRoutes = [
  ...NAV.flatMap((item) => [item.href, ...(item.children ?? []).map((child) => child.href)]),
  ...EXTRA_ROUTES.map((link) => link.href),
];

/**
 * Canonical form of a route for comparison: no query or fragment and no extra
 * slashes on either side.
 *
 * Normalising the trailing slash is what allows comparing `/sobre-mi/` with
 * `/sobre-mi` without deciding which one is "the right one": ADR-0001 already
 * decided that for published URLs, and here all that's needed is for two
 * spellings of the same route to land on the same key.
 *
 * The side effect is the one that matters: endpoints with an extension
 * (`/robots.txt`), which Astro 7 serves **without** a trailing slash even
 * though the rest of the site has one, stay the same and need no special
 * handling. That Astro exception isn't a bug (see docs/context/astro-7.md).
 *
 * @param {string} url
 */
const canonical = (url) => "/" + url.split(/[?#]/)[0].replace(/^\/+/, "").replace(/\/+$/, "");

const declared = new Set(declaredRoutes.map(canonical));

/**
 * Values of specific attributes in an HTML string, deduplicated.
 *
 * The leading `\s` isn't decorative, and that's why this extraction lives in a
 * single place: without it the alternation also matches mid-word, and a
 * `data-href="/something/"` —which isn't a link— would count as one. In HTML
 * attributes are separated by whitespace, so requiring one in front is exactly
 * the boundary needed.
 *
 * @param {string} html
 * @param {string[]} attributes
 */
const attributeValues = (html, attributes) => {
  const pattern = new RegExp(`\\s(?:${attributes.join("|")})\\s*=\\s*["']([^"']+)["']`, "g");
  return new Set([...html.matchAll(pattern)].map((match) => match[1]));
};

/**
 * An internal route: starts with `/` and isn't protocol-relative (`//host`,
 * which is a URL to another site with an inherited scheme).
 *
 * @param {string} url
 */
const isSiteRoute = (url) => url.startsWith("/") && !url.startsWith("//");

/**
 * Host and port of an absolute URL —tolerating protocol-relative ones—, or
 * `null` if it can't be read. The port comes out separately because an
 * explicit port in the built HTML is in itself a leak from the dev server.
 *
 * @param {string} url
 */
const hostAndPort = (url) => {
  try {
    const { hostname, port } = new URL(url.startsWith("//") ? "https:" + url : url);
    return { host: hostname.toLowerCase(), port };
  } catch {
    return null;
  }
};

/**
 * Edit distance (Levenshtein) between two strings: how many single-character
 * insertions, deletions or substitutions it takes to go from one to the other.
 *
 * It's what tells a typo from a foreign domain, and it's twelve lines with no
 * dependencies, which is what this template can afford.
 *
 * @param {string} a
 * @param {string} b
 */
function editDistance(a, b) {
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      const substitute = row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1);
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, substitute);
    }
    row = next;
  }
  return row[b.length];
}

/**
 * A page's `<link>` and `<meta>` tags, whole.
 *
 * Whole and not per attribute so as not to depend on the order `rel`/`href` or
 * `property`/`content` were written in: what identifies a tag and what carries
 * its value are two different attributes, and they have to be read together.
 *
 * @param {string} html
 */
const metadataTags = (html) => html.match(/<(?:link|meta)\b[^>]*>/gi) ?? [];

/**
 * The text as whoever looks at the page sees it: no markup, nothing that isn't
 * rendered, and whitespace collapsed the way the browser collapses it.
 *
 * Looking at the text and not the markup is what makes the spacing check
 * usable, and what gets removed is removed for a reason:
 *
 * - **attributes** go with their tag, and with them routes and URLs, which are
 *   full of dots and colons.
 * - **`sr-only` text**: it takes up room in the HTML and none on screen, so
 *   leaving it in would take something nobody sees as "what precedes the
 *   comma". Which form of the defect depends on this and which doesn't,
 *   measured, in docs/context/dist-check.md. Only the notice **with no markup
 *   inside** (`[^<]*`) is removed: one with a nested tag stays, and then this
 *   check stops seeing *its* case. That's deliberate — the pattern that allowed
 *   nesting closed on the wrong `</span>` and swallowed surrounding text, and a
 *   check that stays quiet is better than one that lies.
 * - **`<script>` and `<style>`**, preventively, and it's worth saying so: today
 *   they don't change this site's verdict —measured; the only inline script is
 *   the JSON-LD and Astro bundles the rest into a separate `.js`—, but their
 *   content isn't prose and the pattern would fire on it. A method chain split
 *   by the formatter (`fetch(x)` and `.then(…)` on the next line) is exactly a
 *   blank before a dot.
 *
 * That the tag is removed **without leaving a space in its place** is what
 * makes this measure what it measures: the whitespace that matters is the one
 * *between* tags, because that's what Astro emits as a real space.
 *
 * @param {string} html
 */
const visibleText = (html) =>
  html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<span\b[^>]*\bclass\s*=\s*["'][^"']*\bsr-only\b[^"']*["'][^>]*>[^<]*<\/span>/gi, "")
    .replace(/<[^>]*>/g, "")
    // `&nbsp;` is decoded because it's whitespace, and whitespace before a
    // comma counts the same as if the formatter had put it there. The other
    // entities don't change the verdict, so there's no half HTML decoder here.
    .replace(/&nbsp;/gi, " ")
    .replace(/\s+/g, " ");

/**
 * What one pass of the check found. Returning it instead of printing it is the
 * whole seam: the shell below turns it into a report and an exit code, and a
 * test looks at it as is.
 *
 * @typedef {object} Result
 * @property {string[]} failures Fail the gate in both modes.
 * @property {string[]} warnings Pending bootstrap work: only fails in `--release`. In `release` this list is always empty, because its messages have moved to `failures`.
 * @property {string[]} reminders Temporary choices made on purpose (a provisional icon): printed in both modes, never fail.
 * @property {number} pages How many `.html` files were walked. Goes in the success report.
 */

/**
 * Checks a built directory and returns what it found.
 *
 * Preconditions, both checked by the shell below: `dist` exists and `SITE_URL`
 * can be parsed (`siteUrlProblem()`).
 *
 * @param {{ dist: string, release?: boolean }} options `dist` is the directory
 *   to inspect —the repo's `dist/` when the gate runs, and a temporary one when
 *   a test runs—. `release` is the publication yardstick: warnings become
 *   failures and full route coverage is required.
 * @returns {Result}
 */
export function checkDist({ dist, release = false }) {
  /** Fail the gate in both modes. */
  const failures = /** @type {string[]} */ ([]);
  /** Pending bootstrap work: only fails in `--release`. */
  const warnings = /** @type {string[]} */ ([]);
  /** Known temporary choices: printed by both gates, never fail. */
  const reminders = /** @type {string[]} */ ([]);
  /** @param {string} message */
  const fail = (message) => failures.push(message);
  /** @param {string} message */
  const notePending = (message) => (release ? failures : warnings).push(message);

  // The domain is read here and not at module load so that an unreadable
  // `SITE_URL` comes out through the shell's message —which explains the
  // expected form— and not as a `new URL` exception when importing the file.
  const siteHost = new URL(SITE_URL).hostname.toLowerCase();

  /**
   * Why a host **should** be the site's and isn't, or `null` if it's a
   * legitimate foreign host.
   *
   * Generalises what the reference site checked by hand: one specific typo of
   * its domain that it had inherited, searched for as a string in `config.ts`.
   * Here there are no proper names; the script doesn't know which domain is
   * correct, it knows which one `SITE_URL` says it is and checks that the HTML
   * agrees. The same mechanism catches the typo, the test domain and
   * `localhost`.
   *
   * @param {string} host
   * @returns {string | null}
   */
  const suspiciousReason = (host) => {
    if (host === siteHost || allowedHosts.has(host)) return null;
    if (DEVELOPMENT_HOSTS.has(host)) return "is a development host";
    if (UNPUBLISHABLE_SUFFIXES.some((suffix) => host.endsWith(suffix))) {
      return "is a preview domain of the stack, not the public domain";
    }
    // A subdomain of ours, or us a subdomain of theirs: `www.ejemplo.com` when
    // the canonical one is `ejemplo.com` is the most common case, and it serves
    // the same site in two places, which is what ADR-0001 exists to prevent.
    if (host.endsWith("." + siteHost) || siteHost.endsWith("." + host)) {
      return `shares a domain with ${siteHost} but isn't it`;
    }
    if (editDistance(host, siteHost) <= TYPO_THRESHOLD) {
      return `looks too much like ${siteHost}: probably a typo`;
    }
    return null;
  };

  /**
   * File `dist/` has to contain to serve a route, or `null` if it isn't there.
   * The two possible forms are `route/index.html` (pages, because of
   * `build.format: "directory"`) and plain `route` (endpoints like
   * `robots.txt`).
   *
   * @param {string} href
   * @returns {string | null}
   */
  const routeFile = (href) => {
    const clean = href.split(/[?#]/)[0];
    if (clean === "/" || clean === "") return join(dist, "index.html");
    const relative = clean.replace(/^\/+/, "").replace(/\/+$/, "");
    const asDirectory = join(dist, relative, "index.html");
    if (existsSync(asDirectory)) return asDirectory;
    const asFile = join(dist, relative);
    if (existsSync(asFile) && statSync(asFile).isFile()) return asFile;
    return null;
  };

  // --- 1. Route coverage (warns per commit, required in --release) ----------
  for (const href of declaredRoutes) {
    if (!routeFile(href)) {
      notePending(`Route declared in config.ts with no page in dist → ${href}`);
    }
  }

  // --- Inventory of what has been served -------------------------------------
  const pages = /** @type {string[]} */ ([]);
  const xmls = /** @type {string[]} */ ([]);
  (function walk(directory) {
    for (const name of readdirSync(directory)) {
      const path = join(directory, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name.endsWith(".html")) pages.push(path);
      else if (name.endsWith(".xml")) xmls.push(path);
    }
  })(dist);

  /** @param {string} path */
  const relativeToDist = (path) => path.slice(dist.length + 1);

  // --- The six checks that read a page ----------------------------------------

  /**
   * Internal links: a typo fails, a declared route stays quiet.
   *
   * An internal link that doesn't resolve is one of two things, and the
   * difference is exactly the one that separates the two gates:
   *
   * - To a route declared in `config.ts`: pending work, and coverage has
   *   already reported it, once. It stays quiet here on purpose; repeating it
   *   for every page that links to it turns one pending item into twelve lines
   *   of noise, and noise is what teaches people not to read the output.
   * - To a route nobody has declared: a typo. Those are listed per page,
   *   because what's actionable is where the bad link is written, not the
   *   route.
   *
   * @param {string} html
   * @param {string} where
   */
  const checkInternalLinks = (html, where) => {
    for (const url of attributeValues(html, ["href", "src"])) {
      if (url.startsWith("#") || !isSiteRoute(url)) continue;
      if (routeFile(url) || declared.has(canonical(url))) continue;
      fail(
        `Link to a route that neither exists nor is declared in config.ts: ${url} (in ${where})`,
      );
    }
  };

  /**
   * Domain consistency of the page's absolute URLs.
   *
   * `content` attributes are looked at too because that's where `og:url` and
   * friends live; the text of a `meta description` doesn't pass the "looks like
   * a URL" filter.
   *
   * @param {string} html
   * @param {string} where
   */
  const checkAbsoluteHosts = (html, where) => {
    const absolute = [...attributeValues(html, ["href", "src", "content"])].filter((url) =>
      /^(?:https?:)?\/\//i.test(url),
    );
    for (const url of absolute) {
      const parts = hostAndPort(url);
      if (!parts) continue;
      const reason = suspiciousReason(parts.host);
      if (reason) fail(`URL to a host that ${reason}: ${url} (in ${where})`);
      else if (parts.port && parts.host === siteHost) {
        fail(`Site URL with an explicit port (leak from the dev server): ${url} (in ${where})`);
      }
    }
  };

  /**
   * Self-references: they must be our domain, no exceptions.
   *
   * `canonical` and `og:url` aren't links: they're the page stating its own
   * address. There a different host is never legitimate, so it doesn't go
   * through the heuristic or through `ALLOWED_EXTERNAL_HOSTS`. And it's where
   * it costs the most: a canonical to another domain tells Google to index the
   * other one.
   *
   * @param {string} html
   * @param {string} where
   */
  const checkSelfReferences = (html, where) => {
    for (const tag of metadataTags(html)) {
      const isSelfReference =
        /\brel\s*=\s*["']canonical["']/i.test(tag) ||
        /\b(?:property|name)\s*=\s*["']og:url["']/i.test(tag);
      if (!isSelfReference) continue;
      const [value] = attributeValues(tag, ["href", "content"]);
      const host = value ? hostAndPort(value)?.host : undefined;
      if (host && host !== siteHost) {
        fail(
          `Self-reference (canonical/og:url) to a host that isn't ${siteHost}: ${value} (in ${where})`,
        );
      }
    }
  };

  /**
   * The share image actually exists.
   *
   * An `og:image` pointing to a file that isn't there is **worse** than not
   * having one: social networks render a broken placeholder instead of ignoring
   * the tag (docs/context/seo.md). And none of the other checks catches it:
   * it's not an `href` or a `src`, so internal links don't look at it, and the
   * host is the right one, so domain consistency lets it through.
   *
   * Only required for the site's **own** images: one hosted on another domain
   * is the choice of whoever puts it there, and checking it would need the
   * network.
   *
   * @param {string} html
   * @param {string} where
   */
  const checkShareImage = (html, where) => {
    for (const tag of metadataTags(html)) {
      if (!/\b(?:property|name)\s*=\s*["']og:image["']/i.test(tag)) continue;
      const [value] = attributeValues(tag, ["content"]);
      if (!value) continue;
      // The order of these two questions matters, and what separates them is
      // `isSiteRoute`: a protocol-relative URL starts with a slash and is
      // **not** one of our routes. Treating it as one looked for the file under
      // a directory named after the host, and gave a false positive. Measured
      // by seeding it.
      const route = isSiteRoute(value)
        ? value
        : hostAndPort(value)?.host === siteHost
          ? new URL(value.startsWith("//") ? "https:" + value : value).pathname
          : undefined;
      if (route && !routeFile(route)) {
        fail(`og:image points to a file that doesn't exist in dist: ${value} (in ${where})`);
      }
    }
  };

  /**
   * No punctuation mark separated from what precedes it.
   *
   * It's the brake on the Astro gotcha that `docs/context/legal.md` explains:
   * the line break between a tag and what follows **is emitted as a real
   * space**, not collapsed as in JSX. So `</a>` and a comma on the next line
   * publish `hola@ejemplo.com ,`. The worst of the defect is who writes it:
   * nobody does — it appears when formatting, when `oxfmt` splits a line that
   * has grown, *after* the sentence was fine.
   *
   * That's why it lives here and not in the linter: the `.astro` reads
   * perfectly and the only place the defect exists is the emitted HTML, which
   * is this script's seam. Until #25 it was a thirty-second manual check, that
   * is, one that was run when somebody remembered.
   *
   * In Spanish prose a blank before `,`, `.`, `;` or `:` is always a
   * typographical error, with one exception: **numbers**. A `3 .5` split in
   * half isn't what this is after, and it's ruled out by looking at the digit
   * on the right, which is what the manual check did. Mind the residue that
   * leaves: `1 . 2`, with blanks on both sides, does get flagged — and it's
   * right that it does, because on screen it's just as broken.
   *
   * @param {string} html
   * @param {string} where
   */
  const checkPunctuationSpacing = (html, where) => {
    const text = visibleText(html);
    // Only the defect is searched for, and the context is cut out separately,
    // by `index`. With the 40 characters inside the pattern, two defects less
    // than 40 apart overlapped and `matchAll` reported one: the context
    // swallowed the next. And the context isn't decoration — what's actionable
    // is the sentence, not the mark: with it the spot in the `.astro` is found
    // in one go.
    for (const defect of text.matchAll(/\s[,.;:](?![0-9])/g)) {
      const from = Math.max(0, defect.index - 40);
      const snippet = text.slice(from, defect.index + 2).trim();
      fail(`Space before a punctuation mark: "…${snippet}" (in ${where})`);
    }
  };

  /**
   * A link to another site opens in another tab, and with `noopener`.
   *
   * It's a template convention and not a taste of the moment: the visitor of a
   * showcase site who clicks the Instagram icon shouldn't lose the site. The
   * convention already had a component, `ExternalLink.astro`, and the first
   * site built from the template still shipped its social icons as plain
   * `<a>` (#64): the component didn't accept `aria-label`, which an icon-only
   * link needs, so the icon was written by hand. Nothing failed, because
   * nothing looked. Now something does, and it looks at the only place where
   * the defect exists whatever produced it: the emitted `<a>`.
   *
   * What counts as external is an absolute `http(s)` or protocol-relative URL
   * to a host that isn't the site's. `mailto:` and `tel:` hand off to another
   * application and stay out, as do the site's own absolute URLs. `noreferrer`
   * is accepted in place of `noopener` because it implies it.
   *
   * @param {string} html
   * @param {string} where
   */
  const checkExternalLinks = (html, where) => {
    for (const [tag] of html.matchAll(/<a\s[^>]*>/gi)) {
      const [href] = attributeValues(tag, ["href"]);
      if (!href || !/^(?:https?:)?\/\//i.test(href)) continue;
      const host = hostAndPort(href)?.host;
      if (!host || host === siteHost) continue;
      const [target] = attributeValues(tag, ["target"]);
      const [rel = ""] = attributeValues(tag, ["rel"]);
      if (target !== "_blank" || !/\bnoopener\b|\bnoreferrer\b/i.test(rel)) {
        fail(
          `External link that doesn't open in a new tab with rel="noopener" (use ExternalLink.astro): ${href} (in ${where})`,
        );
      }
    }
  };

  // --- 2, 3, 4, 5, 6 and 11: a single pass over the pages -------------------
  // Each file is read once. Four loops with their own `readFileSync` were the
  // same walk written four times, and the temptation to add a fifth, which
  // came in #25.
  for (const page of pages) {
    const html = readFileSync(page, "utf8");
    const where = relativeToDist(page);
    checkInternalLinks(html, where);
    checkAbsoluteHosts(html, where);
    checkSelfReferences(html, where);
    checkShareImage(html, where);
    checkPunctuationSpacing(html, where);
    checkExternalLinks(html, where);
  }

  // --- 7. Sitemap: emitted and pointing to our domain ------------------------
  // Always required: without a sitemap the site keeps working, and that's why
  // nobody notices it broke. The name is `sitemap-index.xml` and not
  // `sitemap.xml` because that's what `@astrojs/sitemap` emits
  // (docs/context/astro-7.md).
  if (existsSync(join(dist, "sitemap-index.xml"))) {
    for (const file of xmls) {
      const xml = readFileSync(file, "utf8");
      for (const [, url] of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
        const host = hostAndPort(url)?.host;
        if (host && host !== siteHost) {
          fail(
            `The sitemap publishes a URL from another host (${host} instead of ${siteHost}): ${url} (in ${relativeToDist(file)})`,
          );
        }
      }
    }
  } else {
    fail("sitemap-index.xml is missing from dist");
  }

  // --- 8. robots.txt: emitted, and its `Sitemap:` points to something real ---
  // The failure this catches is the worst of the silent ones: it doesn't break
  // the build, it doesn't break any page and nobody notices while browsing —
  // Google simply doesn't find the sitemap. And it comes in two forms, both
  // seen in real projects: the endpoint that was deleted or renamed, and the
  // `Sitemap:` left pointing to `/sitemap.xml` when `@astrojs/sitemap` emits
  // `sitemap-index.xml`.
  //
  // The trailing slash of `/robots.txt` isn't checked: the endpoint is served
  // **without** it even though the site uses `trailingSlash: "always"`, and
  // that isn't a bug (docs/context/astro-7.md). What has to be verified about
  // that exception is that the CDN doesn't force it either, and that can't be
  // seen in `dist/`: it's measured with `curl` against Workers
  // (docs/context/seo.md).
  const robots = join(dist, "robots.txt");
  if (existsSync(robots)) {
    const declaredSitemaps = [
      ...readFileSync(robots, "utf8").matchAll(/^[ \t]*Sitemap:[ \t]*(\S+)/gim),
    ].map(([, url]) => url);
    if (declaredSitemaps.length === 0) {
      fail("robots.txt declares no `Sitemap:`, which is what the file exists for");
    }
    for (const url of declaredSitemaps) {
      const host = hostAndPort(url)?.host;
      if (host !== siteHost) {
        fail(
          `robots.txt declares a sitemap from another host (${host} instead of ${siteHost}): ${url}`,
        );
      } else if (!routeFile(new URL(url).pathname)) {
        fail(`robots.txt declares a sitemap that doesn't exist in dist: ${url}`);
      }
    }
  } else {
    fail("robots.txt is missing from dist");
  }

  /**
   * Whether a route is written **in the form the site serves it**, and not just
   * in one that resolves.
   *
   * It's stricter than `routeFile` on purpose, and that's exactly the
   * difference that matters in a sitemap: `routeFile` normalises the trailing
   * slash —it has to, because it compares hand-written routes— and so it
   * accepts `/contacto` when what exists is `dist/contacto/index.html`. For a
   * link that's correct: the CDN redirects and the visitor gets there. For a
   * sitemap it isn't, because what Google is handed is a list of 307s instead
   * of pages, and that's the second half of ADR-0001: one canonical form per
   * URL.
   *
   * The two legitimate forms are the usual ones, but not interchangeable: a
   * page has a trailing slash (`/contacto/`) and an endpoint with an extension
   * doesn't (`/sitemap-0.xml`).
   *
   * @param {string} pathname
   */
  const isCanonicalForm = (pathname) => {
    if (/\.[a-z0-9]+$/i.test(pathname)) {
      const file = join(dist, pathname.replace(/^\/+/, ""));
      return existsSync(file) && statSync(file).isFile();
    }
    return (
      pathname.endsWith("/") && existsSync(join(dist, pathname.replace(/^\/+/, ""), "index.html"))
    );
  };

  // --- 9. The sitemap publishes each URL in its canonical form ---------------
  // The URL existing isn't enough: if it's written without the trailing slash
  // the site uses (`trailingSlash: "always"`), the sitemap sends Google to
  // collect Workers' 307 redirects (wrangler.jsonc) instead of pages. Nothing
  // else catches it: the internal links check doesn't look inside the XML, and
  // the domain check only looks at the host.
  for (const file of xmls) {
    const xml = readFileSync(file, "utf8");
    for (const [, url] of xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)) {
      if (hostAndPort(url)?.host !== siteHost) continue;
      if (!isCanonicalForm(new URL(url).pathname)) {
        fail(
          `The sitemap publishes a URL that dist/ doesn't serve in that form: ${url} (in ${relativeToDist(file)})`,
        );
      }
    }
  }

  // --- 10. The icon: a placeholder ships, and it can't be published like that
  // It's the only placeholder in the repo with a brake, because it's the only
  // one that ships **in place**: commenting it out isn't possible and not
  // shipping it doesn't help either —a browser without an icon isn't left
  // without one, it draws its own—. Why the marker is a comment inside the SVG
  // and not the file's hash, with what was seeded and its limits, in
  // docs/context/dist-check.md.
  //
  // The file **not being there** isn't checked: a site can decide not to have
  // an icon, by deleting the file and the line in `BaseLayout`. If it deletes
  // only one of the two, the internal links check catches it, and also says on
  // which page the broken `<link>` was left.
  //
  // A site can also ship a **provisional** icon on purpose —cropped from a
  // raster logo while the vector one arrives—, and that one must not stop the
  // deploy. Before #64 the only way to say so was deleting the template
  // marker, which also deleted every trace that the icon was temporary. The
  // second marker keeps the trace without the brake: it's a reminder, printed
  // in both gates, that never fails.
  const icon = join(dist, "favicon.svg");
  const iconSource = existsSync(icon) ? readFileSync(icon, "utf8") : "";
  if (iconSource.includes(TEMPLATE_ICON_MARKER)) {
    notePending('The icon is still the template\'s (public/favicon.svg) → README, "The site icon"');
  } else if (iconSource.includes(PROVISIONAL_ICON_MARKER)) {
    reminders.push(
      'The icon is provisional (public/favicon.svg): replace it when the final one arrives → README, "The site icon"',
    );
  }

  return { failures, warnings, reminders, pages: pages.length };
}

// --- The command-line shell -------------------------------------------------
// What separates the module from the program: checking the two preconditions,
// printing the report and picking the exit code. None of this is tested —it's
// `console` and `process.exit`—, and that's why it's here and not inside
// `checkDist`. The two preconditions live here for that reason and one more:
// they aren't failures that pile up in the report, they're reasons not to
// start checking.

/**
 * Whether this file is being run as a program and not imported as a module.
 * Without this guard, an `import` from a test would set the check to inspect
 * the repo's `dist/` and call `process.exit`.
 *
 * The path is compared instead of using `import.meta.main`, which doesn't
 * exist across the whole Node range `package.json` declares (`>=22.23.4`).
 */
const isMainProgram = () =>
  process.argv[1] !== undefined && resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainProgram()) {
  const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
  const DIST = join(ROOT, "dist");
  const RELEASE = process.argv.includes("--release");

  if (!existsSync(DIST)) {
    console.error("✗ dist/ doesn't exist. Run `pnpm build` first (or use `pnpm check`).");
    process.exit(1);
  }
  const domainProblem = siteUrlProblem();
  if (domainProblem) {
    for (const line of domainProblem) console.error(line);
    process.exit(1);
  }

  const { failures, warnings, reminders, pages } = checkDist({ dist: DIST, release: RELEASE });

  if (reminders.length) {
    console.log(`\nℹ ${reminders.length} reminder(s) — temporary on purpose; they never block:`);
    for (const reminder of reminders) console.log("  · " + reminder);
  }
  if (warnings.length) {
    console.log(
      `\nℹ ${warnings.length} pending item(s) — they don't block the commit; required by \`pnpm check:release\`:`,
    );
    for (const warning of warnings) console.log("  · " + warning);
  }
  if (failures.length) {
    console.error(`\n✗ ${failures.length} problem(s)${RELEASE ? " (release mode)" : ""}:\n`);
    for (const failure of failures) console.error("  - " + failure);
    console.error("");
    process.exit(1);
  }
  const gate = RELEASE ? "release: full coverage" : "regression";
  console.log(
    `\n✓ OK [${gate}] — ${pages} page(s); links, external links, domain, share image, punctuation spacing, sitemap and robots.txt all correct.`,
  );
}
