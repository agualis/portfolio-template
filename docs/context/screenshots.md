# Looking at the site: `pnpm screenshot`

The gate reads `dist/` and can't see a design. Whether the header looks the
same on every page, whether the phone layout holds or whether a dropdown opens
where it should is checked by **looking**, and an agent looks through
screenshots. This topic is how to take them so that what you see is what a
visitor sees.

## The command

```sh
pnpm build && pnpm preview          # or pnpm dev; both serve on :4321
pnpm screenshot / /contacto/        # every route, at 1440 and at 390
pnpm screenshot /portfolio/ --hover ".site-nav__item" --full
```

It prints the paths of the PNGs, one per route and width, so they can be read
straight away. `--help` has the rest of the options, and the script
([`scripts/screenshot.mjs`](../../scripts/screenshot.mjs)) has no
dependencies: it drives the Chrome already installed over the DevTools
protocol. `CHROME_PATH` points it at another binary.

**Look at an inner page, not only the home.** The home is where the first
design is applied and checked; a category, a work page or a legal page is
where a page-scoped design shows ([`config-and-layout.md`](config-and-layout.md)).

## Why a script and not the browser tools

It was written on the first site built from the template (#64), after each
of the usual routes failed in a way that cost a round of guessing:

- **The Playwright MCP needs its own browser build** (`chrome-for-testing`),
  and when it isn't installed every call fails. Installing it is a download
  the session didn't ask for.
- **`chrome --headless --screenshot --window-size=390,844` is not a phone.**
  The window is narrow but the page is laid out as a desktop one squeezed
  down: no mobile viewport, and `(hover: hover)` still true, so a menu that
  only opens on hover on desktop opens anyway. The script emulates the device
  instead —mobile viewport, touch, device pixel ratio 2— for every width
  below 768.
- **`loading="lazy"` images come out blank** below the first screen in a
  full-page capture, because they never entered the viewport. The script
  scrolls the whole page in steps, waits for every image and for the fonts,
  and only then goes back up and captures.
- **A server that isn't running is captured as if it were the site**: Chrome
  doesn't fail, it renders its own error page. The script asks the URL first
  and stops if nothing answers; a 404 is captured, with a warning, because
  the 404 page is a page too.

## What it doesn't do

- **It doesn't compare.** There's no baseline and no visual diff: it's for
  looking, not for gating. A visual regression check would need stored
  images per site and a threshold, and no site has asked for it.
- **Hover only on desktop widths.** On a phone there is no hover, which is
  exactly what the emulation reproduces.
- **One page load per width.** Changing the viewport after loading would be
  faster, but a layout that reads the width only at load time —an image's
  `srcset` choice— would come out as the first width's.
