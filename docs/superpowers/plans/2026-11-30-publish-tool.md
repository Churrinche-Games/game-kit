# Publishing tool Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** `node tools/publish/publish.mjs <game-dir> <version> [--track …] [--plan]` releases a Churrinche game to Google Play, itch.io and GitHub after one yes.

**Architecture:** Plain ES modules in `tools/publish/`, built-in Node only. Pure modules (presets, version, notes, game info, butler output, summary, step decisions) are unit-tested; the Play client is tested against a fake `fetch`; the orchestration (`release.mjs`) takes its outside world as injected `deps` (play client, command runner, prompt, output) and is tested end-to-end against a temporary game repo with a local bare remote.

**Tech Stack:** Node 26 (`node:test`, `fetch`, `node:crypto`, `node:child_process`), git, butler, `gh`, the game's `tools/export.sh`.

**Spec:** `docs/superpowers/specs/2026-11-30-publish-tool-design.md`

## Global Constraints

- Built-in Node only; no `package.json`. Fail early on Node < 22 with "publish needs Node 22 or newer (nvm use 26)".
- Nothing changes (file, commit, upload, push) before the yes; `--plan` never prompts and never changes anything.
- Secrets: the keystore password only in the child process env (`GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD`); never printed or written.
- Defaults: Play key `~/keys/churrinche-play.json` (`PLAY_SERVICE_ACCOUNT_KEY`), keystore `~/keys/churrinche-upload.jks` user `churrinche-upload` (`GODOT_ANDROID_KEYSTORE_RELEASE_PATH`/`_USER`), butler `~/.local/bin/butler` (`BUTLER`), itch target `churrinche-games/<slug>:web`, page `https://churrinche-games.itch.io/<slug>`.
- Notes: `docs/store/release-notes/<version>.es-419.txt` and `.en-US.txt`, trimmed, non-empty, ≤ 500 characters; required for production, optional on testing tracks.
- Tracks: `production` (default), `beta`, `alpha`, `internal`. Testing name: `<version>-<track>.<code>`.
- Version code = max(highest code on Play, presets' code) + 1.
- Commit message `Release <version>`; annotated tag `v<version>` message `<Name> <version>`; no AI attribution.
- Tests run from `tests/tools/test_node.sh` (`node --test`), so `tools/check.sh` covers them. No network, no real keys in tests.

## Review Focus

- Export fails on a testing track → `export_presets.cfg` is restored byte-for-byte (test in Task 4).
- Answer other than `y`/`yes` (including empty stdin / EOF) → exit non-zero, repo untouched (Task 4).
- Rerun after Play succeeded but itch failed → no new bump commit, no rebuild of Play, itch and later steps run (Task 4).
- Rerun after Play succeeded with new commits on HEAD → refuses with a message naming the built commit (Task 4).
- Play refuses commit for "changesNotSentForReview" → retried with the flag, result says so (Task 2).

---

### Task 1: Pure helpers

**Files:**
- Create: `tools/publish/presets.mjs`, `tools/publish/version.mjs`, `tools/publish/notes.mjs`, `tools/publish/gameinfo.mjs`, `tools/publish/butler.mjs`
- Test: `tests/publish/helpers.test.mjs`
- Modify: `tests/tools/test_node.sh` (add `"$root"/tests/publish/*.test.mjs`)

**Interfaces (produces):**
- `androidPresets(text: string) -> Array<{name, code: number, versionName, pkg}>` (presets whose `platform="Android"`)
- `setAndroidVersion(text, code: number, versionName) -> string` (only `version/code` and `version/name` lines inside Android presets' `.options`)
- `parseVersion(s) -> [maj, min, patch] | null` (strict `X.Y.Z`), `compareVersions(a, b) -> -1|0|1`
- `readNotes(gameDir, version, {required: boolean}) -> {notes: {"es-419"?: string, "en-US"?: string}, errors: string[]}`
- `readGameInfo(text) -> {name, repoUrl}`; `githubRepo(repoUrl) -> "Owner/repo"`
- `butlerUserVersion(statusOutput, channel) -> string | null`

- [ ] Tests: presets from a Bichoku-like fixture (two Android presets + Web) give 2 entries with code 1, "0.1.0", the package; `setAndroidVersion(…, 2, "0.2.0")` changes both Android presets and leaves the Web preset and every other line identical; `parseVersion("0.2")`, `("v0.2.0")` are null; `compareVersions("0.10.0","0.9.9") === 1`; notes: missing file → error naming the path, 501 chars → error with count, required:false and missing → no error, empty notes; game info parses `name` and `repo_url` and `githubRepo("https://github.com/churrinche-games/bichoku") === "churrinche-games/bichoku"`; butler table with `| web | #1 | √ #2 | 0.1.0 |` gives "0.1.0" for `web`, null for a missing channel or empty version column.
- [ ] Run `node --test tests/publish/` → fails (modules missing).
- [ ] Implement.
- [ ] Run → passes; `bash tests/tools/test_node.sh` passes.
- [ ] Commit `Publish tool: presets, versions, notes, game info`.

### Task 2: Play client

**Files:** Create `tools/publish/play.mjs`; Test `tests/publish/play.test.mjs`

**Interfaces (produces):**
- `signJwt(key: {client_email, private_key, token_uri}, nowSeconds) -> string` (RS256, scope `https://www.googleapis.com/auth/androidpublisher`, aud `token_uri`, exp = now + 3600)
- `playClient({keyFile, fetch = globalThis.fetch, now = () => Date.now()}) -> {status(pkg) -> {maxCode: number, tracks: {[track]: number[]}}, publish({pkg, aabPath, track, code, releaseName, notes}) -> {notSentForReview: boolean}}`
- Base `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/<pkg>`; upload base `https://androidpublisher.googleapis.com/upload/androidpublisher/v3/applications/<pkg>`.
- `status`: insert edit, GET `/edits/<id>/tracks` and `/edits/<id>/bundles`, DELETE the edit; maxCode over bundles and track releases.
- `publish`: insert edit, POST bundle (`uploadType=media`, `application/octet-stream`), PUT `/edits/<id>/tracks/<track>` with `{track, releases:[{name, versionCodes:[String(code)], status:"completed", releaseNotes:[{language, text}]}]}` (notes omitted when empty), POST `/edits/<id>:commit`; if that fails with a message containing `changesNotSentForReview`, POST `:commit?changesNotSentForReview=true` and return `notSentForReview: true`. Any other non-2xx throws `Play <method> <path>: <status> <message>`.

- [ ] Tests (fake fetch recording calls; key generated with `crypto.generateKeyPairSync("rsa")`): the JWT verifies with the public key and has the claims above; `status` returns maxCode 3 from bundles [1,3] and production [1]; `publish` makes the calls in order with the body above and the edit id; the changesNotSentForReview retry; a 403 throws with the status and message.
- [ ] Run → fails. Implement. Run → passes.
- [ ] Commit `Publish tool: Play client`.

### Task 3: Summary and step decisions

**Files:** Create `tools/publish/plan.mjs`; Test `tests/publish/plan.test.mjs`

**Interfaces (produces):** a `facts` object built by Task 4:
`{game: {dir, slug, name, pkg, repo}, version, track, current: {code, versionName, presetNames}, code, notes, commitsToPush: string[] /* "sha subject" */, done: {bump, play, itch, tag, push, release}}`
- `stepsFor(facts) -> Array<{id, label, done: boolean}>`: production ids `bump, build, play, itch, tag, push, release`; `build.done = play && itch && release`; testing ids `build, play` (never done).
- `summary(facts) -> string` per the spec's example (version line, Play line with track wording, itch and GitHub lines on production, commits to push, each note with `n/500`, steps, "Already done: …" when any).

- [ ] Tests: production facts give the 7 steps with the done flags; testing gives 2 and the name `0.2.0-internal.7`; summary contains `0.1.0 (code 1) -> 0.2.0 (code 2)`, `track: production`, `churrinche-games/bichoku:web`, each commit line, `143/500`-style counts, and on testing no itch/GitHub lines.
- [ ] Run → fails. Implement. Run → passes.
- [ ] Commit `Publish tool: summary and steps`.

### Task 4: Release orchestration and CLI

**Files:** Create `tools/publish/release.mjs`, `tools/publish/run.mjs`, `tools/publish/publish.mjs`; Test `tests/publish/release.test.mjs`

**Interfaces:**
- `run(cmd, args, {cwd, env, input}) -> Promise<{code, stdout, stderr}>` (spawn; never throws on non-zero).
- `release({gameDir, version, track, planOnly}, deps) -> Promise<number>` exit code. `deps = {play, run, ask(question) -> Promise<string>, password() -> Promise<string>, out(line), env}`.
- `publish.mjs`: parse argv (`--track`, `--plan`), Node version check, real deps (`playClient`, `run`, readline on stdin for `ask`, hidden-input prompt for `password` only when env lacks it and stdin is a TTY, else read the next stdin line), `process.exit(await release(…))`.
- Gather (read-only): git branch/clean/ahead (`git fetch origin` first, `git log origin/main..HEAD --format="%h %s"`), `tools/check.sh` (non-zero → stop, show its tail), `tools/export.sh` present, presets agree, version rules, tag local (`git rev-parse -q --verify refs/tags/v<v>`) and remote (`git ls-remote --tags origin v<v>`), notes, key file and keystore exist, `play.status(pkg)`, `butler status` (+ user version), `gh repo view <repo>` and `gh release view v<v>`, `build/release-<v>.json` (`{commit}`).
- Done detection: bump = presets' versionName == version; play = production track has a code ≥ … that equals the recorded code (`release-<v>.json.code`) or presets' code when bump done; itch = butler user version == version; tag/push/release from git/gh.
- Refusal: play done and HEAD ≠ recorded commit → "v<v> is on Play from <sha>; HEAD has moved. Release a new version instead."
- Steps: bump (setAndroidVersion, `git commit -am "Release <v>"`), build (export.sh aab-release and web with keystore env; write `build/release-<v>.json` {commit: HEAD, code}), play, itch (`butler push build/web <target> --userversion <v>`), tag (`git tag -a v<v> -m "<Name> <v>" <commit>`), push (`git push origin main`, `git push origin v<v>`), release (`gh release create v<v> --repo <repo> --title "<Name> <v>" --notes <text> <zip copied to build/<slug>-web-<v>.zip>`). Notes text: es-419 then en-US sections, then Play and itch links.
- Testing track: write presets for the build, try export, finally restore original text; play.publish to that track.

- [ ] Tests (temp dir: game repo from a fixture with `export_presets.cfg`, `game_info.cfg`, notes, fake `tools/check.sh` and `tools/export.sh` that write `build/android/<slug>.aab` and `build/web/index.html`/`build/<slug>-web.zip` and fail when `FAIL_EXPORT=1`; bare remote; fake play with in-memory state; `run` wrapper that fakes `butler` and `gh` with recorded calls and delegates everything else to the real `run`):
  - `--plan` prints the summary, never calls ask, repo and remote unchanged.
  - answer `n` or `""` → returns non-zero, no commit, nothing uploaded.
  - production `y`: one `Release 0.2.0` commit with presets at code 2, Play got code 2 on production with both notes, butler push with `--userversion 0.2.0`, tag on the bump commit, remote has main and tag, gh release created with the zip.
  - resume: itch fake fails first run → non-zero; second run: no new commit, Play not called again, itch and later steps run.
  - moved HEAD after Play done → refusal message, non-zero.
  - dirty tree / check.sh failing / missing notes / tag exists remotely / version not newer → refused before ask.
  - internal track `y`: Play got code = max+1 on `internal` named `0.2.0-internal.<code>`; repo has no new commit, `export_presets.cfg` identical; with `FAIL_EXPORT=1` the file is still identical.
- [ ] Run → fails. Implement. Run → passes; `tools/check.sh` passes.
- [ ] Commit `Publish tool: the release command`.

### Task 5: Template build contract

**Files:** Create `templates/game/tools/export.sh` (Bichoku's, `{{SLUG}}` for the name, modes `web|aab|aab-release`, no itch-apk); Modify `templates/game/export_presets.cfg` (Android preset: `gradle_build/use_gradle_build=true`, `gradle_build/export_format=1`, `export_path="build/android/{{SLUG}}.aab"`, add `build/*` to exclude filters), `templates/game/.gitignore` if present (`/android/`, keystores, `export_credentials.cfg`), `tools/new-game.sh` (`chmod +x` export.sh); Test `tests/tools/test_new_game.sh` (asserts the new game's `tools/export.sh` is executable and its usage line names the slug's files).

- [ ] Add the test assertion → run `bash tests/tools/test_new_game.sh` → fails. Implement → passes; `tools/check.sh` passes.
- [ ] Commit `Template: tools/export.sh and the Gradle AAB preset`.

### Task 6: Skill and docs

**Files:** Create `.claude/skills/release-game/SKILL.md`; Modify `.claude/skills/OWN-SKILLS.txt`, `CLAUDE.md` (Commands, Architecture), `README.md` if it lists tools, `docs/studio-todo.md` (tick the tool; add the one-time setup under Juan), `docs/superpowers/specs/2026-11-21-portfolio-design.md` (Release process points at the tool), `~/src/bichoku/docs/release-checklist.md` (updates go through the tool; commit in Bichoku).
- Skill content per the spec's Skill section; frontmatter like `new-game`'s.
- [ ] Write; `tools/check.sh` passes (incl. any skill checks).
- [ ] Commit `release-game skill and docs for the publishing tool` (kit) and `Release checklist: updates go through the kit's publish tool` (Bichoku).
