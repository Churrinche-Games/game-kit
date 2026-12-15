#!/usr/bin/env node
// Fills in a game's Google Play store listing, every language, after one yes.
//
//   node tools/publish/listing.mjs <game-dir> [--lang es-419,en-US] [--plan]
//
// Languages are the game's docs/store/listing.<lang>.md files: a new file adds a language. The app
// must exist in the Play Console. Only what differs from Play is sent; nothing is removed.
import { createInterface } from "node:readline";
import { basename, join, resolve } from "node:path";
import { readFileSync } from "node:fs";
import { playClient } from "./play.mjs";
import { androidPresets } from "./presets.mjs";
import { listingChanges, readListings } from "./store-listing.mjs";

const USAGE = "usage: node tools/publish/listing.mjs <game-dir> [--lang es-419,en-US] [--plan]";

function parseArgs(argv) {
  const opts = { langs: undefined, planOnly: false, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--plan") opts.planOnly = true;
    else if (a === "--lang" && argv[i + 1]) opts.langs = argv[++i].split(",");
    else if (a.startsWith("-")) throw new Error(`unknown option ${a}`);
    else opts.positional.push(a);
  }
  if (opts.positional.length !== 1) throw new Error("expected <game-dir>");
  return opts;
}

function ask(question) {
  process.stdout.write(question);
  return new Promise((done) => {
    const rl = createInterface({ input: process.stdin });
    let answered = false;
    rl.once("line", (line) => {
      answered = true;
      rl.close();
      done(line);
    });
    rl.once("close", () => answered || done(""));
  });
}

async function main() {
  let opts;
  try {
    opts = parseArgs(process.argv.slice(2));
  } catch (e) {
    console.error(`listing: ${e.message}\n${USAGE}`);
    process.exit(2);
  }
  const game = resolve(opts.positional[0]);
  const pkg = androidPresets(readFileSync(join(game, "export_presets.cfg"), "utf8"))[0]?.pkg;
  if (!pkg) throw new Error("no Android preset with a package name in export_presets.cfg");
  const play = playClient({ keyFile: process.env.PLAY_SERVICE_ACCOUNT_KEY || `${process.env.HOME}/keys/churrinche-play.json` });

  const remote = await play.listings(pkg);
  const local = readListings(game, remote.defaultLanguage, opts.langs);
  const changes = listingChanges(local, remote.listings);
  console.log(`Google Play listing of ${pkg} (default language ${remote.defaultLanguage})`);
  for (const { lang } of local) {
    const c = changes.find((x) => x.lang === lang);
    console.log(`\n  ${lang}  ${!c ? "up to date" : c.isNew ? "new language" : "changes"}`);
    if (!c) continue;
    for (const f of c.fields) {
      console.log(`    ${f}`);
      for (const line of c.text[f].split("\n")) console.log(`      | ${line}`);
    }
    for (const [type, files] of Object.entries(c.images)) {
      const had = remote.listings[lang]?.images[type]?.length ?? 0;
      console.log(`    ${type}${had ? ` (replaces ${had})` : ""}: ${files.map((f) => basename(f.file)).join(", ")}`);
    }
    if (!local.find((l) => l.lang === lang).images.phoneScreenshots) console.log("    no images of its own: Play shows the default language's");
  }
  const others = Object.keys(remote.listings).filter((l) => !local.some((x) => x.lang === l));
  if (others.length) console.log(`\n  Left alone: ${others.join(", ")}`);
  console.log("");
  if (!changes.length) return console.log("Nothing to send.");
  if (opts.planOnly) return;
  if (!/^y(es)?$/i.test((await ask("Go ahead? [y/N] ")).trim())) return console.log("Nothing sent.");
  const { notSentForReview } = await play.updateListings(pkg, changes);
  console.log(`\nSent: ${changes.map((c) => c.lang).join(", ")}.`);
  if (notSentForReview) console.log("Play didn't send it for review: do it in the Console (Publishing overview).");
}

main().catch((e) => {
  console.error(`listing: ${e.message}`);
  process.exit(1);
});
