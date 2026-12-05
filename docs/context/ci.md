# CI: what was found out when setting up the two workflows

Two files under `.github/workflows/`: `deploy.yml` (push to `main` → release
gate → Cloudflare; on the template itself, only the regression gate) and
`pull-request.yml` (regression gate + the ticket-reference guard). And a third
one next to them, `.github/dependabot.yml`, which is what opens the update
pull requests those two have to let through. The split of gates is in the
table in AGENTS.md, and the why of each line, in each file's header. What stays
here is what doesn't fit in a comment and what was verified.

### The two gates are asymmetric on purpose, and it's measured

AGENTS.md's promise —a declared route without a page **warns** on commit and
**fails** on release— was verified by seeding that route in `EXTRA_ROUTES`:

| Command | Exit | What it said |
|---|---|---|
| `pnpm check` | **0** | `ℹ 1 pending item(s) — they don't block the commit` |
| `pnpm check:release` | **1** | `✗ 1 problem(s) (release mode)` |

It matters because it's the box in #6 that says *"a failure provoked in
`check:release` prevents publishing"*: the wrangler step comes **after** the
gate step, with no `continue-on-error` or `if: always()`, so an exit 1 kills
the job before deployment starts. If someone adds a `continue-on-error` there,
the gate stops being a gate.

### The template itself doesn't deploy, and the `if` goes on the steps

Until #49, the template's `main` was **always** red: no `Deploy` workflow run
on `main` had ever gone green. First it died in wrangler,
because this repo doesn't have the Cloudflare secrets —and it's right that it
doesn't: the template isn't a site—. Since #35 it died earlier, in the gate,
because of the filler icon. Each reason was correct on its own; together they
made a **structural** red: `check:release` can't pass on the template by
construction, because the template is precisely the repo that hasn't replaced
its placeholders. And a permanent red is the failure mode the header of
`scripts/check.mjs` names to justify two gates: it's how you learn to ignore
one.

What `deploy.yml` has now: a single expression, `is_template`, used as-is on
one step and negated on the other two:

| Step | On the template | On a derived site |
|---|---|---|
| `pnpm check` (+ a `::notice::` saying nothing is published) | runs | skipped |
| `pnpm check:release` | skipped | runs, same as before |
| `wrangler deploy` | skipped | runs, same as before |

**Why `is_template` and not the Worker's name.** The two options aren't
equivalent. `github.event.repository.is_template` says "this repo is the
template"; `template-not-renamed` in `wrangler.jsonc` would say "nobody has
done the ritual", which also covers a derived site that slipped up. The first
was chosen for the property that makes it clean: **it switches itself off**. A
repo created with "Use this template" isn't a template, so it inherits the
workflow working and there's no step anyone has to remember to delete. The
second, used as a skip condition, would do something worse than today's
behaviour on the careless site: a **green** run that published nothing. If
someday that case needs stopping, the way is a failure —a brake like the
icon's—, not a skip.

A note, in case someone turns their site into a template of their own: marking
a repo as a *template* in its settings also switches off its deployment. It's
the consistent thing —a template isn't a site—, but it isn't visible from the
YAML.

**Why the `if` goes on the steps and not on the job.** Skipping the whole job
was shorter and had two costs:

- **A skipped job counts as passed.** It's the same thing that forces
  `pull-request.yml`'s Dependabot `if` to go on the step (further down). Today
  it doesn't affect branch rules —this workflow runs on `push`, not on
  `pull_request`—, but if it ever becomes a required check, a "skipped" would
  count as good without having looked at anything.
- **The template was left with no signal on `main`.** And that signal isn't
  redundant with the PR's: the ruleset has `strict_required_status_checks_policy:
  false`, meaning it doesn't require the branch to be up to date before
  merging. Two PRs that are green separately can break `main` together, and
  the only thing that would see it is a gate on the already-merged `main`. Now
  there is one, and its red means something.

**What the template stops requiring of itself on `main`, measured.**
`pnpm check` on the untouched template exits with 0 and **one** pending item,
the icon. So the difference from `check:release` here is that warnings don't
block, and today the only warning is the icon. Tomorrow, a declared route
without a page in the template would show up as a warning and would **not**
turn `main` red: that's what's lost, and it's accepted because route coverage
is a requirement for publishing, and nothing is published here. In any repo
that isn't this one, the release gate is the same as before, without
`continue-on-error`, and the filler icon still blocks.

**What makes it impossible to publish `template-not-renamed` from here**,
even if given the secrets: the wrangler step has the same `if` as the release
gate. They're two `if`s that have to go together —removing only wrangler's
would publish from the template with no gate in front—, and the step's comment
says so. Before, the comment in `deploy.yml` warned about that name **after**
it had been published.

**How it was verified.** Neither the gate nor anything local validates a
workflow (see
["The blind spot: nobody reviews this YAML"](#the-blind-spot-nobody-reviews-this-yaml)),
so #49's branch `deploy.yml` was launched with `workflow_dispatch` before
merging it (`gh workflow run deploy.yml --ref <branch>`, which runs the
branch's YAML): green run, the regression gate with its warning, and the
release gate and wrangler as *skipped*. That proves the `workflow_dispatch`
event carries `repository.is_template`; that `push` carries it too is
confirmed by the first merge, and if it were missing, the expression would
evaluate as "not a template" and the old red would come back —failing in
plain sight, not silently—. The derived-site branch can't be run from this
repo; it's the negation of the same expression and has no other logic.

### Explicit `cache: pnpm`, and pnpm **before** `setup-node`

Two details of the same step that fail silently, which is the worst kind:

- **Since `setup-node` v6, automatic caching only covers npm.** The action's
  README says so in its *breaking changes*: *"For other package managers, such
  as Yarn and pnpm, caching is disabled by default"* and *"must be configured
  manually using the `cache` input"*. Without the `cache: pnpm` line there's
  no error: CI stays green, just slower.
- **`pnpm/action-setup` goes before `actions/setup-node`.** `setup-node`'s
  caching needs the pnpm binary on the PATH to ask it where the store is. The
  other way round, the cache step finds nothing to cache.

### No version is written twice

Neither Node's, nor pnpm's, nor wrangler's goes as a literal in the YAML, and
in pnpm's case it isn't just hygiene:

- **Node** comes from `node-version-file: .nvmrc`. `setup-node`'s README lists
  `.nvmrc` among the supported files, and warns that if `node-version` and
  `node-version-file` are both given, **`node-version` wins** — another way
  for an old value to apply without anyone noticing.
- **pnpm** comes from the `packageManager` field in `package.json`, omitting
  the `version` input. `action-setup`'s README documents it like this: *"Omit
  `version` input to use the version in the `packageManager` or
  `devEngines.packageManager` field in the `package.json`"*. And there's a
  strong reason to omit it: **if both are declared and they disagree, the
  action aborts** (its PR #122 added that to avoid
  `ERR_PNPM_BAD_PM_VERSION`). Pasito has `version: 10` because its
  `packageManager` is compatible; here, with an exact version pinned, writing
  it would be creating the disagreement by hand — and the next bump would have
  to remember the YAML too.
- **wrangler** comes from `devDependencies`, with the **exact** version, and
  the deploy step uses it via `pnpm exec wrangler deploy`. It has its own
  section, because choosing where to pin it has a price.

### The wrangler version is pinned in `package.json`, and that costs 267 MB

Until #38, the publishing step invoked `npx --yes wrangler@4`: the tool that
deploys was resolved **on every run** to the latest of the major. Nobody
touched the repo and the version changed. The failure mode was the bad one of
the two: a wrangler regression breaks the deployment of **every** site born
from the template at once, on a push that touched nothing related, and the
first place anyone looks is the commit, which is clean.

There were two places to pin it, and the choice isn't free:

| | Exact `devDependency` | `npx wrangler@<exact>` |
|---|---|---|
| Single source | yes: `package.json`, like Node and pnpm | the YAML, which is the file **nobody reviews** |
| A bot bumps it | yes, it's just another dependency (#37) | no: Dependabot doesn't read an `npx`'s arguments |
| Cost in the gates | **+267 MB** and +125 lockfile entries | zero in the PR; the download still happens on every deploy |
| Local recipes | the same pin that publishes | would keep floating on `@4`, or duplicate the version |

The **devDependency** was chosen, and the deciding column is the last one,
twice:

- **There were four calls resolving on the fly, not one.** Besides the one in
  `deploy.yml`, the recipes in [`seo.md`](seo.md) (two) and in
  [`config-and-layout.md`](config-and-layout.md) called `npx wrangler@4 dev`.
  "A single place" is only achieved if the pin is where all of them can reach
  it, and with `npx` in the YAML the recipes either float or repeat the
  version —which is the duplicated-value bug, in the documentation—.
- **wrangler isn't an extra: it's the stack's tool.** Whoever starts a new site
  from the template is going to run `wrangler dev` locally following those
  recipes. Having it installed isn't dead weight, and as a bonus what serves
  locally is exactly what publishes.
- **#37 brings in Dependabot.** It's the same reasoning already written down
  here below for the actions' SHAs: pinning exactly where nothing updates it
  trades a visible risk for an invisible one. In `package.json`, the bot bumps
  it.

The price, measured in this repo and not estimated, so nobody discovers it on
a runner:

| | Before | After |
|---|---|---|
| `node_modules` | 271 MB | **538 MB** |
| Packages in the lockfile | 393 | **518** |

The bulk is `workerd` (146 MB) and the `cloudflare` SDK (51 MB). The
`workerd-*` and `esbuild-*` for other platforms appear in the lockfile but
**aren't installed**: they're optional by `os`/`cpu`, so each machine only
downloads its own.

Two things worth knowing before touching this:

- **The PR gate pays those 267 MB and doesn't invoke wrangler.** That's the
  accepted cost in exchange for the single source. It's softened by the
  `cache: pnpm` on the `setup-node` step: the download happens once per cache
  key, and the links from the store are hard links. **When it would stop being
  worth it**: if `pull-request.yml`'s `pnpm install` becomes the bottleneck,
  the way out is going back to `npx` with the exact version in `deploy.yml`
  —accepting that it then has to be bumped by hand— or moving wrangler into a
  separate workspace package.
- **The install scripts of `workerd` and `esbuild` are blocked**, and since
  #62 that is written down: they're denied in `pnpm-workspace.yaml`
  (`allowBuilds: false`). pnpm 10 blocked them on its own and only warned;
  pnpm 11 and later **fail the install** (`ERR_PNPM_IGNORED_BUILDS`) for any
  build script the file doesn't mention, allowed or denied. So a new
  dependency with a postinstall turns the gate red until someone decides about
  it, which is the point. There's nothing to approve: it was verified that
  with them blocked, `wrangler --version`, `wrangler deploy --dry-run` (reads
  `wrangler.jsonc` and the 18 files in `dist/`) and `wrangler dev` all work
  the same —the last being the one that brings up the real runtime, and it
  reproduced the whole `/robots.txt` table from [`seo.md`](seo.md)—.
  Approving them would mean running third-party postinstalls for no reason.

### Action versions: majors, not SHAs

Verified when implementing #6: `actions/checkout@v7`, `actions/setup-node@v7`
(latest release v7.2.0) and `pnpm/action-setup@v6` are the current majors.

They're pinned by **major** and not by SHA, knowing that `deploy.yml` handles
secrets and that SHA pinning is the usual security recommendation. The reason
was maintenance: this was a template without Dependabot configured, and a SHA
with nothing to update it gets stuck on a version with vulnerabilities without
anyone looking — trading a visible risk for an invisible one.

**That reason no longer exists.** #37 plugged in Dependabot, and with it SHA
pinning comes free: the bot keeps the SHA and the version comment that goes
after it in step, which is exactly what nobody does by hand. The decision
**is pending review** and wasn't made in the same ticket on purpose: rewriting
the three `uses:` means touching both gates from a ticket that was about
something else, and it brings its own decision along —the subject line
Dependabot generates with two SHAs in it goes over a hundred characters, and
there you have to choose between the long subject and a configured
`commit-message`—.

A note from the same search, in case it comes up in a warning: there's a new
action, `pnpm/setup`, which installs pnpm's native binary and can install Node
in the same step. It **requires pnpm v11+**, so since #62 it's an option here,
and it still wasn't taken: `action-setup`'s README says it *"supports pnpm v12
and earlier"* and *"You can continue using `pnpm/action-setup` with
`actions/setup-node`"*, and swapping it would mean dropping `setup-node` and
its `cache: pnpm` from both gates. That is a ticket of its own, not part of a
version bump.

### Dependabot: two groups, and the guard exempted by author

`.github/dependabot.yml` comes from #37. The decisions —monthly instead of
weekly, one group per ecosystem, npm *majors* outside the group,
`versioning-strategy: increase`— are commented one by one in the file itself.
Here goes what doesn't fit in a comment.

**A bot PR runs with the permissions of a fork PR.** GitHub's documentation
puts it like this: events triggered by Dependabot get a **read-only**
`GITHUB_TOKEN` and **don't see the repository's secrets**; any its workflows
need go in a separate store, the *Dependabot secrets*. Here it doesn't get in
the way, and it's worth knowing why not: `pull-request.yml` already declares
`permissions: contents: read`, uses no secret, and the one that does use them
—`deploy.yml`, with the two Cloudflare ones— doesn't run on a PR, it runs on
the push to `main` after the merge. If someday the PR gate needed a secret,
this is the line to remember.

**The guard's exemption goes by `pull_request.user.login`, not by
`github.actor`.** They look the same and aren't: `user.login` is the PR's
author, which GitHub sets when it's opened, and `github.actor` is whoever
triggers *this* event. As soon as a person edits the body of a bot PR or
pushes to its branch —fixing a lockfile conflict by hand is the typical
case—, `github.actor` becomes that person and the guard would once again
demand a `Closes #n` that PR can't have: permanent red, and only sometimes,
which is worse. The `github.actor` form is the one GitHub's own documentation
suggests for skipping steps with Dependabot; for a guard that reads the PR
body it's the wrong one.

And it isn't a door anyone can sneak through by taking the name: a GitHub
login allows **only alphanumerics and hyphens**, so `dependabot[bot]`, with
brackets, isn't a registrable account. That login rule was checked, with an
honest caveat: it's confirmed by the signup form's validation as cited by
third parties and by the GitHub Enterprise documentation, but **no** GitHub
page was found that names the brackets. What is direct documentation is the
other side of the pair: *apps* have a login ending in `[bot]` that people
can't reproduce.

**One** bot is named, rather than exempting every `user.type == 'Bot'`, for a
forward-looking reason: the next bot may be one that opens PRs from a ticket,
and that one can write `Closes #n` in the body — exempting it would be giving
the guard away. It's the same choice `citsci-federation` makes, which is where
this file's shape comes from.

The `if` goes on the **step** and not on the job, and that's deliberate given
what the `edited` section already says: a skipped job is reported as
"skipped" and branch protection rules count it as passed. By skipping only the
step, the bot's PR skips the guard and **does** run `pnpm check`, which is
#37's acceptance criterion.

**`check:release` has nothing to say about a lockfile, and it's still the
net.** What `check:release` adds over `check` is route coverage, and a bump
doesn't touch `src/config.ts` or create pages: there's nothing there a
lockfile change can break. What matters is the other thing: an Astro *minor*
**can** change the emitted HTML, and `scripts/check.mjs`'s seam is `dist/`.
The space before punctuation that Astro prints in prose
([`legal.md`](legal.md)) is exactly the kind of regression that arrives in a
grouped bump and that nobody would see reading the lockfile diff. That's the
reason grouping here isn't reckless: what gets merged has built and been
checked against `dist/`.

**The blind spot the bump can open without going red.** `pnpm lint` is
`tsrs --version && oxlint`, and if oxlint can't find the type-aware
executable it prints *"Failed to find type-aware linting"* and **exits with
0** ([`static-gate.md`](static-gate.md)). The `--version` at the start proves
the binary resolves, **not** that its version works for that oxlint. So a PR
that moves `oxlint` or `tsrs` can leave the lint's type layer switched off
with the gate green. They're in the same group —they move together, which is
what reduces the risk— and `tsrs` is a *prerelease* pinned exactly per
[ADR-0002](../adr/0002-static-gate-on-oxc.md). What to do with one of those
PRs is read the log of the `pnpm check` step looking for that phrase, and not
trust the green tick.

**Security alerts don't travel with the clone, and here they're off.** What
switches on version updates is the file on the default branch, so it travels
with the template. Dependabot *alerts* and *security updates* are a repository
setting and don't live in any file. Measured on the day of #37, in this repo
—`gh` fills in `{owner}/{repo}` with the current directory's repo, so the
commands work the same on a derived site, and it's the form that the
permission in `.claude/settings.json` lets through—:

```sh
gh api -i repos/{owner}/{repo}/vulnerability-alerts | head -1
# HTTP/2.0 404 Not Found   → alerts off
gh api repos/{owner}/{repo}/automated-security-fixes
# {"enabled":false,"paused":false}
```

That is, as long as it stays like this, **the monthly cadence is the only
channel**: a CVE in a dependency waits for the calendar. With alerts on it
doesn't wait, and that's the half that pays for choosing `monthly` — the
README asks for it in the bootstrap ritual. If it's decided to leave them off,
the consistent thing is to put `interval` back to `weekly`.

And a check for the first batch, which is when you find out whether the file
bites: *Insights › Dependency graph › Dependabot* lists each ecosystem with
the time of its last attempt and the log of what it read. A file with a
misspelled key shows up there, not in the Actions tab — it's the same blind
spot as the rest of this YAML: nobody validates it before pushing it.

### `pull_request` needs the `edited` type, and that has a price

The default types for `pull_request` are `[opened, synchronize, reopened]`.
The guard reads the **PR body**, which isn't code: without `edited`, editing
the body to add the ticket reference doesn't re-run anything and the check
stays red with the problem already fixed — or, the other way round, green
with the body already broken.

The price is that editing the body or the title also re-runs `pnpm check`. It
was accepted instead of splitting it into two jobs, and the reason is what
matters: to keep `pnpm check` from repeating you'd have to skip it with an
`if`, and **a skipped job is reported as "skipped", which branch protection
rules count as passed**. Saving a minute of runner time in exchange for a gate
that can approve what it hasn't looked at is a bad trade in this repo.

### The guard is about form, and the body goes through `env`

The PR body is written by whoever opens it: interpolating it directly into the
`run` (`${{ github.event.pull_request.body }}` inside the script) is shell
injection. It goes as an environment variable, where it's data and not code.
In `deploy.yml` that would also be injection into a job with the deployment
secrets at hand.

The regex was checked against 34 cases, and three of the forms it accepts came
from reading GitHub's documentation instead of taking them for granted. The
nine keywords are `close`/`closes`/`closed`, `fix`/`fixes`/`fixed`,
`resolve`/`resolves`/`resolved`, and also:

- **Colons are valid.** GitHub says so literally: *"The keywords can be
  followed by colons or in uppercase. For example: `Closes: #10`, `CLOSES #10`,
  or `CLOSES: #10`"*. The first version of the regex required a space (` +#`)
  and rejected `Closes: #6`, which **does close the ticket**: a false
  negative, which is the bad direction —the correct PR in red.
- **`owner/repo#6` also closes**, for a ticket in another repo. It isn't used
  here, but rejecting it adds nothing.
- **A word boundary is needed.** Without it, `discloses #6` slipped through:
  `closes` matches inside the word. Hence the `(^|[^[:alnum:]])` at the start.

What does **not** match, and must keep not matching: "Cierra #5" (Spanish for
"Closes #5") —the real failure that started all this, #5's—, "Arregla #6",
"Soluciona #6" (Spanish for "Fixes"/"Solves"), "Ver #6 para contexto" ("See #6
for context"), `Closes#6` with no separation (GitHub doesn't close with that
either) and the empty body.

It's a guard of **form, not of truth**: it checks the line matches, not that
the number is the right ticket. It covers the failure that already happened,
which is writing it in the repo's language. If it's ever a nuisance —a fix to
the harness itself that closes no ticket—, the way out is a `no-ticket` label
that makes the step conditional; it is **not** removing the guard. The case
that was foreseen there and has since arrived, dependency bumps, was solved by
author and not by label: it's in the Dependabot section, further up.

How far that "of form" goes was seen when provoking the failure on #6's PR:
merely **mentioning** the keyword is enough to pass. The first attempt to
break it —removing the `Closes #6.` from the top— stayed green, because
further down the body quoted `` `Closes: #6` `` while explaining the regex
fix. Both had to be removed. It's not a defect worth chasing: the guard exists
for the slip of writing it in Spanish, and a body discussing the convention
isn't that case. But it's worth knowing before trusting it as if it looked at
the first line.

It only uses POSIX ERE (`[[:alnum:]]`, alternation, `?`, `+`), so it doesn't
depend on whether the runner ships GNU grep or another one: it was checked
locally with ugrep and the constructs are the same in both.

With the same honesty as the rest of this file: those 34 cases were run with a
throwaway script that **isn't in the repo**, so nothing runs them again. If the
regex is touched, they get re-checked by hand or the script gets added
—extracting the pattern from the workflow itself, so they can't drift apart—.
The forms that matter are written above precisely for that.

### The gate is mandatory: the `main` ruleset

The workflows above **report**; what turns them into a requirement is a
ruleset on GitHub's side, which you can't deduce by reading the repo. It
requires two things on `main`: that changes come in through a pull request,
and that the `gate` check —the job in `pull-request.yml`— has passed. It
also prevents deleting the branch and rewriting its history. What's in place
can be read like this:

```sh
gh api repos/{owner}/{repo}/rulesets
gh api repos/{owner}/{repo}/rulesets/<id> --jq '.rules'
```

Why it could only be set up now, and what was looked at before:
[ADR-0012](../adr/0012-public-repo-with-mit-license.md), which quotes the
whole message. In short, on a private repo on the free plan both the rulesets
API and the branch protection API reply with a **403** telling you to pay for
Pro or make the repo public.

Things that bite, and none of them shows on the settings screen:

- **The check is required by name, and the name is the job's.** The rule
  looks for `gate`, which is the key under `jobs:` in
  `pull-request.yml`. **Renaming that job breaks the rule in the worst way**:
  it doesn't fail, it sits waiting for a check that will never arrive, and the
  PR can never be merged, with an "Expected — waiting for status to be
  reported" that explains nothing. If the job is renamed, it's renamed in the
  rule at the same time. That's two places, and it's the price of the rule
  living outside the repo.
- **A skipped job counts as passed.** This is what ties the rule to the detail
  of the Dependabot `if`: GitHub treats a *skipped* job as satisfied, not as
  failed. As long as the `if` is on the **step**, the job always runs and the
  check is real. Moved to the job, the bot's PRs would pass the rule without
  having run `pnpm check` — and nothing would go red to warn about it.
- **There's no `required_approving_review_count`.** It's deliberate and the
  reason is in [ADR-0012](../adr/0012-public-repo-with-mit-license.md): here
  "protected" means "passed the gate", not "someone read it".
- **The one exemption is the admin role, and only through a PR.** The bypass
  *mode* matters more than the actor list. When the rule was created, the admin
  role was given the default `always` mode. That seemed reasonable and wasn't:
  the repo has a single administrator, so the API reported
  `current_user_can_bypass: "always"`. The rule didn't stop the only person
  able to bypass it, not even on a direct push. It was emptied
  (`bypass_actors: []`, `"never"`). Since #57 the admin role is back, but in
  `pull_request` mode, and the API reports `"pull_requests_only"`. Direct
  pushes, force pushes and deletion are still rejected for everyone. A merge
  with a red or missing gate is still possible, but it has to be a deliberate
  click on a PR, where it shows. The case that justified it is a gate that
  fails for reasons unrelated to the code: the repo-wide translation
  (#53–#56) had no ticket to close and died at the `Closes #` step without
  ever running `pnpm check`. `current_user_can_bypass` is still the field
  worth looking at when touching the rule. `"always"` means the rule is back
  to being a sign on the wall.

And a property of the whole worth keeping in mind: the rule **goes away with
the visibility**. If the repo went back to private, the 403 comes back and
`main` is left unprotected — without the rule showing up as deleted anywhere.

### The blind spot: nobody reviews this YAML

`oxfmt` doesn't handle `.yml` and the gate doesn't open the workflows, so a
badly indented workflow passes `pnpm check` and fails on GitHub. It's in the
table in AGENTS.md with the other blind spots, but this one has something the
others don't: **it can't be covered from the gate**, because what runs the
gate is the workflow itself. A broken YAML never gets to run the step that
would have validated it.

Until there's something better, both files were parsed by hand with the
`yaml` package already in `node_modules` (a transitive dependency), which
detects the likely failure —indentation— but does **not** validate the GitHub
Actions schema: a misspelled `uses:` or an invented key pass. What would
validate it is `actionlint`, which isn't installed; if the workflows grow,
that's the next step.

### pnpm 12: what the jump from 10 changed (#62)

Both majors' breaking changes were read (11's and 12's, not only 12's). Most
of them touch features this repo doesn't use (global installs, `pnpm
publish`, `audit`, git dependencies, `.npmrc` settings, the `pnpm` field of
`package.json`). What did matter:

- **Requirements.** pnpm 11 needs Node ≥ 22.13, and pnpm 12 ships as a native
  executable: its npm package is a launcher whose postinstall drops in
  `@pnpm/exe.<platform>`. The Node in `.nvmrc` is above that, and
  `pnpm/action-setup@v6` supports 12 and reads it from `packageManager` as
  before.
- **Settings live only in `pnpm-workspace.yaml`.** It didn't exist and now
  does, for the build scripts (above, in the wrangler section). It has no
  `packages:` list: it's a settings file, not a workspace. pnpm 12 **fails**
  a command if that file has a key it doesn't recognise, so a typo there goes
  red instead of being ignored.
- **The lockfile keeps `lockfileVersion: '9.0'`**, but pnpm 12 puts a first
  YAML document in front of it with `packageManagerDependencies`: pnpm itself
  and its sixteen `@pnpm/exe.*`, one per platform, with their integrity hash.
  That's the whole diff of the bump (+177 lines, none removed). A clean
  `pnpm install --frozen-lockfile` accepts it. It was **not** regenerated from
  scratch on purpose: that would move every dependency within its range,
  which is Dependabot's job and not a version bump's.
- **Dependabot supports it.** `dependabot-core` lists pnpm 12 in its
  `SUPPORTED_VERSIONS`, and its image already ships a 12.

**A version less than a day old fails CI.** pnpm 11 turned on
`minimumReleaseAge` at 1440 minutes by default. In non-strict mode, the
default, a local `pnpm install` that can't find an older version in range
installs the new one anyway, and **writes** it to `minimumReleaseAgeExclude`
in `pnpm-workspace.yaml`. Measured with pnpm 12.27.0 sixteen hours after its
release:

| Lockfile with the fresh version, and… | `pnpm install --frozen-lockfile` |
|---|---|
| the `minimumReleaseAgeExclude` pnpm wrote | passes |
| without it (only `package.json` and the lockfile committed) | **exit 1**: *"The lockfile contains entries that the active policies reject"* |

So the rule is: **if a local install changes `pnpm-workspace.yaml`, commit it
with the lockfile.** The check is against the clock, so the same red run goes
green once the version is a day old: re-running the job the next day is a
valid fix. Dependabot's *version* updates don't hit it, because on github.com
they already wait 3 days after a release (a default `cooldown` that applies
even without configuring one: GitHub's *Dependabot options reference*,
`cooldown` section, enabled on github.com by the docs' feature flag
`dependabot-cooldown-default-days`). The same page says the cooldown is
*"only available for version updates, not security updates"*, so its
**security** updates don't wait: one for a
version published that same day will come in red, and the way out is the same
re-run.

**Locally, pnpm 10 can't switch itself to 12.** A global pnpm 10 reads
`packageManager` and downloads 12, but without running its postinstall, so
the native binary never gets installed. On macOS it then dies with
`Failed to switch pnpm to v12.26.0` (`spawnSync … ENOEXEC`). Linux wasn't
tried. Two ways that were verified: Corepack (`corepack enable`, which is
what the README suggests; it downloads the native binary itself), or a
global pnpm that is already 12 (a 12.25.1 switched itself to 12.26.0
without complaint).

### If CI fails and the gate is green locally

There are two known cases. The first has its own section: CI clones the repo
clean and `pnpm lint` runs **before** `pnpm build`, so the types the build generates
don't exist yet. Locally they're there, from a previous build, and the gate
passes. It's described —with how to reproduce it— in
[`static-gate.md`](static-gate.md), "`pnpm check` locally isn't `pnpm check`
in CI".

The other one is a dependency less than a day old, when `pnpm install` fails
before the gate even runs: see "A version less than a day old fails CI", in
the pnpm 12 section above.
