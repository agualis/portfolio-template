// @ts-check
/**
 * Who watches the quality gate.
 *
 * `check.mjs` is the only piece of real logic in the repo, and its failure
 * mode is the bad one: if a check stops detecting what it used to detect, the
 * gate **comes out green**. Hence the shape of these tests: for each check,
 * **the pair that matters** —a case that must fail and one that must pass—.
 * The second is the one that gets forgotten and the one that catches false
 * positives: the `.class` in inline CSS, the `3 .5` in a number, the
 * `data-href` that isn't a link.
 *
 * The full why, what was measured by breaking the script on purpose and what
 * these tests do **not** cover are in
 * [`dist-check.md`](../docs/context/dist-check.md), which is where the piece
 * is explained. Only what's needed to write one more test is left here.
 *
 * ## The harness
 *
 * `check()` builds a fake `dist/` in a temporary directory from a
 * "route → content" map, and passes that directory to `checkDist()`, which
 * returns the failures and warnings. It always starts from `healthyDist()` —a
 * site that passes both gates with zero failures and zero warnings— and each
 * test seeds **one** defect on top: `null` removes a file, a string replaces
 * it. That way the number of failures that comes out is exactly the number
 * seeded.
 *
 * The cases are **derived** from `src/config.ts` —the typo is the site's host
 * minus one letter— instead of writing the domain by hand: that way renaming
 * the template's domain doesn't leave a test here lying.
 *
 * Each `test()` has a `void` in front, which is what `no-floating-promises`
 * asks for on a promise the runner itself awaits; why the rule isn't switched
 * off for test files, in
 * [`static-gate.md`](../docs/context/static-gate.md).
 */
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { EXTRA_ROUTES, NAV, SITE_URL } from "../src/config.ts";
import { checkDist } from "./check.mjs";

const HOST = new URL(SITE_URL).hostname;

/**
 * The same routes the script looks at, derived here on purpose and not
 * imported from it: if its `flatMap` stopped walking `NAV`'s children, a
 * shared list wouldn't notice.
 */
const DECLARED_ROUTES = [
  ...NAV.flatMap((item) => [item.href, ...(item.children ?? []).map((child) => child.href)]),
  ...EXTRA_ROUTES.map((link) => link.href),
];

/**
 * The route defects are seeded on. Which one doesn't matter, but its **shape**
 * does: the tests strip its trailing slash and look for its `index.html`, so it
 * has to be a page with a slash —not `/`, the only one with a shape of its
 * own, nor an `href` with an extension, query or fragment—. It's filtered by
 * that shape instead of just taking the last one in the list so that a clone
 * that reorders `NAV` or hangs an odd link off `EXTRA_ROUTES` doesn't leave
 * these tests broken.
 *
 * @returns {string}
 */
const lastDeclaredPage = () => {
  const pages = DECLARED_ROUTES.filter((route) => /^\/[^#?]+\/$/.test(route));
  const last = pages.at(-1);
  if (last === undefined) {
    throw new Error("config.ts declares no page with a trailing slash to seed defects on");
  }
  return last;
};

const SEEDED_ROUTE = lastDeclaredPage();

/** Any foreign host, one that looks nothing like the site's. */
const FOREIGN_HOST = "otro-negocio-cualquiera.net";

const SITEMAP_INDEX = "sitemap-index.xml";
const SITEMAP_PAGES = "sitemap-0.xml";
const OG_IMAGE = "/og.png";

/**
 * A link to another site written the way check 11 requires, so the tests of
 * other checks that need an external link seed only their own defect.
 *
 * @param {string} href
 * @param {string} text
 */
const newTab = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`;

/** The marker `check.mjs` looks for inside the template icon. */
const TEMPLATE_ICON = '<svg viewBox="0 0 32 32"><!-- ICON NOT REPLACED --></svg>';
const REPLACED_ICON = '<svg viewBox="0 0 32 32"><circle r="16" /></svg>';
/** An icon a site ships on purpose as temporary. */
const PROVISIONAL_ICON =
  '<svg viewBox="0 0 32 32"><!-- ICON PROVISIONAL --><circle r="16" /></svg>';

/**
 * The file `dist/` has to contain to serve a route, in the form Astro emits
 * with `build.format: "directory"`.
 *
 * Reimplemented on purpose and not imported from `check.mjs`: the harness has
 * to know on its own where a page goes, because if it borrowed the script's
 * mapping, a wrong mapping would write the fake `dist/` just as wrong and the
 * tests would stay green.
 *
 * @param {string} href
 */
const fileFor = (href) => {
  const clean = href.replace(/^\/+/, "").replace(/\/+$/, "");
  if (!clean) return "index.html";
  return /\.[a-z0-9]+$/i.test(clean) ? clean : `${clean}/index.html`;
};

/**
 * A served page. Every thing a check looks at is a parameter, and passing the
 * empty string omits the whole tag — which is what's needed to test the "the
 * tag isn't there" case.
 *
 * @param {object} [parts]
 * @param {string} [parts.route] Which route it claims to be, for the canonical and `og:url`.
 * @param {string} [parts.canonical]
 * @param {string} [parts.ogUrl]
 * @param {string} [parts.ogImage]
 * @param {string} [parts.head] Extra markup inside `<head>`.
 * @param {string} [parts.body]
 */
const page = ({
  route = "/",
  canonical = `${SITE_URL}${route}`,
  ogUrl = `${SITE_URL}${route}`,
  ogImage = `${SITE_URL}${OG_IMAGE}`,
  head = "",
  body = "<p>Una frase corriente.</p>",
} = {}) =>
  '<!doctype html><html lang="es"><head><title>Página</title>' +
  (canonical ? `<link rel="canonical" href="${canonical}">` : "") +
  (ogUrl ? `<meta property="og:url" content="${ogUrl}">` : "") +
  (ogImage ? `<meta property="og:image" content="${ogImage}">` : "") +
  `${head}</head><body>${body}</body></html>`;

/**
 * The pages sitemap `@astrojs/sitemap` would emit.
 *
 * @param {string[]} [routes]
 * @param {string} [base] To seed a sitemap that publishes another domain.
 */
const pagesSitemap = (routes = DECLARED_ROUTES, base = SITE_URL) =>
  '<?xml version="1.0" encoding="UTF-8"?><urlset>' +
  routes.map((route) => `<url><loc>${base}${route}</loc></url>`).join("") +
  "</urlset>";

/** @param {string} [route] */
const sitemapIndex = (route = `/${SITEMAP_PAGES}`) =>
  `<?xml version="1.0" encoding="UTF-8"?><sitemapindex><sitemap><loc>${SITE_URL}${route}</loc></sitemap></sitemapindex>`;

/** @param {string} [sitemap] The empty string leaves the file with no `Sitemap:` line. */
const robots = (sitemap = `${SITE_URL}/${SITEMAP_INDEX}`) =>
  "User-agent: *\nAllow: /\n" + (sitemap ? `\nSitemap: ${sitemap}\n` : "");

/**
 * A `dist/` that passes both gates without a single failure or warning. It's
 * the base each test seeds its defect on, and its being healthy is what makes
 * counting possible: an extra failure is a check firing where it shouldn't.
 *
 * @returns {Record<string, string | null>}
 */
const healthyDist = () => ({
  ...Object.fromEntries(DECLARED_ROUTES.map((href) => [fileFor(href), page({ route: href })])),
  [SITEMAP_INDEX]: sitemapIndex(),
  [SITEMAP_PAGES]: pagesSitemap(),
  "robots.txt": robots(),
  "favicon.svg": REPLACED_ICON,
  // Not a real PNG, and this check doesn't need one: it only checks that the
  // file is there.
  "og.png": "fake bytes",
});

/**
 * What has to be seeded for a declared route to be **unbuilt**: its page
 * doesn't exist and the sitemap doesn't list it either, which is what Astro
 * would do by not building it. If the sitemap kept it, the seeded defect would
 * also trigger the canonical form check.
 *
 * @type {Record<string, string | null>}
 */
const UNBUILT = {
  [fileFor(SEEDED_ROUTE)]: null,
  [SITEMAP_PAGES]: pagesSitemap(DECLARED_ROUTES.filter((r) => r !== SEEDED_ROUTE)),
};

/**
 * Builds a temporary `dist/` and checks it.
 *
 * @param {import("node:test").TestContext} t To delete the directory afterwards.
 * @param {Record<string, string | null>} [changes] What is seeded on top of
 *   `healthyDist()`: a string replaces the file, `null` removes it.
 * @param {{ release?: boolean }} [options]
 */
const check = (t, changes = {}, { release = false } = {}) => {
  const dist = mkdtempSync(join(tmpdir(), "dist-check-"));
  t.after(() => rmSync(dist, { recursive: true, force: true }));
  for (const [relative, content] of Object.entries({ ...healthyDist(), ...changes })) {
    if (content === null) continue;
    const target = join(dist, relative);
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, content);
  }
  return checkDist({ dist, release });
};

/**
 * The pass's only failure, and not a single warning. Requiring **one** is half
 * the value of these tests: it counts what was seeded and nothing else.
 *
 * @param {ReturnType<typeof checkDist>} result
 */
const onlyFailure = (result) => {
  assert.deepEqual(result.warnings, [], "no warning was expected");
  assert.equal(
    result.failures.length,
    1,
    `expected exactly one failure and got ${result.failures.length}: ${JSON.stringify(result.failures, null, 2)}`,
  );
  return result.failures[0];
};

/**
 * Not a failure and not a warning: the case that has to pass.
 *
 * @param {ReturnType<typeof checkDist>} result
 */
const nothingToReport = (result) => {
  assert.deepEqual(result.failures, [], "no failure was expected");
  assert.deepEqual(result.warnings, [], "no warning was expected");
  assert.deepEqual(result.reminders, [], "no reminder was expected");
};

// --- The harness, before trusting it ----------------------------------------

void test("the harness's healthy dist/ passes both gates", (t) => {
  nothingToReport(check(t));
  nothingToReport(check(t, {}, { release: true }));
});

void test("the result counts the pages it walked, which is what goes in the report", (t) => {
  assert.equal(check(t).pages, DECLARED_ROUTES.length);
});

// --- 1. Route coverage ------------------------------------------------------

void test("1. coverage: a declared, unbuilt route warns in regression and fails in release", (t) => {
  const regression = check(t, UNBUILT);
  assert.deepEqual(regression.failures, [], "a pending route must not fail the commit");
  assert.deepEqual(regression.warnings, [
    `Route declared in config.ts with no page in dist → ${SEEDED_ROUTE}`,
  ]);

  const release = check(t, UNBUILT, { release: true });
  assert.deepEqual(release.warnings, []);
  assert.deepEqual(release.failures, [
    `Route declared in config.ts with no page in dist → ${SEEDED_ROUTE}`,
  ]);
});

void test("1. coverage: with every declared route built, the release gate passes", (t) => {
  nothingToReport(check(t, {}, { release: true }));
});

// --- 2. Internal links ------------------------------------------------------

void test("2. links: a link to a route nobody has declared fails", (t) => {
  const failure = onlyFailure(
    check(t, { "index.html": page({ body: '<a href="/sobre-mí/">Sobre mí</a>' }) }),
  );
  assert.match(failure, /Link to a route that neither exists nor is declared/);
  assert.match(failure, /\/sobre-mí\//, "what's actionable is which link is misspelled");
});

void test("2. links: links to routes that do exist say nothing", (t) => {
  // `/robots.txt` is there on purpose: it's served **without** a trailing
  // slash even though the site has one, and the script's normalisation has to
  // let both forms of an existing route through. The `#` and the foreign host,
  // likewise: they aren't site routes and the check doesn't even look at them.
  nothingToReport(
    check(t, {
      "index.html": page({
        body:
          `<a href="/">Inicio</a><a href="${SEEDED_ROUTE}">Una página</a>` +
          `<a href="/robots.txt">robots</a><a href="#contenido">Saltar</a>` +
          newTab("https://www.instagram.com/alguien/", "Instagram"),
      }),
    }),
  );
});

void test("2. links: a `data-href` is not a link", (t) => {
  // The `\s` in front of the attribute alternation is the only thing that
  // separates `href` from `data-href`. Without this test, removing it wouldn't
  // break anything visible.
  nothingToReport(
    check(t, {
      "index.html": page({ body: '<div data-href="/no-existe/">No soy un enlace</div>' }),
    }),
  );
});

void test("2. links: a link to a declared, unbuilt route stays quiet, and coverage reports it", (t) => {
  const result = check(t, {
    ...UNBUILT,
    "index.html": page({ body: `<a href="${SEEDED_ROUTE}">Aún no escrita</a>` }),
  });
  assert.deepEqual(
    result.failures,
    [],
    "repeating the pending item for every page that links to it is noise",
  );
  assert.equal(result.warnings.length, 1);
});

// --- 3. Domain consistency --------------------------------------------------

void test("3. domain: URLs that should be ours and aren't fail", (t) => {
  /** The site's host minus one letter: edit distance 1. */
  const withTypo = HOST.slice(1);
  /** @type {[string, RegExp][]} */
  const suspicious = [
    [`https://${withTypo}/`, /probably a typo/],
    [`https://www.${HOST}/`, /shares a domain with/],
    ["https://template-not-renamed.pages.dev/", /preview domain/],
    ["http://localhost:4321/", /development host/],
    [`http://${HOST}:4321/`, /explicit port/],
  ];
  for (const [url, expected] of suspicious) {
    const result = check(t, {
      "index.html": page({ body: newTab(url, "Un enlace") }),
    });
    assert.match(onlyFailure(result), expected, `didn't catch ${url}`);
  }
});

void test("3. domain: a foreign host with a name of its own passes without a word", (t) => {
  // It's the half that really matters: a site links to social networks, and a
  // "no host other than SITE_URL" rule would break on the first link.
  nothingToReport(
    check(t, {
      "index.html": page({
        body:
          newTab("https://www.instagram.com/alguien/", "Instagram") +
          `<a href="${SITE_URL}${SEEDED_ROUTE}">Nosotros, en absoluto</a>`,
      }),
    }),
  );
});

// --- 4. Self-references -----------------------------------------------------

void test("4. self-reference: a canonical to another domain fails even if the domain looks nothing alike", (t) => {
  // The case where it costs the most —it tells Google to index the other one—
  // and the only check that catches it: the host heuristic lets a domain with
  // a name of its own through, on purpose.
  const result = check(t, {
    "index.html": page({ canonical: `https://${FOREIGN_HOST}/` }),
  });
  assert.match(onlyFailure(result), /Self-reference \(canonical\/og:url\) to a host that isn't/);
});

void test("4. self-reference: an og:url to another domain fails too", (t) => {
  const result = check(t, {
    "index.html": page({ ogUrl: `https://${FOREIGN_HOST}/` }),
  });
  assert.match(onlyFailure(result), /Self-reference/);
});

void test("4. self-reference: pointing to our domain says nothing", (t) => {
  nothingToReport(
    check(t, {
      "index.html": page({
        canonical: `${SITE_URL}${SEEDED_ROUTE}`,
        ogUrl: `${SITE_URL}${SEEDED_ROUTE}`,
      }),
    }),
  );
});

// --- 5. Share image ---------------------------------------------------------

void test("5. og:image: a missing file fails, written as a route or as one of our URLs", (t) => {
  for (const value of ["/no-esta.png", `${SITE_URL}/no-esta.png`]) {
    const result = check(t, { "index.html": page({ ogImage: value }) });
    assert.match(onlyFailure(result), /og:image points to a file that doesn't exist in dist/);
  }
});

void test("5. og:image: an image hosted elsewhere isn't looked for in dist", (t) => {
  // Including the protocol-relative form, which starts with a slash and is
  // **not** one of our routes: treating it as one looked for the file under a
  // directory named after the host, and was a false positive.
  for (const value of [
    "//imagenes.servicio-ajeno.net/og.png",
    "https://imagenes.servicio-ajeno.net/og.png",
  ]) {
    nothingToReport(check(t, { "index.html": page({ ogImage: value }) }));
  }
});

void test("5. og:image: the site's file that is there says nothing", (t) => {
  nothingToReport(check(t, { "index.html": page({ ogImage: OG_IMAGE }) }));
});

// --- 6. Punctuation spacing -------------------------------------------------

void test("6. punctuation: the space Astro leaves between a tag and the next mark fails", (t) => {
  // The #25 gotcha: the line break between `</a>` and the comma is emitted as
  // a real space, so the page publishes "el formulario , por favor".
  const failure = onlyFailure(
    check(t, {
      "index.html": page({
        body: '<p>Escribe por <a href="/">el formulario</a>\n, por favor.</p>',
      }),
    }),
  );
  assert.match(failure, /Space before a punctuation mark/);
  assert.match(failure, /el formulario ,/, "the context is what leads to the spot in the .astro");
});

void test("6. punctuation: the defect that only shows once sr-only text is removed", (t) => {
  // On screen it reads "Visible , coma": the screen-reader notice takes up no
  // room, so what precedes the comma is the space.
  const result = check(t, {
    "index.html": page({
      body: '<p>Visible <span class="sr-only">se abre en una ventana nueva</span>, coma</p>',
    }),
  });
  assert.match(onlyFailure(result), /Visible ,/);
});

void test("6. punctuation: a split number isn't a defect, but with blanks on both sides it is", (t) => {
  nothingToReport(check(t, { "index.html": page({ body: "<p>Mide 3 .5 metros.</p>" }) }));

  // The residue it was decided not to cover up: on screen it's just as broken,
  // and the way it shows up is exactly the Astro gotcha.
  const result = check(t, { "index.html": page({ body: "<p>Mide 1 . 2 metros.</p>" }) });
  assert.match(onlyFailure(result), /Space before a punctuation mark/);
});

void test("6. punctuation: inline CSS and JS aren't prose and don't count", (t) => {
  // A selector or a method chain split by the formatter is, literally, a
  // blank before a dot. If `visibleText` stopped stripping `<style>` and
  // `<script>`, this test turns red.
  nothingToReport(
    check(t, {
      "index.html": page({
        head: "<style>\n.boton { color: red }\n</style>",
        body: "<p>Prosa intacta.</p><script>\nfetch(u)\n.then(leer)\n</script>",
      }),
    }),
  );
});

void test("6. punctuation: correct prose says nothing", (t) => {
  nothingToReport(
    check(t, {
      "index.html": page({
        body: "<p>Una frase con comas, puntos y dos puntos: todo pegado a su palabra.</p>",
      }),
    }),
  );
});

// --- 7. Sitemap -------------------------------------------------------------

void test("7. sitemap: if it's missing, it fails — and drags along the robots.txt that declared it", (t) => {
  const result = check(t, { [SITEMAP_INDEX]: null });
  assert.deepEqual(result.failures, [
    "sitemap-index.xml is missing from dist",
    `robots.txt declares a sitemap that doesn't exist in dist: ${SITE_URL}/${SITEMAP_INDEX}`,
  ]);
});

void test("7. sitemap: a URL from another host fails", (t) => {
  const result = check(t, {
    [SITEMAP_PAGES]: pagesSitemap(["/"], `https://${FOREIGN_HOST}`),
  });
  assert.match(onlyFailure(result), /The sitemap publishes a URL from another host/);
});

void test("7. sitemap: emitted and with our domain says nothing", (t) => {
  nothingToReport(check(t));
});

// --- 8. robots.txt ----------------------------------------------------------

void test("8. robots.txt: if it's missing, it fails", (t) => {
  assert.equal(onlyFailure(check(t, { "robots.txt": null })), "robots.txt is missing from dist");
});

void test("8. robots.txt: no `Sitemap:` line fails, since that's what the file exists for", (t) => {
  assert.match(onlyFailure(check(t, { "robots.txt": robots("") })), /declares no `Sitemap:`/);
});

void test("8. robots.txt: a `Sitemap:` from another host fails", (t) => {
  const result = check(t, {
    "robots.txt": robots(`https://${FOREIGN_HOST}/${SITEMAP_INDEX}`),
  });
  assert.match(onlyFailure(result), /robots.txt declares a sitemap from another host/);
});

void test("8. robots.txt: a `Sitemap:` to the name Astro doesn't emit fails", (t) => {
  // The real shape of the failure: `@astrojs/sitemap` emits
  // `sitemap-index.xml`, and `/sitemap.xml` was left written. Nothing breaks
  // while browsing; Google doesn't find it.
  const result = check(t, { "robots.txt": robots(`${SITE_URL}/sitemap.xml`) });
  assert.match(onlyFailure(result), /declares a sitemap that doesn't exist in dist/);
});

void test("8. robots.txt: pointing to the sitemap that really is there says nothing", (t) => {
  nothingToReport(check(t, { "robots.txt": robots(`${SITE_URL}/${SITEMAP_INDEX}`) }));
});

// --- 9. Canonical form of sitemap URLs --------------------------------------

void test("9. canonical form: a page without the trailing slash fails even though the URL resolves", (t) => {
  // It resolves —the CDN redirects— and that's exactly the defect: the sitemap
  // hands over a list of 307s instead of pages. It's the second half of
  // ADR-0001.
  const withoutSlash = SEEDED_ROUTE.replace(/\/+$/, "");
  const result = check(t, { [SITEMAP_PAGES]: pagesSitemap([withoutSlash]) });
  assert.match(
    onlyFailure(result),
    /The sitemap publishes a URL that dist\/ doesn't serve in that form/,
  );
});

void test("9. canonical form: an endpoint with an extension and a trailing slash fails", (t) => {
  // The two legitimate forms, not interchangeable: the page with a slash, the
  // endpoint without one.
  const result = check(t, { [SITEMAP_INDEX]: sitemapIndex(`/${SITEMAP_PAGES}/`) });
  assert.match(onlyFailure(result), /doesn't serve in that form/);
});

void test("9. canonical form: pages with a slash and endpoints without one say nothing", (t) => {
  nothingToReport(
    check(t, {
      [SITEMAP_INDEX]: sitemapIndex(`/${SITEMAP_PAGES}`),
      [SITEMAP_PAGES]: pagesSitemap(),
    }),
  );
});

// --- 10. The template icon --------------------------------------------------

void test("10. icon: the template's warns in regression and stops the release", (t) => {
  const unreplaced = { "favicon.svg": TEMPLATE_ICON };

  const regression = check(t, unreplaced);
  assert.deepEqual(regression.failures, []);
  assert.match(regression.warnings.join(""), /The icon is still the template's/);

  const release = check(t, unreplaced, { release: true });
  assert.deepEqual(release.warnings, []);
  assert.match(release.failures.join(""), /The icon is still the template's/);
});

void test("10. icon: replaced says nothing, and deleted neither", (t) => {
  nothingToReport(check(t, { "favicon.svg": REPLACED_ICON }));
  // A site can decide not to have an icon. If it deletes the file and leaves
  // the `<link>`, the internal links check catches it, not this one.
  nothingToReport(check(t, { "favicon.svg": null }));
});

void test("10. icon: a provisional one is a reminder in both gates and never fails", (t) => {
  for (const release of [false, true]) {
    const result = check(t, { "favicon.svg": PROVISIONAL_ICON }, { release });
    assert.deepEqual(result.failures, [], `release: ${release}`);
    assert.deepEqual(result.warnings, [], `release: ${release}`);
    assert.equal(result.reminders.length, 1);
    assert.match(result.reminders[0], /The icon is provisional/);
  }
});

void test("10. icon: with both markers, the template's wins and still stops the release", (t) => {
  // Someone marked the placeholder as provisional instead of replacing it:
  // that must not switch off the brake.
  const both = { "favicon.svg": TEMPLATE_ICON.replace("-->", "· ICON PROVISIONAL -->") };
  const result = check(t, both, { release: true });
  assert.match(result.failures.join(""), /The icon is still the template's/);
  assert.deepEqual(result.reminders, []);
});

// --- 11. External links -----------------------------------------------------

void test("11. external links: one that opens in the same tab, or without noopener, fails", (t) => {
  const url = `https://${FOREIGN_HOST}/`;
  for (const body of [
    `<a href="${url}">Mismo tab</a>`,
    `<a href="${url}" target="_blank">Sin rel</a>`,
    `<a href="${url}" rel="noopener">Sin target</a>`,
    `<a href="//${FOREIGN_HOST}/" target="_blank" rel="nofollow">Rel equivocado</a>`,
  ]) {
    const result = check(t, { "index.html": page({ body }) });
    assert.match(onlyFailure(result), /doesn't open in a new tab/, `didn't catch ${body}`);
  }
});

void test("11. external links: new tab with noopener or noreferrer, own URLs, mailto and tel say nothing", (t) => {
  nothingToReport(
    check(t, {
      "index.html": page({
        body:
          newTab(`https://${FOREIGN_HOST}/`, "Con noopener") +
          `<a target="_blank" rel="noreferrer nofollow" href="https://${FOREIGN_HOST}/b">Con noreferrer</a>` +
          `<a href="${SITE_URL}${SEEDED_ROUTE}">Nuestra, en absoluto</a>` +
          '<a href="mailto:hola@ejemplo.com">Correo</a><a href="tel:+34600000000">Teléfono</a>',
      }),
    }),
  );
});

// --- The contract between the two gates -------------------------------------

void test("the two gates: pending items switch sides, failures don't", (t) => {
  const pending = { ...UNBUILT, "favicon.svg": TEMPLATE_ICON };

  const regression = check(t, pending);
  assert.deepEqual(regression.failures, [], "two pending items don't block a commit");
  assert.equal(regression.warnings.length, 2);

  const release = check(t, pending, { release: true });
  assert.deepEqual(release.warnings, [], "in release there are no warnings left: all are failures");
  assert.equal(release.failures.length, 2);

  // The other half of the contract: a real failure doesn't switch sides or get
  // softened in regression.
  const broken = { "robots.txt": null };
  assert.deepEqual(check(t, broken).failures, check(t, broken, { release: true }).failures);
});
