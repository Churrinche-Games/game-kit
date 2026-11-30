// The release: gather and check (read-only), show the summary, ask, then run the steps.
// Everything outside the game repo's files comes in through deps, so it can be tested.
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import { androidPresets, setAndroidVersion } from "./presets.mjs";
import { parseVersion, compareVersions } from "./version.mjs";
import { readNotes } from "./notes.mjs";
import { readGameInfo, githubRepo } from "./gameinfo.mjs";
import { butlerUserVersion } from "./butler.mjs";
import { TRACKS, stepsFor, summary, itchTarget, itchPage, playPage, webZipName, testingName } from "./plan.mjs";

class Stop extends Error {}

const tail = (r, n = 30) => `${r.stdout}${r.stderr}`.trimEnd().split("\n").slice(-n).join("\n");

export async function release({ gameDir, version, track = "production", planOnly = false }, deps) {
  const { out } = deps;
  try {
    const ctx = await gather({ gameDir: resolve(gameDir), version, track }, deps);
    out(summary(ctx.facts));
    if (planOnly) return 0;
    const answer = (await deps.ask("\nGo ahead? [y/N] ")).trim().toLowerCase();
    if (answer !== "y" && answer !== "yes") {
      out("Nothing done.");
      return 1;
    }
    await (track === "production" ? productionSteps : testingSteps)(ctx, deps);
    return 0;
  } catch (err) {
    if (!(err instanceof Stop)) out(`publish: ${err.stack ?? err}`);
    else out(err.message);
    return 1;
  }
}

function paths(env) {
  const home = homedir();
  return {
    key: env.PLAY_SERVICE_ACCOUNT_KEY || join(home, "keys/churrinche-play.json"),
    keystore: env.GODOT_ANDROID_KEYSTORE_RELEASE_PATH || join(home, "keys/churrinche-upload.jks"),
    keystoreUser: env.GODOT_ANDROID_KEYSTORE_RELEASE_USER || "churrinche-upload",
    butler: env.BUTLER || join(home, ".local/bin/butler"),
  };
}

async function gather({ gameDir, version, track }, deps) {
  const { run, env } = deps;
  const production = track === "production";
  const problems = [];
  const stop = (msg) => {
    throw new Stop(`publish: ${msg}`);
  };
  const git = async (...args) => {
    const r = await run("git", args, { cwd: gameDir, env });
    return { ...r, stdout: r.stdout.trim() };
  };

  if (!TRACKS.includes(track)) stop(`unknown track ${track} (${TRACKS.join(", ")})`);
  if (!parseVersion(version)) stop(`the version must be X.Y.Z, got ${version}`);
  if (!existsSync(join(gameDir, "export_presets.cfg"))) stop(`${gameDir} is not a game repo (no export_presets.cfg)`);

  // The repo.
  const branch = (await git("rev-parse", "--abbrev-ref", "HEAD")).stdout;
  if (production && branch !== "main") stop(`releases are made on main; the repo is on ${branch}`);
  if ((await git("status", "--porcelain")).stdout) stop("the repo has uncommitted changes; commit or stash them first");
  if (!existsSync(join(gameDir, "tools/export.sh"))) stop("the game has no tools/export.sh (the build contract)");

  // The presets and the game.
  const presetsText = readFileSync(join(gameDir, "export_presets.cfg"), "utf8");
  const presets = androidPresets(presetsText);
  if (!presets.length) stop("export_presets.cfg has no Android preset");
  const [first] = presets;
  if (presets.some((p) => p.code !== first.code || p.versionName !== first.versionName || p.pkg !== first.pkg)) {
    stop(`the Android presets disagree on version or package: ${presets.map((p) => `${p.name} ${p.versionName} (${p.code}) ${p.pkg}`).join("; ")}`);
  }
  const info = readGameInfo(readFileSync(join(gameDir, "game_info.cfg"), "utf8"));
  const slug = basename(gameDir);
  const game = { dir: gameDir, slug, name: info.name ?? slug, pkg: first.pkg, repo: production ? githubRepo(info.repoUrl) : null };
  const current = { code: first.code, versionName: first.versionName, presetNames: presets.map((p) => p.name) };

  const bumped = current.versionName === version;
  if (production && !bumped && compareVersions(version, current.versionName) <= 0) {
    stop(`${version} is not newer than ${current.versionName}`);
  }
  const { notes, errors } = readNotes(gameDir, version, { required: production });
  problems.push(...errors);

  const p = paths(env);
  if (!existsSync(p.key)) problems.push(`no Play service account key at ${p.key} (set PLAY_SERVICE_ACCOUNT_KEY; see the one-time setup)`);
  if (!existsSync(p.keystore)) problems.push(`no upload keystore at ${p.keystore} (set GODOT_ANDROID_KEYSTORE_RELEASE_PATH)`);

  if (production) {
    if ((await git("fetch", "-q", "origin")).code !== 0) problems.push("git fetch origin failed");
    const tagLocal = (await git("rev-parse", "-q", "--verify", `refs/tags/v${version}^{commit}`)).stdout;
    const tagRemote = (await git("ls-remote", "--tags", "origin", `refs/tags/v${version}`)).stdout;
    if ((tagLocal || tagRemote) && !bumped) problems.push(`the tag v${version} already exists`);
  }
  if (problems.length) stop(`can't publish yet:\n${problems.map((x) => `  - ${x}`).join("\n")}`);

  // Checks that take a while or reach the network, once the quick ones pass.
  deps.out("Running tools/check.sh ...");
  const check = await run("bash", ["tools/check.sh"], { cwd: gameDir, env });
  if (check.code !== 0) stop(`tools/check.sh failed:\n${tail(check)}`);

  const playStatus = await deps.play.status(game.pkg);
  const ctx = { game, version, track, presetsText, paths: p, notes, playStatus };

  if (!production) {
    const code = Math.max(playStatus.maxCode, current.code) + 1;
    ctx.code = code;
    ctx.facts = { game, version, track, current, code, notes, commitsToPush: [], done: {} };
    return ctx;
  }

  // Production: what's already done, for resuming.
  const prodCodes = playStatus.tracks.production ?? [];
  const bumpDone = bumped && (current.code > playStatus.maxCode || prodCodes.includes(current.code));
  const code = bumpDone ? current.code : Math.max(playStatus.maxCode, current.code) + 1;
  const playDone = bumpDone && prodCodes.includes(code);

  const recordFile = join(gameDir, `build/release-${version}.json`);
  const record = existsSync(recordFile) ? JSON.parse(readFileSync(recordFile, "utf8")) : null;
  const head = (await git("rev-parse", "HEAD")).stdout;
  const tagCommit = (await git("rev-parse", "-q", "--verify", `refs/tags/v${version}^{commit}`)).stdout;
  let builtCommit = null;
  if (playDone) {
    builtCommit = record?.commit || tagCommit || head;
    if (builtCommit !== head) {
      stop(`v${version} is on Google Play, built from ${builtCommit.slice(0, 7)}, but HEAD has moved (${head.slice(0, 7)}). Release a new version instead.`);
    }
  }

  const butler = await run(p.butler, ["status", itchTarget(slug)], { cwd: gameDir, env });
  if (butler.code !== 0) problems.push(`butler status failed (run butler login?):\n${tail(butler, 5)}`);
  const itchDone = butlerUserVersion(butler.stdout, "web") === version;

  const ghRepo = await run("gh", ["repo", "view", game.repo, "--json", "name"], { cwd: gameDir, env });
  if (ghRepo.code !== 0) problems.push(`gh can't see ${game.repo} (gh auth login?):\n${tail(ghRepo, 5)}`);
  const releaseDone = (await run("gh", ["release", "view", `v${version}`, "--repo", game.repo], { cwd: gameDir, env })).code === 0;
  if (problems.length) stop(`can't publish yet:\n${problems.map((x) => `  - ${x}`).join("\n")}`);

  const tagDone = Boolean(tagCommit);
  const remoteTag = (await git("ls-remote", "--tags", "origin", `refs/tags/v${version}`)).stdout;
  const ahead = (await git("log", "origin/main..HEAD", "--format=%h %s")).stdout;
  const pushDone = Boolean(remoteTag) && !ahead;

  Object.assign(ctx, { code, recordFile, builtCommit });
  ctx.facts = {
    game,
    version,
    track,
    current,
    code,
    notes,
    commitsToPush: ahead ? ahead.split("\n") : [],
    done: { bump: bumpDone, play: playDone, itch: itchDone, tag: tagDone, push: pushDone, release: releaseDone },
  };
  return ctx;
}

async function keystoreEnv(ctx, deps) {
  const password = deps.env.GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD || (await deps.password());
  return {
    ...deps.env,
    GODOT_ANDROID_KEYSTORE_RELEASE_PATH: ctx.paths.keystore,
    GODOT_ANDROID_KEYSTORE_RELEASE_USER: ctx.paths.keystoreUser,
    GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD: password,
  };
}

async function exportBuild(ctx, deps, mode, env) {
  const r = await deps.run("bash", ["tools/export.sh", mode], { cwd: ctx.game.dir, env });
  if (r.code !== 0) throw new Error(`tools/export.sh ${mode} failed:\n${tail(r)}`);
}

const aabPath = (ctx) => join(ctx.game.dir, `build/android/${ctx.game.slug}.aab`);

async function testingSteps(ctx, deps) {
  const { out } = deps;
  const name = testingName(ctx.version, ctx.track, ctx.code);
  const file = join(ctx.game.dir, "export_presets.cfg");
  const env = await keystoreEnv(ctx, deps);
  out(`1 build ${name} (code ${ctx.code})`);
  writeFileSync(file, setAndroidVersion(ctx.presetsText, ctx.code, name));
  try {
    await exportBuild(ctx, deps, "aab-release", env);
  } catch (err) {
    out(err.message);
    throw new Stop("publish: the build failed; nothing was uploaded.");
  } finally {
    writeFileSync(file, ctx.presetsText);
  }
  out(`2 Google Play, track ${ctx.track}`);
  const r = await deps.play.publish({ pkg: ctx.game.pkg, aabPath: aabPath(ctx), track: ctx.track, code: ctx.code, releaseName: name, notes: ctx.notes });
  out(`Done: ${name} is on Play's ${ctx.track} track.`);
  if (r.notSentForReview) out('Play did not send it for review: press "Send for review" in the Play Console.');
}

async function productionSteps(ctx, deps) {
  const { out, run } = deps;
  const { game, version, code } = ctx;
  const steps = stepsFor(ctx.facts);
  const done = Object.fromEntries(steps.map((s) => [s.id, s.done]));
  const git = async (...args) => {
    const r = await run("git", args, { cwd: game.dir, env: deps.env });
    if (r.code !== 0) throw new Error(`git ${args.join(" ")} failed:\n${tail(r)}`);
    return r.stdout.trim();
  };
  const zip = join(game.dir, "build", webZipName(game.slug, version));
  let notSentForReview = false;

  const actions = {
    async bump() {
      writeFileSync(join(game.dir, "export_presets.cfg"), setAndroidVersion(ctx.presetsText, code, version));
      await git("commit", "-qam", `Release ${version}`);
    },
    async build() {
      const env = await keystoreEnv(ctx, deps);
      if (!done.play) {
        await exportBuild(ctx, deps, "aab-release", env);
        mkdirSync(join(game.dir, "build"), { recursive: true });
        writeFileSync(ctx.recordFile, JSON.stringify({ commit: await git("rev-parse", "HEAD"), code }) + "\n");
      }
      await exportBuild(ctx, deps, "web", env);
      copyFileSync(join(game.dir, `build/${game.slug}-web.zip`), zip);
    },
    async play() {
      const r = await deps.play.publish({ pkg: game.pkg, aabPath: aabPath(ctx), track: "production", code, releaseName: version, notes: ctx.notes });
      notSentForReview = r.notSentForReview;
    },
    async itch() {
      const r = await run(ctx.paths.butler, ["push", join(game.dir, "build/web"), itchTarget(game.slug), "--userversion", version], { cwd: game.dir, env: deps.env });
      if (r.code !== 0) throw new Error(`butler push failed:\n${tail(r)}`);
    },
    async tag() {
      const record = existsSync(ctx.recordFile) ? JSON.parse(readFileSync(ctx.recordFile, "utf8")) : null;
      await git("tag", "-a", `v${version}`, "-m", `${game.name} ${version}`, record?.commit ?? (await git("rev-parse", "HEAD")));
    },
    async push() {
      await git("push", "-q", "origin", "main");
      await git("push", "-q", "origin", `v${version}`);
    },
    async release() {
      if (!existsSync(zip)) {
        await exportBuild(ctx, deps, "web", deps.env);
        copyFileSync(join(game.dir, `build/${game.slug}-web.zip`), zip);
      }
      const body = [
        "**Español**", "", ctx.notes["es-419"], "",
        "**English**", "", ctx.notes["en-US"], "",
        `Google Play: ${playPage(game.pkg)}`,
        `itch.io: ${itchPage(game.slug)}`,
      ].join("\n");
      const r = await run("gh", ["release", "create", `v${version}`, "--repo", game.repo, "--verify-tag", "--title", `${game.name} ${version}`, "--notes", body, zip], { cwd: game.dir, env: deps.env });
      if (r.code !== 0) throw new Error(`gh release create failed:\n${tail(r)}`);
    },
  };

  for (const [i, step] of steps.entries()) {
    if (step.done) {
      out(`${i + 1} ${step.label}: already done`);
      continue;
    }
    out(`${i + 1} ${step.label}`);
    try {
      await actions[step.id]();
    } catch (err) {
      out(err.message);
      throw new Stop(`publish: stopped at "${step.label}". Fix it and run the same command again to continue.`);
    }
  }
  out(`\nDone: ${game.name} ${version} (code ${code}).`);
  out(`  Google Play  ${playPage(game.pkg)} (live after Google's review)`);
  out(`  itch.io      ${itchPage(game.slug)}`);
  out(`  GitHub       https://github.com/${game.repo}/releases/tag/v${version}`);
  if (notSentForReview) out('  Play did not send it for review: press "Send for review" in the Play Console.');
}
