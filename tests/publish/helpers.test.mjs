import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { androidPresets, setAndroidVersion } from "../../tools/publish/presets.mjs";
import { parseVersion, compareVersions } from "../../tools/publish/version.mjs";
import { readNotes, NOTES_LIMIT } from "../../tools/publish/notes.mjs";
import { readGameInfo, githubRepo } from "../../tools/publish/gameinfo.mjs";
import { butlerUserVersion } from "../../tools/publish/butler.mjs";

const fixture = (name) => readFileSync(new URL(`fixtures/${name}`, import.meta.url), "utf8");

test("androidPresets finds the Android presets only", () => {
  assert.deepEqual(androidPresets(fixture("export_presets.cfg")), [
    { name: "Android", code: 1, versionName: "0.1.0", pkg: "com.churrinche.demo" },
    { name: "Android itch", code: 1, versionName: "0.1.0", pkg: "com.churrinche.demo" },
  ]);
});

test("setAndroidVersion changes only the Android presets' version lines", () => {
  const before = fixture("export_presets.cfg");
  const after = setAndroidVersion(before, 2, "0.2.0");
  assert.deepEqual(
    androidPresets(after).map((p) => [p.code, p.versionName]),
    [[2, "0.2.0"], [2, "0.2.0"]],
  );
  const diff = before.split("\n").map((l, i) => [l, after.split("\n")[i]]).filter(([a, b]) => a !== b);
  assert.deepEqual(diff, [
    ["version/code=1", "version/code=2"],
    ['version/name="0.1.0"', 'version/name="0.2.0"'],
    ["version/code=1", "version/code=2"],
    ['version/name="0.1.0"', 'version/name="0.2.0"'],
  ]);
  assert.equal(after.split("\n").length, before.split("\n").length);
});

test("parseVersion is strict X.Y.Z", () => {
  assert.deepEqual(parseVersion("0.2.0"), [0, 2, 0]);
  assert.equal(parseVersion("0.2"), null);
  assert.equal(parseVersion("v0.2.0"), null);
  assert.equal(parseVersion("0.2.0-rc.1"), null);
  assert.equal(parseVersion("01.2.0"), null);
});

test("compareVersions compares numerically", () => {
  assert.equal(compareVersions("0.10.0", "0.9.9"), 1);
  assert.equal(compareVersions("0.1.0", "0.1.0"), 0);
  assert.equal(compareVersions("0.1.0", "1.0.0"), -1);
});

function gameWithNotes(files) {
  const dir = mkdtempSync(join(tmpdir(), "notes-"));
  mkdirSync(join(dir, "docs/store/release-notes"), { recursive: true });
  for (const [name, text] of Object.entries(files)) writeFileSync(join(dir, "docs/store/release-notes", name), text);
  return dir;
}

test("readNotes reads both languages, trimmed", () => {
  const dir = gameWithNotes({ "0.2.0.es-419.txt": "  Hola.\n", "0.2.0.en-US.txt": "Hello.\n" });
  assert.deepEqual(readNotes(dir, "0.2.0", { required: true }), {
    notes: { "es-419": "Hola.", "en-US": "Hello." },
    errors: [],
  });
});

test("readNotes reports missing, empty and too long notes when required", () => {
  const dir = gameWithNotes({ "0.2.0.es-419.txt": "x".repeat(NOTES_LIMIT + 1), "0.2.0.en-US.txt": " \n" });
  const { errors } = readNotes(dir, "0.2.0", { required: true });
  assert.equal(errors.length, 2);
  assert.match(errors[0], /0\.2\.0\.es-419\.txt.*501\/500/);
  assert.match(errors[1], /0\.2\.0\.en-US\.txt.*empty/);
  const missing = readNotes(gameWithNotes({}), "0.2.0", { required: true });
  assert.match(missing.errors[0], /docs\/store\/release-notes\/0\.2\.0\.es-419\.txt/);
});

test("readNotes allows missing notes when not required", () => {
  assert.deepEqual(readNotes(gameWithNotes({}), "0.2.0", { required: false }), { notes: {}, errors: [] });
});

test("readGameInfo and githubRepo", () => {
  const info = readGameInfo(fixture("game_info.cfg"));
  assert.deepEqual(info, { name: "Demo", repoUrl: "https://github.com/churrinche-games/demo" });
  assert.equal(githubRepo("https://github.com/churrinche-games/bichoku"), "churrinche-games/bichoku");
  assert.equal(githubRepo("https://github.com/churrinche-games/bichoku.git/"), "churrinche-games/bichoku");
});

const STATUS = `+---------+----------+---------+---------+
| CHANNEL |  UPLOAD  |  BUILD  | VERSION |
+---------+----------+---------+---------+
| web     | #1234567 | √ #8910 | 0.1.0   |
| android | #1234568 | √ #8911 |         |
+---------+----------+---------+---------+
`;

test("butlerUserVersion reads a channel's version", () => {
  assert.equal(butlerUserVersion(STATUS, "web"), "0.1.0");
  assert.equal(butlerUserVersion(STATUS, "android"), null);
  assert.equal(butlerUserVersion(STATUS, "mac"), null);
  assert.equal(butlerUserVersion("No channel found\n", "web"), null);
});
