# ADR-0008 — Node 24: one LTS behind, and the ceiling is set by the hosting

Status: Accepted (2026-12-03)
Owner: developer

## Context

A template has to pin a Node version, because the one that isn't pinned is
whatever happens to be installed by whoever passes by, and that turns "works on
my machine" into the normal way of working. The question is which one.

The reflex is "the active LTS", and here that reflex fails. As of this
decision, Node's active LTS is **26** (Lithium, v26.14.0), but the version
isn't decided by Node: it's decided by **the most restrictive of the three
places the code goes through** —Astro, GitHub Actions and Cloudflare—, and the
restrictive one is Cloudflare.

The Workers Builds build image
[documents](https://developers.cloudflare.com/workers/ci-cd/builds/build-image/):

> The build image preinstalls Node.js 22.23.4 and 24.22.1.

Its default is **24.22.1** and **it doesn't mention any version above 24**. It
honours `.nvmrc`, `.node-version` and `NODE_VERSION`, but the page **doesn't
say what happens if you ask for a version that isn't preinstalled**: neither
that it gets downloaded on the fly, nor that it fails. So asking for 26 puts
the deploy on undocumented ground, and doing that in the piece that publishes
the site is a risk not worth taking for one *major*.

And there's a reason not to expect that to change soon, which is what turns a
data point into a criterion: Cloudflare warns that its *major* jumps go "to the
next stable long-term support (LTS) version with 3 months' notice". That is,
**Cloudflare stays one LTS behind on purpose**.

## Decision

**The template runs on Node 24 and goes along with Cloudflare's deliberate lag,
rather than chasing the LTS of the day.**

The split across two files isn't redundancy: they're two different numbers
answering two different questions.

| Where | Value | What it means |
|---|---|---|
| `.nvmrc` | `24` | the version used for development, CI builds and deploys. Just one, the same in all three places |
| `engines.node` | `>=22.23.4` | the minimum that actually works. It isn't the number we use: it's the line below which the build breaks, and it's set by Astro ([ADR-0006](0006-astro-7-as-the-starting-version.md)) |

And a coincidence worth knowing, because it's what makes everything fit:
**both versions Cloudflare preinstalls satisfy the project's `engines`**,
because Astro's floor is exactly `>=22.23.4`. 22 sits right on the line — one
patch less and it wouldn't do.

The same page yields a data point that isn't about Node and bites just the
same: the image ships **pnpm 9.10.0** by default and this repo pins a newer
major.
What wins is the `packageManager` field in `package.json`, because Corepack
looks at it before the image. That field **isn't decorative**: it's what
prevents the hosting from building with a different package manager from the
local one.

## Consequences

### The number lives in one place, and CI has to read it from there

`.nvmrc` is the source, and the workflows read that file instead of repeating
the number. Written by hand in both places, nothing would stop them diverging,
and the failure would show up in the deploy and not before.

### Whatever the new LTS brings is given up

Any API or performance improvement arriving with 26 isn't available until
Cloudflare moves. For a static showcase site that costs nothing: the code that
runs on Node is the build and a check script, not a server.

### The floor and the ceiling are set by two different places, and that has to be remembered

The floor is set by Astro and the ceiling by the hosting. They're independent,
and an update to either one can narrow the gap without the other moving. If
Astro's floor ever rises above what Cloudflare preinstalls, there's no gap:
the hosting rules, and what stays behind is the Astro version.

## When it stops holding

The trigger is concrete, external and observable, which is what a version
decision needs so it doesn't get frozen by inertia:

> **When Cloudflare announces in its *changelog* the jump to the next LTS.**
> Then `.nvmrc` gets bumped and nothing else — `engines` only changes if Astro
> raises its floor.

And two minor triggers:

- **If Cloudflare documents what it does with a non-preinstalled version** and
  it turns out to download it, the central argument falls: then the LTS of the
  day can be requested without stepping onto undocumented ground.
- **If the hosting stops being Cloudflare**
  ([ADR-0004](0004-hosting-cloudflare-workers-static-assets.md)), this ADR
  loses its reason to exist: someone else would set the ceiling, and you'd
  have to look again for the most restrictive place.

**It doesn't stop holding** because a new Node LTS comes out. That's exactly
what this decision says to ignore.

## Verification

- The preinstalled versions and the image's pnpm, read from the Workers Builds
  documentation cited above — not from memory.
- Astro's floor, with `npm view astro@latest engines`, which is the only source
  that states it exactly.
- `pnpm check` green locally on Node 24, and in CI reading `.nvmrc`.

What is **not** measured: that 26 fails in the deploy. It hasn't been tried,
and the argument isn't that it fails — it's that **the documentation doesn't
say what it does**, which is a different and weaker reason. If someone tries
it, the result goes into this ADR.
