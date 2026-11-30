#!/usr/bin/env node
// Publishes a Churrinche game: Google Play, itch.io and GitHub, after one yes.
//
//   node tools/publish/publish.mjs <game-dir> <version> [--track production|beta|alpha|internal] [--plan]
//
// See docs/superpowers/specs/2026-11-30-publish-tool-design.md and the release-game skill.
import { createInterface } from "node:readline";
import { release } from "./release.mjs";
import { playClient } from "./play.mjs";
import { run } from "./run.mjs";
import { TRACKS } from "./plan.mjs";

const USAGE = `usage: node tools/publish/publish.mjs <game-dir> <version> [--track ${TRACKS.join("|")}] [--plan]`;

function parseArgs(argv) {
  const opts = { track: "production", planOnly: false, positional: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--plan") opts.planOnly = true;
    else if (a === "--track") opts.track = argv[++i];
    else if (a.startsWith("--track=")) opts.track = a.slice(8);
    else if (a.startsWith("-")) throw new Error(`unknown option ${a}`);
    else opts.positional.push(a);
  }
  if (opts.positional.length !== 2) throw new Error("expected <game-dir> and <version>");
  return opts;
}

// One line from stdin (empty at end of input), so a yes can be typed or piped.
function ask(question) {
  process.stdout.write(question);
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin });
    let answered = false;
    rl.once("line", (line) => {
      answered = true;
      rl.close();
      resolve(line);
    });
    rl.once("close", () => answered || resolve(""));
  });
}

// The keystore password with the typing hidden; only on a terminal.
function password() {
  if (!process.stdin.isTTY) {
    return Promise.reject(new Error("set GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD (no terminal to ask on)"));
  }
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = (s) => {
      if (s.startsWith("Upload keystore password")) process.stdout.write(s);
    };
    rl.question("Upload keystore password: ", (pw) => {
      process.stdout.write("\n");
      rl.close();
      resolve(pw);
    });
  });
}

let opts;
try {
  opts = parseArgs(process.argv.slice(2));
} catch (err) {
  console.error(`publish: ${err.message}\n${USAGE}`);
  process.exit(2);
}
const [gameDir, version] = opts.positional;
const keyFile = process.env.PLAY_SERVICE_ACCOUNT_KEY || `${process.env.HOME}/keys/churrinche-play.json`;
const code = await release(
  { gameDir, version, track: opts.track, planOnly: opts.planOnly },
  { play: playClient({ keyFile }), run, ask, password, out: (line) => console.log(line), env: process.env },
);
process.exit(code);
