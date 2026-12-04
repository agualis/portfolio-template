// @ts-check
/**
 * The reference brake, tested through its seam: the JSON Claude Code passes it
 * on standard input and the code it exits with (2 blocks, 0 lets through). The
 * why of the hook is in its header and in the `TEMPORARY SCAFFOLDING` section of
 * `AGENTS.md`; it is deleted along with that section when starting a new site
 * from the template.
 *
 * The reference is a made-up directory: the hook only compares text, so it
 * doesn't need to exist, and no test writes to it.
 */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";

const HOOK = join(import.meta.dirname, "guard-reference.sh");
const REF = "/srv/test-reference/web";

/**
 * Runs the hook with `command` as the Bash the agent wants to run.
 * `env` fully replaces `PORTFOLIO_REF_PATH` and `CLAUDE_PROJECT_DIR`: whatever
 * isn't passed doesn't exist, so the environment of whoever runs the tests
 * can't change the result.
 * @param {string} command
 * @param {{ PORTFOLIO_REF_PATH?: string, CLAUDE_PROJECT_DIR?: string }} env
 */
function hook(command, env) {
  const { PORTFOLIO_REF_PATH: _ref, CLAUDE_PROJECT_DIR: _dir, ...base } = process.env;
  const r = spawnSync(HOOK, {
    input: JSON.stringify({ tool_input: { command } }),
    env: { ...base, ...env },
    encoding: "utf8",
  });
  return r.status;
}

const withRef = { PORTFOLIO_REF_PATH: REF };

void test("blocks a write to the reference path", () => {
  assert.equal(hook(`rm -rf ${REF}/dist`, withRef), 2);
});

void test("lets a read of the reference through", () => {
  assert.equal(hook(`cat ${REF}/package.json`, withRef), 0);
});

void test("blocks a write that names the reference by its variable", () => {
  // It's how the docs name it, so it's what an agent writes: the command text
  // doesn't contain the path, only the variable.
  assert.equal(hook('touch "$PORTFOLIO_REF_PATH/x"', withRef), 2);
  assert.equal(hook("git -C ${PORTFOLIO_REF_PATH} commit -m x", withRef), 2);
});

void test("lets through a read that names the reference by its variable", () => {
  assert.equal(hook('ls "$PORTFOLIO_REF_PATH/src"', withRef), 0);
});

/**
 * A temporary directory that is deleted at the end, whether the test passes or
 * not.
 * @param {(dir: string) => void} fn
 */
function inTempDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), "guard-"));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** @param {string} project */
function writeLocalSettings(project) {
  mkdirSync(join(project, ".claude"), { recursive: true });
  writeFileSync(
    join(project, ".claude", "settings.local.json"),
    JSON.stringify({ env: { PORTFOLIO_REF_PATH: REF } }),
  );
}

void test("with no path configured there is nothing to protect and everything passes", () => {
  inTempDir((empty) => {
    assert.equal(hook(`rm -rf ${REF}/dist`, { CLAUDE_PROJECT_DIR: empty }), 0);
  });
});

void test("without the variable, reads the path from the project's settings.local.json", () => {
  inTempDir((project) => {
    writeLocalSettings(project);
    assert.equal(hook(`rm -rf ${REF}/dist`, { CLAUDE_PROJECT_DIR: project }), 2);
    assert.equal(hook(`cat ${REF}/package.json`, { CLAUDE_PROJECT_DIR: project }), 0);
  });
});

void test("from a worktree, reads the main checkout's settings.local.json", () => {
  // It's where extraction happens —every ticket goes in a worktree— and where
  // the local file isn't: it belongs to the main checkout and git doesn't
  // carry it into the worktree.
  inTempDir((dir) => {
    const main = join(dir, "main");
    const worktree = join(main, ".claude", "worktrees", "ticket");
    const git = (/** @type {string[]} */ ...args) =>
      spawnSync("git", ["-c", "user.name=test", "-c", "user.email=test@example.com", ...args], {
        cwd: main,
        encoding: "utf8",
      });
    mkdirSync(main);
    git("init", "-q");
    git("commit", "-q", "--allow-empty", "-m", "init");
    assert.equal(git("worktree", "add", "-q", worktree).status, 0);
    writeLocalSettings(main);

    assert.equal(hook(`rm -rf ${REF}/dist`, { CLAUDE_PROJECT_DIR: worktree }), 2);
  });
});
