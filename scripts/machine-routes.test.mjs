// @ts-check
/**
 * No versioned file contains the path to someone's home directory.
 *
 * The repo is public and it's a template: whatever is committed here can be
 * read by anyone and is inherited by every site created with "Use this
 * template". A path like the one to the local copy of the reference project
 * reveals a machine's username and, worse, leaves the derived site with config
 * pointing at a directory that doesn't exist there — without anything failing.
 * It happened (#50): the pre-publication check looked for secrets, not paths.
 *
 * What belongs to a machine goes in `.claude/settings.local.json`, which isn't
 * committed; the why and the decision about the history are in the addendum to
 * [ADR-0012](../docs/adr/0012-public-repo-with-mit-license.md).
 *
 * It looks for macOS and Linux home directories followed by a name. The
 * placeholders the docs use (`<user>`, `$HOME`, `~`) don't match, which is why
 * they are the way to write an example path.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { dirname } from "node:path";
import test from "node:test";

const ROOT = dirname(import.meta.dirname);

// Written so that this file doesn't match itself.
const USER_PATH = "/(Users|home)/[A-Za-z0-9._-]+/";

void test("no versioned file contains the path to a user's home directory", (t) => {
  // Without git there are no "versioned files": a copy downloaded as a zip has
  // nothing to check, and failing there would be noise.
  if (spawnSync("git", ["rev-parse", "--git-dir"], { cwd: ROOT }).status !== 0) {
    t.skip("not a git repository");
    return;
  }

  // `git grep` exits with 1 if it finds nothing, 0 if it finds something and
  // higher if something went wrong; that third case must not pass as green.
  const r = spawnSync("git", ["grep", "-nIE", USER_PATH], { cwd: ROOT, encoding: "utf8" });
  assert.ok(r.status === 0 || r.status === 1, `git grep failed: ${r.stderr}`);
  assert.equal(
    r.stdout,
    "",
    "There are paths from someone's machine in versioned files. What belongs " +
      "to your machine goes in .claude/settings.local.json (not committed):\n" +
      r.stdout,
  );
});
