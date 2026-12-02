#!/usr/bin/env node
// Uploads a game's gameplay clips to the studio's YouTube channel, after one yes.
//
//   node tools/publish/youtube-upload.mjs <game-dir> [--lang es-419,en-US] [--privacy unlisted] [--plan]
//
// Each language needs build/store/clip-<lang>.mp4 (tools/clip.sh) and docs/store/clip.<lang>.txt
// (the title, a blank line, the description). Sign in once first with youtube-auth.mjs.
// Until Google's API audit passes, YouTube makes every upload private, whatever is asked.
import { createInterface } from "node:readline";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { statSync } from "node:fs";
import { clipJobs, videoResource, youtubeClient, PRIVACY } from "./youtube.mjs";

const USAGE = `usage: node tools/publish/youtube-upload.mjs <game-dir> [--lang es-419,en-US] [--privacy ${PRIVACY.join("|")}] [--plan]`;

function parseArgs(argv) {
  const opts = { langs: ["es-419", "en-US"], privacy: "unlisted", planOnly: false, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--plan") opts.planOnly = true;
    else if (a === "--lang") opts.langs = argv[++i].split(",");
    else if (a === "--privacy") opts.privacy = argv[++i];
    else if (a.startsWith("-")) throw new Error(`unknown option ${a}`);
    else opts.positional.push(a);
  }
  if (opts.positional.length !== 1) throw new Error("expected <game-dir>");
  if (!PRIVACY.includes(opts.privacy)) throw new Error(`--privacy must be one of ${PRIVACY.join(", ")}`);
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
    console.error(`youtube-upload: ${e.message}\n${USAGE}`);
    process.exit(2);
  }
  const game = resolve(opts.positional[0]);
  const jobs = clipJobs(game, opts.langs);
  const yt = youtubeClient({
    clientFile: process.env.YOUTUBE_CLIENT_FILE ?? join(homedir(), "keys", "churrinche-youtube-client.json"),
    tokenFile: process.env.YOUTUBE_TOKEN_FILE ?? join(homedir(), "keys", "churrinche-youtube-token.json"),
  });
  const channel = await yt.channel();

  console.log(`Upload ${jobs.length} clip(s) from ${game}\n`);
  console.log(`  Channel   ${channel.title} (${channel.id})`);
  console.log(`  Privacy   ${opts.privacy} (private until the API audit passes)`);
  for (const j of jobs) {
    console.log(`\n  ${j.lang}  ${j.file} (${(statSync(j.file).size / 1e6).toFixed(1)} MB)`);
    console.log(`    ${j.text.title}`);
    for (const line of j.text.description.split("\n")) console.log(`    | ${line}`);
  }
  console.log("");
  if (opts.planOnly) return;
  if (!/^y(es)?$/i.test((await ask("Go ahead? [y/N] ")).trim())) {
    console.log("Nothing uploaded.");
    return;
  }

  for (const j of jobs) {
    const video = await yt.upload(j.file, videoResource(j.text, j.lang, opts.privacy));
    const note = video.privacy !== opts.privacy ? `  (YouTube made it ${video.privacy})` : "";
    console.log(`${j.lang}  ${video.url}${note}`);
  }
}

main().catch((e) => {
  console.error(`youtube-upload: ${e.message}`);
  process.exit(1);
});
