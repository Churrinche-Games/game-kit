import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseListing, readListings, listingChanges } from "../../tools/publish/store-listing.mjs";

const MD = (title) => `# Demo: ficha\n\n## Title\n\n${title}\n\n## Short description\n\nShort.\n\n## Full description\n\nOne.\n\n• Two.\n`;
const sha = (s) => createHash("sha256").update(s).digest("hex");

// A game with two listings; es-419 has every image, en-US only its texts.
function game() {
  const dir = mkdtempSync(join(tmpdir(), "listing-"));
  const put = (path, text) => {
    mkdirSync(join(dir, path, ".."), { recursive: true });
    writeFileSync(join(dir, path), text);
  };
  put("docs/store/listing.es-419.md", MD("Hola"));
  put("docs/store/listing.en-US.md", MD("Hello"));
  put("docs/store/youtube.md", "| Listing | Video |\n|---|---|\n| es-419 | https://www.youtube.com/watch?v=abc |\n");
  put("build/store/icon-512.png", "icon");
  put("build/store/feature-es-419.png", "feature");
  for (const size of ["1080x1920", "1080x2160", "1536x2048", "1920x1080"]) {
    put(`build/store/screenshots/es-419/es-419-${size}-2-win.png`, `${size} win`);
    put(`build/store/screenshots/es-419/es-419-${size}-1-board.png`, `${size} board`);
  }
  return { dir, put };
}
const names = (files) => files.map((f) => f.file.split("/").pop());

test("parseListing reads the three texts", () => {
  assert.deepEqual(parseListing(MD("Hola")), { title: "Hola", shortDescription: "Short.", fullDescription: "One.\n\n• Two." });
});

test("parseListing refuses a missing section and texts over Play's limits", () => {
  assert.throws(() => parseListing("## Title\n\nHola\n"), /Short description/);
  assert.throws(() => parseListing(MD("x".repeat(31))), /Title has 31 characters \(30 at most\)/);
});

test("readListings finds every language, its video and its images in store order", () => {
  const { dir } = game();
  const [en, es] = readListings(dir, "es-419");
  assert.equal(en.lang, "en-US");
  assert.equal(en.text.title, "Hello");
  assert.equal(en.text.video, undefined);
  assert.deepEqual(en.images, {});
  assert.equal(es.text.video, "https://www.youtube.com/watch?v=abc");
  assert.deepEqual(names(es.images.icon), ["icon-512.png"]);
  assert.deepEqual(names(es.images.featureGraphic), ["feature-es-419.png"]);
  assert.deepEqual(names(es.images.phoneScreenshots), [
    "es-419-1080x1920-1-board.png", "es-419-1080x1920-2-win.png",
  ]);
  assert.deepEqual(names(es.images.sevenInchScreenshots), ["es-419-1080x1920-1-board.png", "es-419-1080x1920-2-win.png"]);
  assert.deepEqual(names(es.images.tenInchScreenshots), ["es-419-1536x2048-1-board.png", "es-419-1536x2048-2-win.png"]);
  assert.equal(es.images.icon[0].sha256, sha("icon"));
});

test("readListings takes only the languages asked for, and refuses one without a listing", () => {
  const { dir } = game();
  assert.deepEqual(readListings(dir, "es-419", ["en-US"]).map((l) => l.lang), ["en-US"]);
  assert.throws(() => readListings(dir, "es-419", ["pt-BR"]), /listing\.pt-BR\.md/);
});

test("readListings refuses screenshots without the language and order in their names", () => {
  const { dir, put } = game();
  put("build/store/screenshots/es-419/1080x1920-board.png", "old");
  assert.throws(() => readListings(dir, "es-419"), /1080x1920-board\.png/);
});

test("readListings refuses the default language without images, and more than 8 screenshots", () => {
  const { dir, put } = game();
  assert.throws(() => readListings(dir, "en-US"), /en-US.*tools\/store\.sh/);
  for (let i = 3; i <= 9; i++) put(`build/store/screenshots/es-419/es-419-1080x1920-${i}-x.png`, "x");
  assert.throws(() => readListings(dir, "es-419"), /phoneScreenshots.*9.*8 at most/);
});

test("listingChanges keeps only what differs from Play", () => {
  const { dir } = game();
  const local = readListings(dir, "es-419");
  const [en, es] = local;
  const hashes = (l) => Object.fromEntries(Object.entries(l.images).map(([k, v]) => [k, v.map((f) => f.sha256)]));
  const remote = {
    "es-419": { text: { ...es.text, title: "Viejo" }, images: { ...hashes(es), phoneScreenshots: hashes(es).phoneScreenshots.toReversed() } },
    "fr-FR": { text: {}, images: {} },
  };
  const changes = listingChanges(local, remote);
  assert.deepEqual(changes.map((c) => [c.lang, c.isNew, c.fields, Object.keys(c.images)]), [
    ["en-US", true, ["title", "shortDescription", "fullDescription"], []],
    ["es-419", false, ["title"], ["phoneScreenshots"]],
  ]);
  assert.equal(changes[1].text.title, "Hola");
  assert.deepEqual(listingChanges([es], { "es-419": { text: es.text, images: hashes(es) } }), []);
});

test("listingChanges keeps Play's video when the game has none written down", () => {
  const { dir } = game();
  const [en] = readListings(dir, "es-419");
  const [c] = listingChanges([en], { "en-US": { text: { title: "Old", video: "https://v" }, images: {} } });
  assert.equal(c.text.video, "https://v");
});
