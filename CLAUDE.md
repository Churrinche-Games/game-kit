# Churrinche kit

The shared Godot addon, Claude skills and templates for Churrinche Games: a portfolio of small, free, open-source, Argentine-themed Android games (each game is its own repo, Play app and itch.io page). Also home base for the portfolio's design.

**Start here:** read [docs/superpowers/specs/2026-11-21-portfolio-design.md](docs/superpowers/specs/2026-11-21-portfolio-design.md). It has the intent, the brand, open source and donations, art direction, the stack, how code and skills are shared, the game catalog and the release process. What's still open across the studio: [docs/studio-todo.md](docs/studio-todo.md).

## Repo

- Public at `github.com/Churrinche-Games/game-kit`. Commit to `main`; push only when Juan says so, each time.
- Games vendor `addons/churrinche_kit` from a kit **tag** with the sync script, which also copies `.claude/skills/`. Every release is a semver tag; a breaking change bumps the major. Never move or delete a tag; push tags explicitly (`git push origin <tag>`).
- Games: each in `~/src/<game>`. `~/src/sudoku` is Bichoku's old web version; the Godot port is a new repo.

## The studio (start sessions here)

This repo is home base: work that spans repos starts here. Open items: [docs/studio-todo.md](docs/studio-todo.md).

- Sibling repos, all public in the `Churrinche-Games` org:
  - `~/src/bichoku`: Bichoku (on Google Play as `com.churrinche.bichoku`, and on itch.io at churrinche-games.itch.io/bichoku, web build only). Its release steps: `docs/release-checklist.md`.
  - `~/src/churrinche-games.github.io`: the studio site (GitHub Pages; a push deploys it) and each game's privacy policy at `/<game>/privacy/`.
  - `~/src/payada-sound-engine` (not in the org; private at `github.com/juansturla/payada-sound-engine`): the sound engine for all of Juan's projects. New game sound is made with it, from real recordings; `synth.mjs` stays only until every game has moved.
  - `~/src/churrinche-github-profile`: the org's `.github` repo (`FUNDING.yml`, read org-wide).
- Every Churrinche repo commits as `10248860+juansturla@users.noreply.github.com`; set it in a new repo before the first commit. No personal email in commits or anywhere public.
- Studio contact: `churrinchegames@gmail.com`. Donations (itch.io builds and the site only, never Play): Cafecito, GitHub Sponsors, Ko-fi, itch.io pay-what-you-want; the links live in each game's `game_info.cfg` `[support]`, the kit template, the site and `FUNDING.yml`.
- Play signing: upload key at `~/keys/churrinche-upload.jks` (alias `churrinche-upload`). Ask Juan for the password with a secret prompt (file delivery), pass it through the environment, and delete the file right after the build.
- A game's first Google Play release: fill the Console in the order of [docs/play-first-release.md](docs/play-first-release.md).
- itch.io uploads go through butler (`~/.local/bin/butler`). butler can't change page settings. For a new page, before
  asking Juan to do them by hand: have Juan sign in to itch.io in the T3 browser, then set them there. After the first upload: played in the
  browser, download hidden, viewport 540×960, mobile friendly in portrait, fullscreen button, no scrollbars. The default is a 640×360 frame.
- Juan approves designs but doesn't review implementation plans: write the plan, mention its path, then build.
- Game updates go out through `tools/publish/publish.mjs` (the `release-game` skill): `--plan` first, Juan's yes, then the run. That yes is his OK to push that game's `main` and tag for that release only.

## Environment

- Godot 4.7.2 at `/Applications/Godot.app/Contents/MacOS/Godot`.
- Installed: JDK 17 (Homebrew `openjdk@17`), Android SDK at `~/Library/Android/sdk` (platform-tools, android-35/36, build-tools 35.0.1/36.0.0), Godot 4.7.2 export templates, gdtoolkit 4.5.0 (`gdlint`, `gdformat` in `~/.local/bin`), butler. The NDK is not installed yet.

## Commands

```sh
tools/check.sh    # everything: import, GUT tests, shell tests, lint, format. Must pass before work is done.
tools/vendor.sh   # re-copy third-party code from the pinned refs in tools/vendor.lock
tools/new-game.sh <slug> "<Name>"   # create ~/src/<slug> from the newest kit tag (see the new-game skill)
tools/sync-kit.sh [--force] <tag> ~/src/<game>   # vendor a kit tag into a game (refuses over local edits; does not commit)
node tools/publish/publish.mjs ~/src/<game> <version> [--track internal] [--plan]   # release a game update (see the release-game skill; Node 26)
node tools/publish/listing.mjs ~/src/<game> [--lang es-419,en-US] [--review] [--plan]   # (--review also sends all that is waiting for review) fill in the Google Play listing, every language (--plan first, Juan's yes, then the run)
```

The pieces, if you need one alone (`GODOT` defaults to `/Applications/Godot.app/Contents/MacOS/Godot`):

```sh
$GODOT --headless --import                                                       # build check
$GODOT --headless -s addons/gut/gut_cmdln.gd -gdir=res://tests -ginclude_subdirs -gexit  # GUT
gdlint addons/churrinche_kit tests && gdformat --check addons/churrinche_kit tests     # lint
```

GUT exits 0 when a test script fails to parse (it skips it), so `tools/check.sh` also fails on `SCRIPT ERROR` or "Nothing was run" in its output. Use `tools/check.sh`, not bare GUT, to call something done.

## Architecture

```
project.godot            the kit is itself a Godot project, so the addon is tested in place
addons/churrinche_kit/   the runtime addon games vendor
  kit_version.gd         ChurrincheKit.VERSION
  save/                  SaveStore: versioned JSON save, migrations, broken saves moved aside
  ui/                    KitTheme (Theme from palette slots), KitSheet (modal scrolling panel), KitFireworks (win show)
  i18n/                  KitLanguage (device default es/en, saved override), kit_strings.csv (KIT_* keys)
  info/                  KitGameInfo (res://game_info.cfg, store flag), KitLinks, KitPages (About, licenses, Feedback, Support), KitGames (the address of the site's More games page)
  sound/                 KitSound: effects (one or several takes) + looping music, separate switches; synth.mjs for released games' old sound
  mobile/                KitMobile: safe area in canvas units, back button
  art/engraving.mjs      the engraving style as a Node library for games' art build scripts (not a Godot resource)
  art/trace.mjs          the art engine's tracing half: smooth outlines from a photo's points, and drawing in photo units
addons/gut/              GUT, vendored at a pinned tag
tests/                   GUT tests mirroring addons/churrinche_kit; tests/art/ and tests/sound/ (node --test); tests/tools/ for shell tests
.claude/skills/          vetted third-party skills (vendored) + our own (OWN-SKILLS.txt); _licenses/
templates/game/          the game template new-game.sh copies ({{NAME}}, {{SLUG}}, {{PACKAGE}}, {{KIT_TAG}}, {{DATE}})
tools/                   check.sh, vendor.sh + vendor.lock, sync-kit.sh, new-game.sh, art/ (trace-grid.mjs: measuring grid and outline check over a photo; traced-study: style reference)
  try/                   serve.py (a game on the local network, to try it on a phone), web-shots.mjs (does a web build run?); see docs/handoff.md
  publish/               the publishing tool (Play API, butler, gh), built-in Node only; tests in tests/publish/
docs/superpowers/        specs/ and plans/
THIRD_PARTY.md           every vendored item with source, ref and license
LICENSE, LICENSE-ART.md  MIT for code; CC BY-NC 4.0 for art and sound; name and logo not licensed
```

- Kit code must not know about any specific game. Game-specific facts come from the game's `game_info.cfg` and palette.
- Store builds: the `itch` custom feature marks itch.io builds; every other build is Play and must never show donation links or wording.
- Art and sound are generated by scripts in the repo; outputs are reproducible.
- Art follows the design doc's Art direction section (how: the `game-art` skill): real subjects traced from CC0 or public domain photos, then engraved. `tools/art/traced-study.html` is the reference (open it in a browser). `engraving-study.html` is the earlier look, which released games keep.
- Third-party code only enters through `tools/vendor.lock`; never edit vendored files by hand.
- In a game, the synced kit paths (`addons/churrinche_kit`, `addons/gut`, the skills in `.claude/skills/.kit-skills`) are never edited; changes go into the kit and arrive with the next tag.

## Conventions

- Code, comments, commit messages and docs in English. Interface text in rioplatense Spanish and English.
- **TDD is the rule:** write a failing test first, watch it fail, then write the minimal code to pass.
- Feature folders; tests in `tests/` mirroring them. Pure logic in plain `RefCounted` scripts, out of nodes and scenes.
- Static typing in GDScript everywhere.
- Pin new dependencies to existing major versions; don't add a dependency when a few lines will do.
- Keystores and passwords never enter the repo.
- Never add co-author or AI attribution to commits or PRs.
- Commit to `main`; push only when asked (an earlier OK doesn't carry over).
