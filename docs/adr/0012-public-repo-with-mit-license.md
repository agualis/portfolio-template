# ADR-0012 — The repo is public with an MIT license, and that's why `main` can be protected

Status: Accepted (2026-12-04)
Owner: developer

## Context

Three things that looked independent and were a single decision.

**There was no license.** The repo was born without a license file, which in
copyright terms doesn't mean "do what you like" but the opposite: without a
license it's **all rights reserved**. While the repo was private and had a
single author, that went unnoticed. In something called a *template* —marked
with `isTemplate: true` to boot, and with a README written in the second person
for a stranger ("your client", "your site", "Use this template creates your
repo")— it's a contradiction: the repo invited copying and the legal silence
forbade it.

**`main` couldn't be protected.** The two APIs needed —rulesets and branch
protection— both answered the same thing:

```
403: Upgrade to GitHub Pro or make this repository public to enable this feature.
```

The repo was private on the free plan, so the discipline of working through
pull requests was held up by nothing but habit. And here a direct push isn't a
stylistic misdemeanour: **`main` publishes** (`deploy.yml`, `on: push:
branches: [main]`). A careless push deploys.

**The two ways out were the same decision, and there was no third.** Making the
repo public gives the rules for free and forces adding a license. Paying for
GitHub Pro gives the rules and leaves the license as a separate matter. Nothing
else protects the branch.

What broke the tie wasn't the price, but that **the repo already promised to be
public**. A private repo marked as a template is a button only its author can
press; the whole bootstrap ritual in the README is written for someone who
isn't them.

Two supporting data points, in order of weight:

- **Actions.** Private on the free plan, the included compute is **$12/month**
  (≈2,000 Linux minutes). On public repos standard runners are **free**, and
  here there are two workflows running on every push and every pull request.
  Pro raises the included amount to $18/month, but it's still metered.
- **Pro's price is no longer published.** It doesn't appear on
  `github.com/pricing` —which only shows Free, Team and Enterprise— or on the
  documentation's plan pages. The last official figure is from April 2020:
  "GitHub Pro now has a reduced monthly price of $4". It's written down as what
  it is, an old data point, and not as today's price: anyone who wants to
  reopen this from the paying side has to look at their own billing page.

### What was checked before publishing, not after

A public repo can't be made private again for whatever has already been
indexed, so this was looked at beforehand. Over the 57 commits and 60 files
there were at that moment:

- **No secrets in the history.** No `.env`, no credential files, no binaries
  with metadata. The only two places a key could live start out empty on
  purpose and remain so: `WEB3FORMS_ACCESS_KEY` and
  `CLOUDFLARE_ANALYTICS_TOKEN`, both `undefined`. The ~60 matches for "secret"
  and "token" in the history are **prose** explaining the CI secrets, not
  values.
- **The placeholders are placeholders.** `https://ejemplo.com`,
  `hola@ejemplo.com`, `Nombre del sitio`, `Nombre Apellido Apellido`, NIF
  (Spanish tax ID) `00000000X`, worker `plantilla-sin-renombrar`. Address,
  phone, postal code and coordinates are **commented out**, which is the
  `config.ts` convention precisely for this.
- **The only personal thing that goes out is the author's email** in the commit
  metadata, which is already public in other repos of theirs. It's no new
  exposure.

That's true of the history that was published. **It isn't a property the repo
maintains on its own**: nothing in the quality gate looks at whether a new
commit brings in a secret.

## Decision

**The repo is public and carries an MIT license at the root. `main` is
protected with a ruleset that requires a pull request and the gate in green.**

The three pieces are one, in this order, because the order is part of the
decision: first the license —so there's not a single public instant without
it—, then the visibility, and the protection last, which is what the visibility
unlocks.

**MIT and not another.** It's the one its author's public repos already carry,
it's one page, and it's the one that least gets in the way of what this is:
starter code that's copied and modified without giving anything back.
Apache-2.0 adds a patent grant and an attribution clause for changes, which is
weight for a scenario —adoption by companies with patent portfolios— that a
template for self-employed professionals' sites doesn't have. Public domain
(CC0, Unlicense) would go further than necessary and would lose the warranty
disclaimer, which in something that ships **legal texts without legal review**
is exactly the clause you don't want to give away.

## Consequences

### The discipline of working through PRs stops depending on memory

It's the point of all this. Before, nothing prevented a `git push origin main`:
only not doing it. Now GitHub rejects it, and the `pnpm check` on each pull
request goes from signal to requirement. What that means when working is in
[`AGENTS.md`](../../AGENTS.md#main-is-protected-and-that-cant-be-deduced-by-reading-the-repo);
the details of the rule, in [`ci.md`](../context/ci.md).

### Sites born from here do **not** inherit this, and that's the gotcha

This is the consequence that's hardest to see. A client site made with this
template will be a **private** repo —it holds a business's data— and on the
free plan it's going to hit the same 403. The template can deliver the
workflows, the gate and the documentation; **it can't deliver branch
protection**, because that isn't a file in the repo but a setting on GitHub's
side that depends on the plan.

That is: on the client's site, either you pay for Pro, or the discipline goes
back to being habit — with `main` publishing all the same. Whoever starts a new
site from the template has to decide it again, and now without the way out of
making it public.

### The license travels with the copy, and has to be looked at when starting a new site

"Use this template" gives a clean repo with no history, but **it does carry the
files**, `LICENSE` included. A client site with an MIT license inherited by
oversight would be offering that client's code to the world. That's why the
checkbox is in
["What to delete"](../../README.md#what-to-delete-from-the-template) and not in
a footnote.

### CI comes out free, and that changes what can be afforded

With standard runners free on public repos, the cost of adding a step to the
workflow stops being a budget of minutes. It isn't an invitation to fill it up,
but it removes the only economic argument there was against, for example,
running the gate across a matrix of Node versions too.

### What's been published stays published

There's no useful way back. Turning the repo private again doesn't unindex
what was cloned, cached or indexed while it was public. Any future decision
about this repo starts from the fact that its history is public.

### What this does NOT solve

- **Nobody watches for secrets in new commits.** The verification above was a
  snapshot in time. If a key ever gets in, it gets into a public repo — and the
  remedy is no longer a `git rebase`, it's revoking the key.
- **The ruleset isn't review.** It requires a PR to exist and the check to be
  green; it doesn't require anyone to read it. In a single-author repo that's
  right —requiring approval from yourself is solved with a click and only adds
  noise—, but it's worth not confusing "protected" with "reviewed".
- **The license isn't legal advice**, just like the template's legal texts. MIT
  was chosen for its practical fit, not on the strength of a legal opinion.

## When it stops holding

- **When this repo has to hold something that can't be public.** And then the
  right answer is almost never to make it private —that doesn't unindex
  anything— but that **that something doesn't live here**: a new, private
  repo. If it really is made private, you need to know that the rules on
  `main` fall with the visibility and the 403 comes back.
- **When the template stops being something that gets copied.** If one day
  it's published as a package or as a `create-*`, the license gets reviewed in
  light of what redistributing it would mean then — and of the licenses of
  whatever it drags along.
- **When GitHub changes the deal.** The rules on `main` are free on public
  repos because GitHub gives them away today. It's the foot half of this
  decision stands on, and it isn't ours.
- **And it doesn't stop holding because of this:** someone wanting to work
  without going through a pull request. That's exactly what the decision
  prevents on purpose.

## Verification

Done on 2026-12-04, not pending. The two calls that returned 403 now respond:

```sh
gh api repos/agualis/portfolio-template/rules/branches/main   # the four rules
gh repo view --json visibility,licenseInfo,isTemplate         # PUBLIC, MIT, true
```

And the half that really matters —that the rule stops things— was checked by
trying it, pushing to `main` a loose commit built with `commit-tree` so as not
to touch any branch:

```
remote: error: GH013: Repository rule violations found for refs/heads/main.
remote: - Changes must be made through a pull request.
remote: - Required status check "puerta" is expected.
 ! [remote rejected] a618246 -> main (push declined due to repository rule violations)
```

It was worth running, and not as a formality: **the first version of the rule
didn't stop anything**. It was created with the admin role as an exempt actor
—which is what seems reasonable— and in a repo with a single administrator
that turns it into a sign on the wall, `current_user_can_bypass: "always"`. A
misconfigured rule looks a lot like one that works: both look green on the
settings screen, and the only visible difference is in an API field nobody
looks at. It was corrected to `bypass_actors: []` before calling this done.

What's left unchecked, knowingly: that the required check keeps the same name
as the job. That can't be verified once and for all —it breaks the day someone
renames the job— and that's why it's written as a gotcha in
[`ci.md`](../context/ci.md) instead of as a check here.

## Addendum (2026-12-04) — The verification didn't look at paths (#50)

**What slipped through.** The review of "what gets published" looked for
secrets and placeholders, and didn't look for **paths**. Four files were
published with the absolute path of the local copy of `pasito-web` on the
author's disk (`/Users/<user>/pasito/web`): `.claude/settings.json` —in `deny`
and in `additionalDirectories`—, `AGENTS.md`, `CLAUDE.md` and the default
value in `scripts/hooks/guard-reference.sh`. `settings.json` also carried a
`gh api` permission with this repo's name written out literally.

What weighed wasn't the username, but the inheritance: a site born with "Use
this template" received an agent configuration that granted access to a
directory that doesn't exist on its machine, named someone else's client
project and gave permission over a repo that isn't its own. A configuration
that lies about its environment is worse than not having one, because it
doesn't fail: it just sits there.

**What was done.**

- **`.claude/settings.json` stays versioned**, but only with what belongs to
  the template: the `pnpm`, `git` and `gh` permissions, the hook and the
  worktrees. What belongs to a machine —the reference project's path, its
  permissions, its additional directories— goes in
  `.claude/settings.local.json`, which isn't committed. Taking it out entirely
  would have forced every site to rewrite a setup that does serve it.
- **The `gh api` permission uses `{owner}/{repo}`**, which `gh` fills in with
  the repo of the current directory: the same text is true here and in every
  derived site.
- **The path has a name and not a value**: `PORTFOLIO_REF_PATH`. The hook and
  the documents read it, and each machine gives it a value in its
  `settings.local.json`. Without a value, the hook has nothing to protect and
  lets everything through, which is right in a clone without `pasito-web` next
  to it.
- **And the check that was missing is no longer a snapshot in time**:
  `scripts/machine-routes.test.mjs` runs in `pnpm check` and fails if a
  versioned file contains `/Users/<name>/` or `/home/<name>/`. Secrets are
  still unwatched, as "What this does NOT solve" says.

**The history isn't rewritten.** The path is still in the commits before #50,
and it stays there knowingly:

- **What's inside is a username, not a credential.** It opens nothing, and the
  author's email —which is more identifying— already goes in every commit.
- **It undoes nothing.** The repo was already public and indexable: a
  `git filter-repo` removes the path from the new history, not from the clones,
  caches or forks that already have it. It's the same argument as ["What's been
  published stays published"](#whats-been-published-stays-published).
- **And it's expensive.** It rewrites every SHA from the first commit, breaks
  the links to commits from issues and already merged PRs, and requires a
  force push to `main` that the ruleset prevents —the rule would have to be
  disabled just for this—.

It isn't reopened by spotting it in a `git log -p`. It's reopened if one day
what's in the history is **a credential**, and then the remedy isn't rewriting
either: it's revoking it.

**For the next time a repo in this family goes public**, the list in
["What was checked before publishing"](#what-was-checked-before-publishing-not-after)
is missing this line. It's left here and not there, because that list is the
record of what was looked at that day; the search covers the files and the
history:

```sh
git grep -nIE '/(Users|home)/[A-Za-z0-9._-]+/'               # today's files
git log -p --all | grep -nE '/(Users|home)/[A-Za-z0-9._-]+/' # the history
```

## Addendum (2026-12-04) — The owner can bypass the gate, through a PR only (#57)

**What changed.** The `main` ruleset again has an exempt actor: the admin
role, in `pull_request` mode. The API now reports
`current_user_can_bypass: "pull_requests_only"`. This doesn't undo the
correction recorded under "Verification", which rejected the `always` mode. In
`always` mode the rule didn't stop the only administrator on any path, direct
push included. In `pull_request` mode it still does: direct pushes, force
pushes and deleting `main` are rejected for the owner as for anyone. What's
new is one door: merging a PR whose gate is red or missing, as a deliberate
click on the PR.

**Why.** The gate can fail for reasons that have nothing to do with the code.
The repo-wide translation to English (#53–#56) had no ticket to close, so
`puerta` (now `gate`) died at the `Closes #` step and never ran `pnpm check`. Without an
exemption, the only way through was to change the rule each time, which is
more dangerous than a door that's narrow and visible.

**What it costs.** "Protected" no longer means "passed the gate" without
exception. It means "passed the gate, or the owner merged it knowingly from a
PR". The exception leaves a trace (the merged PR with a red check), but nothing
stops it from becoming a habit except the owner. Agents never use it: they
don't merge, and a red gate is fixed, not waved through. If it starts being
used for gates that are red *because of the code*, this addendum is the thing
to reopen.
