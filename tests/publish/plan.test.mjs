import { test } from "node:test";
import assert from "node:assert/strict";
import { stepsFor, summary, testingName } from "../../tools/publish/plan.mjs";

const facts = (over = {}) => ({
  game: { dir: "/src/demo", slug: "demo", name: "Demo", pkg: "com.churrinche.demo", repo: "churrinche-games/demo" },
  version: "0.2.0",
  track: "production",
  current: { code: 1, versionName: "0.1.0", presetNames: ["Android", "Android itch"] },
  code: 2,
  notes: { "es-419": "Hola.", "en-US": "Hello." },
  commitsToPush: ["a1b2c3d Add Ko-fi"],
  done: { bump: false, play: false, itch: false, tag: false, push: false, release: false },
  ...over,
});

test("production has seven steps", () => {
  assert.deepEqual(stepsFor(facts()).map((s) => [s.id, s.done]), [
    ["bump", false], ["build", false], ["play", false], ["itch", false], ["tag", false], ["push", false], ["release", false],
  ]);
});

test("build is done only when everything that needs it is", () => {
  const some = facts({ done: { bump: true, play: true, itch: true, tag: false, push: false, release: false } });
  assert.equal(stepsFor(some).find((s) => s.id === "build").done, false);
  const all = facts({ done: { bump: true, play: true, itch: true, tag: true, push: false, release: true } });
  assert.equal(stepsFor(all).find((s) => s.id === "build").done, true);
});

test("a testing track only builds and uploads", () => {
  assert.deepEqual(stepsFor(facts({ track: "internal" })).map((s) => [s.id, s.done]), [["build", false], ["play", false]]);
  assert.equal(testingName("0.2.0", "internal", 7), "0.2.0-internal.7");
});

test("the production summary shows everything Juan checks", () => {
  const text = summary(facts({ done: { bump: true, play: true, itch: false, tag: false, push: false, release: false } }));
  for (const part of [
    "Publish Demo 0.2.0 (code 2), from /src/demo",
    "0.1.0 (code 1) -> 0.2.0 (code 2), in presets: Android, Android itch",
    "com.churrinche.demo, track: production",
    "churrinche-games/demo:web, user version 0.2.0",
    "churrinche-games/demo: push main and tag v0.2.0, Release v0.2.0 + demo-web-0.2.0.zip",
    "a1b2c3d Add Ko-fi",
    "Release notes (es-419, 5/500)",
    "Hola.",
    "Release notes (en-US, 6/500)",
    "Already done: 1 bump and commit, 3 Google Play",
  ]) assert.ok(text.includes(part), `missing: ${part}\n${text}`);
});

test("the testing summary has no itch.io or GitHub", () => {
  const text = summary(facts({ track: "internal", code: 7, notes: {} }));
  assert.ok(text.includes("0.2.0-internal.7 (code 7)"), text);
  assert.ok(text.includes("track: internal"), text);
  assert.ok(text.includes("not committed"), text);
  assert.ok(!text.includes("itch.io"), text);
  assert.ok(!text.includes("GitHub"), text);
  assert.ok(text.includes("Release notes: none"), text);
});
