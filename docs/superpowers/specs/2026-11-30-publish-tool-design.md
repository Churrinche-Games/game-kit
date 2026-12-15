# Publishing tool: design

Status: approved by Juan (2026-11-30); built in kit v0.6.0.

## Intent

Releasing a game update today is a list of manual steps (Bichoku's `docs/release-checklist.md`): bump the version in the Android presets, export a signed bundle with the upload key, upload it in the Play Console with notes in two languages, export the web build, push it with butler, tag, push. Each step is easy to get wrong (a forgotten `version/code`, a debug-signed bundle, a missed language), and every new game multiplies them.

The publishing tool is **one command that takes a game from "ready" to "released"** on Google Play, itch.io and GitHub, after showing Juan everything it will do and getting his yes.

## Goals

- One command per release: `node ~/src/game-kit/tools/publish/publish.mjs ~/src/<game> <version>`.
- Before anything changes, a full summary of what will happen, and a yes/no from Juan.
- Every step safe to rerun: a release that fails halfway is finished by running the same command again.
- Works for every Churrinche game, not just Bichoku; nothing game-specific in the tool.
- Any number of internal test builds on Play without spending production version names.
- A `release-game` skill, so a Claude session in any game repo knows how to release with the tool.

## Non-goals

- Content rating, Data safety and the other forms: still done in the Console. (Store listings were here too until 2026-12-15; now `tools/publish/listing.mjs`.)
- A game's **first** Play upload: Play requires the app to be created and the first bundle uploaded by hand in the Console. The tool handles every update after that.
- The itch.io APK (Android players on itch.io go to Google Play; decided in Bichoku's checklist).
- Staged rollouts, promoting a build between tracks, Play's managed publishing.
- CI: the tool runs on Juan's Mac, with his keys.

## Anti-goals

- Anything changing (a file, a commit, an upload, a push) before Juan's yes.
- A secret (keystore password, Play key) written to disk by the tool, printed, or entering a repo.
- Donation links or wording in the Play build (the existing `itch` feature rule; the tool must keep building Play from the Play preset).
- A half-finished release with no way forward but manual cleanup.

## Decided with Juan

- **2026-11-28 Scope: the whole release**: version bump, signed build, both stores, tag (not only uploading builds made by hand).
- **2026-11-29 Play track: production by default**, `--track internal|alpha|beta` to send it to a testing track instead. No staged rollout.
- **2026-11-30 GitHub too**: tag, push `main` and the tag, and create a GitHub Release.
- **2026-11-30 Consent: a full summary, then one yes/no** before anything starts. Running the command and saying yes counts as Juan's OK to push that game's `main` and tag (the "push only when asked" rule is satisfied by that yes, for that release only).
- **2026-11-30 Approach: a Node script in the kit, run from the kit** (see Approaches).
- **2026-11-30 Testing tracks are for throwaway builds**: `--track internal|alpha|beta` only builds and uploads to Play, with a version name like `0.2.0-internal.7`, and leaves no trace in the repo (no commit, tag, itch.io or GitHub Release), so there can be any number of them without touching the production versions. Production builds fresh; nothing is promoted between tracks.
- **2026-11-30 A `release-game` skill** for Claude, shipped with the kit like `new-game`.

## Approaches

| | Approach | Trade-off | |
|---|---|---|---|
| A | Node script in `game-kit/tools/publish/`, run from the kit against a game's path (like `sync-kit.sh` and `new-game.sh`) | Built-in Node only (`fetch`, `crypto`, `child_process`); a fix reaches every game at once; a game repo can't publish itself (it doesn't need to: the keys are Juan's) | **Chosen** |
| B | The same script inside `addons/churrinche_kit/publish/`, each game calling it via `tools/publish.sh` | Pinned per game, but every fix needs a kit tag and a sync into each game before it can be used | |
| C | Bash, like the other tools | Play's API needs a signed JWT and JSON handling: curl + openssl + jq, fragile and hard to test | |

## How it works

### Command

```sh
node ~/src/game-kit/tools/publish/publish.mjs <game-dir> <version> [--track production|beta|alpha|internal] [--plan]
```

- `<version>`: the new `version/name`, semver `X.Y.Z`, greater than the current one (or equal, on a resumed run).
- The `version/code` is always **one more than the highest code Play has on any track** (and than the presets' code), because Play requires every upload to have a new, higher code. Codes are never shown to players, so internal builds spending them costs nothing.
- `--plan`: print the summary and exit without asking (how the skill shows Juan the summary, and a way to check the setup).

### Testing tracks (`--track internal|alpha|beta`)

A short path, for trying a build on a phone through Play before a release:

- Checks: clean tree (any branch), `tools/check.sh`, the build contract, the Play key and the keystore. Release notes are used if the files for `<version>` exist; they're optional on testing tracks.
- Summary and yes/no as below, listing only these steps.
- Steps: set the presets to the next code and the name `<version>-<track>.<code>` (e.g. `0.2.0-internal.7`) **only for the build**, run `tools/export.sh aab-release`, then restore `export_presets.cfg` exactly (also when the build fails); upload to that track with `status: completed`. No commit, tag, push, itch.io or GitHub Release.
- No resuming: a failed run is simply run again, taking the next code.

Everything below describes the production release (the default).

### Phase 1: gather and check (read-only)

Everything is read and verified before the summary; any failure stops with a clear message and nothing changed.

- The game repo is on `main` with a clean tree. Commits ahead of `origin/main` are allowed and listed in the summary (they will be pushed).
- `tools/check.sh` in the game passes.
- `tools/export.sh` exists in the game (the build contract below).
- `<version>` is valid and newer than the presets' `version/name`; the tag `v<version>` does not exist locally or on GitHub, **unless** this is a resumed run (below). Presets already at `<version>` (bumped by hand, or by an earlier run) count as a resumed bump, not an error. (Builder's call.)
- Release notes exist: `docs/store/release-notes/<version>.es-419.txt` and `<version>.en-US.txt`, each non-empty and at most 500 characters (Play's limit).
- Every Android preset in `export_presets.cfg` (Bichoku has two: `Android` and `Android itch`) has the same `version/code`, `version/name` and `package/unique_name`.
- Credentials and tools are in place, without using them yet:
  - the Play service account key file exists (default `~/keys/churrinche-play.json`, override with `PLAY_SERVICE_ACCOUNT_KEY`), and a token can be obtained and the app's edits read (this proves the key and its Console permission);
  - the upload keystore exists (`GODOT_ANDROID_KEYSTORE_RELEASE_PATH`, default `~/keys/churrinche-upload.jks`; user default `churrinche-upload`);
  - butler is logged in (`butler status` on the game's itch target succeeds);
  - `gh` is authenticated and can see the repo.
- What's already done for this version (for resuming): Play's bundles and track (is the version code there?), itch's current user version on the channel, the local and remote tag, the GitHub Release.

### Phase 2: the summary and the yes/no

One screen, everything Juan needs to check, for example:

```
Publish Bichoku 0.2.0 (code 2), from ~/src/bichoku

  Version   0.1.0 (code 1) -> 0.2.0 (code 2), in presets: Android, Android itch
  Play      com.churrinche.bichoku, track: production (Google reviews it, then all players get it)
  itch.io   churrinche-games/bichoku:web, user version 0.2.0
  GitHub    Churrinche-Games/bichoku: push main (5 commits) and tag v0.2.0, Release v0.2.0 + bichoku-web-0.2.0.zip

  Commits to push:
    a1b2c3d Add Ko-fi to the support links
    ...
    (the version bump commit)

  Release notes (es-419, 143/500):
    ...
  Release notes (en-US, 131/500):
    ...

  Steps: 1 bump and commit  2 build (signed bundle, web)  3 Play  4 itch.io  5 tag  6 push  7 GitHub Release
  Already done (resumed run): 1, 3

Go ahead? [y/N]
```

Anything but `y`/`yes` exits and changes nothing. The keystore password is asked after the yes (hidden input) if `GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD` isn't set; it is passed to Godot only through the child process's environment.

### Phase 3: the steps, in order

Each step first checks whether it's already done and skips it if so.

**Fixing something halfway (builder's call):** until the Play upload succeeds, a rerun accepts commits after the bump commit (a fix), builds from `HEAD`, and the tag goes on that commit. Once Play has the version, it's fixed: the build step records the commit it built in `build/release-<version>.json` (under `build/`, ignored by git), the tag goes on that commit, and a rerun refuses if `HEAD` differs from it. A fix then means a new version.

1. **Bump and commit.** Set `version/code` and `version/name` in every Android preset; commit `Release <version>` in the game repo (with the repo's configured identity, never AI attribution). Done if the presets already hold the new version name.
2. **Build.** `tools/export.sh aab-release` and `tools/export.sh web` in the game, from `HEAD` with a clean tree. Skipped only if steps 3, 4 and 7 are all done.
3. **Google Play.** Through the Android Publisher API v3: create an edit, upload the bundle, set the track's release (`versionCodes: [code]`, `status: completed`, release name `<version>`, `releaseNotes` for `es-419` and `en-US`), commit the edit. Done if the track already has a release with that version code. If Play refuses the commit because the app has Console changes not yet sent for review, commit again with `changesNotSentForReview=true` and tell Juan, in the final report, to press "Send for review" in the Console. (Builder's call.)
4. **itch.io.** `butler push build/web <user>/<slug>:web --userversion <version>`. Done if `butler status` shows that user version on the channel.
5. **Tag.** Annotated tag `v<version>` on the bump commit. Done if it exists there.
6. **Push.** `git push origin main` and `git push origin v<version>` (tags pushed explicitly). Done if the remote has both.
7. **GitHub Release.** `gh release create v<version>` with both languages' notes and links to the Play and itch.io pages, attaching the web zip as `<slug>-web-<version>.zip`. Done if the Release exists.

The tool ends with a short report: each step done or skipped, the store and Release links, and what's next (Play's review).

### Where a game's facts come from

Nothing is configured per game in the kit. From the game's repo:

- Package name: the Android presets' `package/unique_name`.
- Display name: `game_info.cfg` `[game] name`.
- GitHub repo: `game_info.cfg` `[game] repo_url`.
- itch.io target: `churrinche-games/<slug>:web`, where the slug is the game directory's name; the page is `https://churrinche-games.itch.io/<slug>`. (Builder's call: a convention, since every game follows it; an optional override can come later if a game ever differs.)

### The build contract

The tool calls the game's `tools/export.sh` with two modes, like Bichoku's today:

- `aab-release` writes `build/android/<slug>.aab`, release-signed from the `GODOT_ANDROID_KEYSTORE_RELEASE_*` variables.
- `web` writes `build/web/` (and `build/<slug>-web.zip`).

The game template has no `export.sh` yet, and its Android preset exports an APK without Gradle. So the template gets a general `tools/export.sh` (Bichoku's, with `{{SLUG}}`, without the itch APK mode) and its Android preset moves to the Gradle AAB setup Bichoku uses, so a new game can publish from day one. That reaches games through the next kit tag, as usual.

### One-time setup (Juan)

The tool's checks name whatever is missing. The steps, to go in the docs:

1. Google Cloud: a project with the Google Play Android Developer API enabled; a service account; a JSON key saved as `~/keys/churrinche-play.json` (never in a repo; backed up with the upload key).
2. Play Console → Users and permissions: invite the service account's email with permission to release to production and testing tracks, for all apps.
3. `butler login`.

## Skill

`.claude/skills/release-game/SKILL.md`, added to `OWN-SKILLS.txt`, so it reaches every game with the next kit tag (and gets the kit's own skill conventions; see `new-game`). It tells Claude, in a game repo:

- when to use it (Juan asks to release, publish or ship an update, or a test build to Play);
- check the release notes files exist (draft them with Juan in rioplatense Spanish and English if not);
- run the tool with `--plan` and show Juan the summary; wait for his yes in the chat;
- the keystore password through a secret prompt with file delivery, passed through the environment, the file deleted right after (the studio rule);
- then run the tool with the yes given on stdin, and report the links and what's left (Play's review, "Send for review" if the tool asked);
- the one-time setup if the tool reports something missing;
- a new game's first Play upload is manual (point at the game's release checklist).

Releasing the skill means a kit tag (with the template's `export.sh`), synced into Bichoku.

## Code and tests

- `tools/publish/publish.mjs` (entry: argument parsing, the phases) and small modules beside it: presets (read and bump `export_presets.cfg`), notes, the Play client (JWT signing with `node:crypto`, the edit calls via `fetch`), and thin wrappers around butler, git and `gh`.
- Built-in Node only, no `package.json`; Node 26 (the script fails early with a clear message on older Node, since plain `node` may be 18).
- **TDD.** Tests in `tests/publish/*.test.mjs` with `node --test`, run by `tests/tools/test_node.sh` (so `tools/check.sh` covers them). The pure parts (preset parsing and bumping, version rules, notes checks, the summary text, the "what's done" decisions) are tested directly; the Play client against a fake `fetch`, and the external commands through an injected runner. Nothing in the tests touches the network, the real keys or a real repo's remote (a temporary git repo with a local bare remote where needed).
- No real release is made while building it; the first real run is Bichoku's next update, with Juan.

## Docs to update

- The kit's `CLAUDE.md` (Commands, Architecture) and `README.md` if it lists tools.
- `docs/studio-todo.md`: the item ticked, the one-time setup added under Juan.
- Bichoku's `docs/release-checklist.md`: updates now go through the tool (the manual steps stay for the history and the first-release parts).
- The portfolio design's Release process: point at the tool.

## Open to the builder

- Module boundaries and names inside `tools/publish/`.
- Exactly how resume detection reads Play (track releases vs the edit's bundle list), as long as an uploaded-but-uncommitted edit is never mistaken for done.
- The confirmation reads a line from stdin (so the skill can pass Juan's yes after showing him the `--plan` summary); there is no `--yes` flag.
