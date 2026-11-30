import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { release } from "../../tools/publish/release.mjs";
import { run as realRun } from "../../tools/publish/run.mjs";

const fixture = (name) => new URL(`fixtures/${name}`, import.meta.url).pathname;
const git = (cwd, ...args) => execFileSync("git", args, { cwd, encoding: "utf8" }).trim();

const EXPORT_SH = `#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
[ "\${FAIL_EXPORT:-}" != 1 ] || { echo "export failed" >&2; exit 1; }
mkdir -p build/android build/web
case "$1" in
  aab-release)
    [ -n "\${GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD:-}" ] || { echo "no password" >&2; exit 3; }
    code="$(grep -m1 '^version/code=' export_presets.cfg | cut -d= -f2)"
    echo "aab code=$code" > build/android/demo.aab ;;
  web) echo web > build/web/index.html; echo zip > build/demo-web.zip ;;
esac
`;

// A game repo "demo" at 0.1.0 (code 1) with notes for 0.2.0, pushed to a local bare remote.
function makeGame({ check = "exit 0" } = {}) {
  const root = mkdtempSync(join(tmpdir(), "publish-"));
  const remote = join(root, "remote.git");
  const dir = join(root, "demo");
  git(root, "init", "-q", "--bare", "-b", "main", remote);
  mkdirSync(join(dir, "tools"), { recursive: true });
  mkdirSync(join(dir, "docs/store/release-notes"), { recursive: true });
  copyFileSync(fixture("export_presets.cfg"), join(dir, "export_presets.cfg"));
  copyFileSync(fixture("game_info.cfg"), join(dir, "game_info.cfg"));
  writeFileSync(join(dir, ".gitignore"), "build/\n");
  writeFileSync(join(dir, "tools/check.sh"), `#!/usr/bin/env bash\necho checking\n${check}\n`);
  writeFileSync(join(dir, "tools/export.sh"), EXPORT_SH);
  chmodSync(join(dir, "tools/check.sh"), 0o755);
  chmodSync(join(dir, "tools/export.sh"), 0o755);
  writeFileSync(join(dir, "docs/store/release-notes/0.2.0.es-419.txt"), "Hola.\n");
  writeFileSync(join(dir, "docs/store/release-notes/0.2.0.en-US.txt"), "Hello.\n");
  git(root, "init", "-q", "-b", "main", dir);
  git(dir, "config", "user.email", "test@example.com");
  git(dir, "config", "user.name", "Test");
  git(dir, "add", ".");
  git(dir, "commit", "-qm", "Demo 0.1.0");
  git(dir, "remote", "add", "origin", remote);
  git(dir, "push", "-q", "origin", "main");
  const key = join(root, "play.json");
  const keystore = join(root, "upload.jks");
  writeFileSync(key, "{}");
  writeFileSync(keystore, "");
  return { root, dir, remote, key, keystore };
}

// The outside world: Play, butler and gh are fakes with state; git and the game's scripts are real.
function world(game, over = {}) {
  const state = { play: { production: [1] }, uploads: [], itchVersion: "0.1.0", itchPushes: [], itchFail: false, releases: [], ...over };
  const play = {
    async status() {
      const codes = Object.values(state.play).flat();
      return { maxCode: Math.max(0, ...codes), tracks: structuredClone(state.play) };
    },
    async publish(args) {
      state.uploads.push({ ...args, aab: readFileSync(args.aabPath, "utf8").trim() });
      state.play[args.track] = [...(state.play[args.track] ?? []), args.code];
      return { notSentForReview: false };
    },
  };
  const run = async (cmd, args, opts) => {
    if (cmd === "butler") {
      if (args[0] === "status") {
        return { code: 0, stdout: `| CHANNEL | UPLOAD | BUILD | VERSION |\n| web | #1 | #2 | ${state.itchVersion} |\n`, stderr: "" };
      }
      if (args[0] === "push") {
        state.itchPushes.push(args);
        if (state.itchFail) return { code: 1, stdout: "", stderr: "itch is down" };
        state.itchVersion = args[args.indexOf("--userversion") + 1];
        return { code: 0, stdout: "", stderr: "" };
      }
    }
    if (cmd === "gh") {
      if (args[0] === "repo") return { code: 0, stdout: "", stderr: "" };
      if (args[0] === "release" && args[1] === "view") {
        return { code: state.releases.some((r) => r.includes(args[2])) ? 0 : 1, stdout: "", stderr: "release not found" };
      }
      if (args[0] === "release" && args[1] === "create") {
        state.releases.push(args);
        return { code: 0, stdout: "", stderr: "" };
      }
    }
    return realRun(cmd, args, opts);
  };
  const lines = [];
  const answers = [...(over.answers ?? ["y"])];
  let asked = 0;
  const deps = {
    play,
    run,
    ask: async () => {
      asked++;
      return answers.shift() ?? "";
    },
    password: async () => "secret",
    out: (l) => lines.push(l),
    env: {
      ...process.env,
      BUTLER: "butler",
      PLAY_SERVICE_ACCOUNT_KEY: game.key,
      GODOT_ANDROID_KEYSTORE_RELEASE_PATH: game.keystore,
      ...(over.env ?? {}),
    },
  };
  return { deps, state, text: () => lines.join("\n"), asked: () => asked };
}

const publish = (game, w, opts = {}) => release({ gameDir: game.dir, version: "0.2.0", track: "production", planOnly: false, ...opts }, w.deps);

test("--plan prints the summary and changes nothing", async () => {
  const game = makeGame();
  const w = world(game);
  const head = git(game.dir, "rev-parse", "HEAD");
  assert.equal(await publish(game, w, { planOnly: true }), 0);
  assert.match(w.text(), /0\.1\.0 \(code 1\) -> 0\.2\.0 \(code 2\)/);
  assert.equal(w.asked(), 0);
  assert.equal(git(game.dir, "rev-parse", "HEAD"), head);
  assert.equal(git(game.dir, "status", "--porcelain"), "");
  assert.equal(w.state.uploads.length, 0);
});

for (const answer of ["n", "", "yes please"]) {
  test(`answering ${JSON.stringify(answer)} changes nothing`, async () => {
    const game = makeGame();
    const w = world(game, { answers: [answer] });
    const head = git(game.dir, "rev-parse", "HEAD");
    assert.notEqual(await publish(game, w), 0);
    assert.equal(git(game.dir, "rev-parse", "HEAD"), head);
    assert.equal(git(game.dir, "status", "--porcelain"), "");
    assert.equal(w.state.uploads.length + w.state.itchPushes.length + w.state.releases.length, 0);
  });
}

test("a production release does every step", async () => {
  const game = makeGame();
  const w = world(game);
  assert.equal(await publish(game, w), 0, w.text());
  assert.equal(git(game.dir, "log", "-1", "--format=%s"), "Release 0.2.0");
  const presets = readFileSync(join(game.dir, "export_presets.cfg"), "utf8");
  assert.equal(presets.match(/version\/code=2/g).length, 2);
  assert.equal(w.state.uploads.length, 1);
  const up = w.state.uploads[0];
  assert.deepEqual([up.track, up.code, up.releaseName, up.aab], ["production", 2, "0.2.0", "aab code=2"]);
  assert.deepEqual(up.notes, { "es-419": "Hola.", "en-US": "Hello." });
  assert.deepEqual(w.state.itchPushes[0].slice(0, 3), ["push", join(game.dir, "build/web"), "churrinche-games/demo:web"]);
  assert.equal(w.state.itchVersion, "0.2.0");
  const bump = git(game.dir, "rev-parse", "HEAD");
  assert.equal(git(game.dir, "rev-parse", "v0.2.0^{commit}"), bump);
  assert.equal(git(game.dir, "cat-file", "-t", "v0.2.0"), "tag");
  assert.equal(git(game.remote, "rev-parse", "main"), bump);
  assert.equal(git(game.remote, "rev-parse", "v0.2.0^{commit}"), bump);
  const gh = w.state.releases[0];
  assert.deepEqual(gh.slice(0, 3), ["release", "create", "v0.2.0"]);
  assert.ok(gh.includes("churrinche-games/demo"));
  assert.ok(gh.includes(join(game.dir, "build/demo-web-0.2.0.zip")));
  assert.ok(existsSync(join(game.dir, "build/demo-web-0.2.0.zip")));
  const notes = gh[gh.indexOf("--notes") + 1];
  for (const part of ["Hola.", "Hello.", "https://play.google.com/store/apps/details?id=com.churrinche.demo", "https://churrinche-games.itch.io/demo"]) {
    assert.ok(notes.includes(part), part);
  }
});

test("a failed step is finished by running again", async () => {
  const game = makeGame();
  const first = world(game, { itchFail: true });
  assert.notEqual(await publish(game, first), 0);
  assert.match(first.text(), /itch is down/);
  assert.match(first.text(), /again/);
  const head = git(game.dir, "rev-parse", "HEAD");
  const second = world(game, { play: first.state.play, itchVersion: "0.1.0" });
  assert.equal(await publish(game, second), 0, second.text());
  assert.equal(git(game.dir, "rev-parse", "HEAD"), head);
  assert.equal(second.state.uploads.length, 0);
  assert.equal(second.state.itchVersion, "0.2.0");
  assert.equal(second.state.releases.length, 1);
  assert.equal(git(game.remote, "rev-parse", "v0.2.0^{commit}"), head);
});

test("a fix after Play has the version is refused", async () => {
  const game = makeGame();
  const first = world(game, { itchFail: true });
  await publish(game, first);
  writeFileSync(join(game.dir, "fix.txt"), "fix");
  git(game.dir, "add", ".");
  git(game.dir, "commit", "-qm", "Fix");
  const second = world(game, { play: first.state.play });
  assert.notEqual(await publish(game, second), 0);
  assert.match(second.text(), /v0\.2\.0 is on Google Play.*HEAD has moved/s);
  assert.equal(second.asked(), 0);
});

test("a fix before Play is picked up by the rerun", async () => {
  const game = makeGame();
  const first = world(game, { env: { FAIL_EXPORT: "1" } });
  assert.notEqual(await publish(game, first), 0);
  writeFileSync(join(game.dir, "fix.txt"), "fix");
  git(game.dir, "add", ".");
  git(game.dir, "commit", "-qm", "Fix");
  const second = world(game);
  assert.equal(await publish(game, second), 0, second.text());
  assert.equal(second.state.uploads[0].code, 2);
  assert.equal(git(game.dir, "rev-parse", "v0.2.0^{commit}"), git(game.dir, "rev-parse", "HEAD"));
  assert.equal(git(game.dir, "log", "--format=%s", "-2"), "Fix\nRelease 0.2.0");
});

test("presets bumped by hand count as a done bump", async () => {
  const game = makeGame();
  const file = join(game.dir, "export_presets.cfg");
  writeFileSync(file, readFileSync(file, "utf8").replaceAll("version/code=1", "version/code=2").replaceAll('"0.1.0"', '"0.2.0"'));
  git(game.dir, "commit", "-qam", "Bump by hand");
  const w = world(game);
  assert.equal(await publish(game, w), 0, w.text());
  assert.equal(git(game.dir, "log", "-1", "--format=%s"), "Bump by hand");
  assert.equal(w.state.uploads[0].code, 2);
});

test("the version code goes past internal builds", async () => {
  const game = makeGame();
  const w = world(game, { play: { production: [1], internal: [5, 6] } });
  assert.equal(await publish(game, w), 0, w.text());
  assert.equal(w.state.uploads[0].code, 7);
  assert.match(readFileSync(join(game.dir, "export_presets.cfg"), "utf8"), /version\/code=7/);
});

const refusals = [
  ["a dirty tree", (g) => writeFileSync(join(g.dir, "stray.txt"), "x"), /uncommitted changes/],
  ["another branch", (g) => git(g.dir, "checkout", "-qb", "other"), /on main/],
  ["missing notes", (g) => { git(g.dir, "rm", "-q", "docs/store/release-notes/0.2.0.en-US.txt"); git(g.dir, "commit", "-qm", "x"); }, /0\.2\.0\.en-US\.txt/],
  ["an existing tag", (g) => { git(g.dir, "tag", "v0.2.0"); git(g.dir, "push", "-q", "origin", "v0.2.0"); }, /v0\.2\.0 already exists/],
  ["a missing Play key", (g, w) => { w.deps.env.PLAY_SERVICE_ACCOUNT_KEY = join(g.root, "nope.json"); }, /Play service account key/],
  ["a missing keystore", (g, w) => { w.deps.env.GODOT_ANDROID_KEYSTORE_RELEASE_PATH = join(g.root, "nope.jks"); }, /upload keystore/],
];
for (const [what, setup, message] of refusals) {
  test(`refuses ${what} before asking`, async () => {
    const game = makeGame();
    const w = world(game);
    setup(game, w);
    assert.notEqual(await publish(game, w), 0);
    assert.match(w.text(), message);
    assert.equal(w.asked(), 0);
  });
}

test("refuses an older version", async () => {
  const game = makeGame();
  const w = world(game);
  assert.notEqual(await release({ gameDir: game.dir, version: "0.0.9", track: "production" }, w.deps), 0);
  assert.match(w.text(), /0\.0\.9 is not newer than 0\.1\.0/);
});

test("refuses when tools/check.sh fails", async () => {
  const game = makeGame({ check: "echo 'a test broke'; exit 1" });
  const w = world(game);
  assert.notEqual(await publish(game, w), 0);
  assert.match(w.text(), /tools\/check\.sh failed/);
  assert.match(w.text(), /a test broke/);
  assert.equal(w.asked(), 0);
});

test("an internal build leaves no trace in the repo", async () => {
  const game = makeGame();
  const before = readFileSync(join(game.dir, "export_presets.cfg"), "utf8");
  const head = git(game.dir, "rev-parse", "HEAD");
  const w = world(game, { play: { production: [1], internal: [4] } });
  assert.equal(await publish(game, w, { track: "internal" }), 0, w.text());
  const up = w.state.uploads[0];
  assert.deepEqual([up.track, up.code, up.releaseName, up.aab], ["internal", 5, "0.2.0-internal.5", "aab code=5"]);
  assert.equal(readFileSync(join(game.dir, "export_presets.cfg"), "utf8"), before);
  assert.equal(git(game.dir, "rev-parse", "HEAD"), head);
  assert.equal(git(game.dir, "status", "--porcelain"), "");
  assert.equal(git(game.dir, "tag"), "");
  assert.equal(w.state.itchPushes.length + w.state.releases.length, 0);
});

test("a failed internal build still restores the presets", async () => {
  const game = makeGame();
  const before = readFileSync(join(game.dir, "export_presets.cfg"), "utf8");
  const w = world(game, { env: { FAIL_EXPORT: "1" } });
  assert.notEqual(await publish(game, w, { track: "internal" }), 0);
  assert.equal(readFileSync(join(game.dir, "export_presets.cfg"), "utf8"), before);
  assert.equal(w.state.uploads.length, 0);
});

test("the keystore password is asked only after the yes", async () => {
  const game = makeGame();
  const w = world(game, { answers: ["n"] });
  let asked = false;
  w.deps.password = async () => { asked = true; return "secret"; };
  await publish(game, w);
  assert.equal(asked, false);
});

test("a rerun without the build record trusts HEAD", async () => {
  const game = makeGame();
  const first = world(game, { itchFail: true });
  await publish(game, first);
  execFileSync("rm", ["-rf", join(game.dir, "build")]);
  const second = world(game, { play: first.state.play });
  assert.equal(await publish(game, second), 0, second.text());
  assert.equal(second.state.uploads.length, 0);
  assert.equal(second.state.itchVersion, "0.2.0");
});
