---
name: release-game
description: Use when Juan asks to release, publish or ship a Churrinche game update (Google Play, itch.io, GitHub), or to put a test build on a Play testing track, in a game repo or from the kit.
---

# Release a game

Every update of a Churrinche game goes out through the kit's publishing tool, run from the kit against the game's folder:

```sh
node ~/src/game-kit/tools/publish/publish.mjs <game-dir> <version> [--track internal|alpha|beta] [--plan]
```

A production release (the default) bumps `version/code` and `version/name` in every Android preset and commits `Release <version>`, builds the signed bundle and the web build (`tools/export.sh`), uploads to Google Play production with the notes, pushes the web build to itch.io with butler, tags `v<version>`, pushes `main` and the tag, and creates the GitHub Release with the web zip. Every step is skipped if it's already done, so a failed run is finished by running the same command again. A testing track (`--track internal`) only builds and uploads to Play, as `<version>-internal.<code>`, and leaves the repo untouched.

Design: `~/src/game-kit/docs/superpowers/specs/2026-11-30-publish-tool-design.md`.

## Steps

1. **Pick the version** with Juan: `X.Y.Z`, newer than the presets' `version/name`. Players see it; the version code is the tool's business.
2. **Release notes** (production; optional on testing tracks): `docs/store/release-notes/<version>.es-419.txt` (rioplatense Spanish, voseo) and `<version>.en-US.txt`, at most 500 characters each, for players: what changed for them, no internals. Draft them from the commits since the last tag (`git log v<last>..HEAD`), show Juan, commit them once he's happy.
3. **Use Node 26:** `source ~/.nvm/nvm.sh && nvm use 26` in the same command (plain `node` may be 18).
4. **Show the plan:** run the tool with `--plan` and show Juan its whole summary in the chat (version, track, commits that will be pushed, the notes, the steps, what's already done). If it refuses, fix the cause (see below) and show it again. `--plan` changes nothing.
5. **Wait for Juan's yes** to that summary. His yes is his OK to push that game's `main` and tag for this release, and nothing else. No yes, no run.
6. **The keystore password:** ask with `request_secret`, file delivery. Pass it only through the environment, then delete the file in the same command:
   ```sh
   source ~/.nvm/nvm.sh && nvm use 26 >/dev/null && \
   GODOT_ANDROID_KEYSTORE_RELEASE_PASSWORD="$(cat "$file")" \
     node ~/src/game-kit/tools/publish/publish.mjs ~/src/<game> <version> <<< y; \
   rc=$?; rm -f "$file"; exit $rc
   ```
   The `y` on stdin is Juan's yes from step 5; the tool prints the same summary again before reading it.
7. **Report:** the step list it printed, the Play, itch.io and GitHub links, that Play goes live after Google's review, and "Send for review" in the Play Console if the tool says Play didn't send it. If it stopped, say at which step and why; after the fix, run the same command again (back to step 4 if what will happen changed).

## When it refuses

| Message | Fix |
|---|---|
| uncommitted changes / not on main | commit or stash with Juan; releases are made from `main` |
| `tools/check.sh failed` | fix the game first; never release red |
| missing or too long release notes | step 2 |
| no Play service account key | the one-time setup below |
| butler status failed | Juan runs `butler login` |
| the tag already exists | that version is out; pick the next one |
| on Google Play … HEAD has moved | the version is fixed once Play has it; release a new version with the fix |

## One-time setup (Juan)

1. Google Cloud: a project with the **Google Play Android Developer API** enabled, a service account, and a JSON key saved as `~/keys/churrinche-play.json` (outside every repo, backed up with the upload key). Another path: `PLAY_SERVICE_ACCOUNT_KEY`.
2. Play Console → Users and permissions: invite the service account's email with permission to release to production and testing tracks, for all apps.
3. `butler login` once.

## Not this skill

- A game's **first** Play upload: the app is created and its first bundle uploaded by hand in the Play Console (see the game's `docs/release-checklist.md`). The tool handles every update after that.
- Store listings, screenshots and graphics: `node ~/src/game-kit/tools/publish/listing.mjs ~/src/<game> --plan`, show Juan, wait for his yes, then the run (see the kit's `docs/play-first-release.md`).
- The itch.io APK: Android players go to Google Play.

## Common mistakes

- Running it without `--plan` first, or without Juan's yes to that summary.
- Putting the password on the command line, in a file in the repo, or in the chat.
- Bumping the version in `export_presets.cfg` by hand: the tool does it (it accepts a hand bump, but the code must be higher than everything on Play).
- Pushing the game's commits separately before the release: the tool pushes them, and lists them for Juan.
- Editing the tool inside a game: it lives in the kit (`~/src/game-kit/tools/publish/`); fix it there with tests.
