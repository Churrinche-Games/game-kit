# Churrinche Games portfolio: design

Date: 2026-11-21 (rewritten 2026-11-22: Godot, open source, donations, new brand)

This is the base document for every game in the portfolio. Each game gets its own design doc later; this one holds what they all share.

## Intent

A portfolio of small, free, open-source, Argentine-themed mobile games, each published as its own Android app on Google Play (and on itch.io). The purpose is to:

- have a public portfolio of finished work, code included,
- start building an audience,
- get feedback from real players on small games before attempting anything bigger.

Income is welcome but not the goal; what there is comes from **donations**. Expected traffic is unknown and assumed to be low at first.

## Brand: Churrinche Games

The churrinche is a tiny bright-red bird of the litoral (the vermilion flycatcher), and also a factura. Small, sweet games from Rosario.

| Thing | Value |
|---|---|
| Play developer name | Churrinche Games |
| GitHub organization | `churrinche-games` (free on 2026-11-22; `churrinche` is a taken personal account) |
| itch.io | `churrinche.itch.io` (free on 2026-11-22) |
| Domain | `churrinchegames.com` was free; start with GitHub Pages (`churrinche-games.github.io`) and buy the domain only if needed. `churrinche.com` and `.com.ar` are taken. |
| App IDs (permanent) | `com.churrinche.<game>` |
| Kit addon | `churrinche_kit` |

No game, studio or app using the name was found on 2026-11-22 (web search only). **Before announcing:** search the INPI register for "churrinche".

## Goals

- Ship small games often, each one complete and polished on its own.
- Every game helps the others get found (a More games screen inside each game).
- Collect feedback cheaply: Play reviews, an in-game feedback link, GitHub issues, Play Console stats.
- Reuse as much as possible between games: engine, kit, skills, release process.
- Every repo is public and readable as a portfolio piece.

## Non-goals (for now)

- Ads.
- Accounts, logins, online leaderboards, multiplayer.
- Analytics or tracking SDKs. Play Console's own stats are enough, and this keeps the Data safety form trivial.
- iOS. Godot doesn't rule it out later.

## Anti-goals (failure even if it "works")

- Games that feel like a copy of a specific existing game (its name, art, look or levels). We build in a genre with our own Argentine theme.
- Monetization that annoys players or costs reviews.
- Anything that leaks the developer's home address or personal data without a deliberate decision (commit emails included).
- Shared code edited inside a game and drifting from the kit.
- Art that copies real banknotes.

## Open source

- **Every repo is public** under the `churrinche-games` GitHub org: the kit and each game.
- **Each game links to its GitHub repo** from its About screen ("Source code on GitHub").
- **Licenses:**
  - Code: **MIT**.
  - Art, sound and music: **CC BY-NC 4.0** (credit required, no commercial use).
  - The Churrinche Games name and logo: not licensed; forks must rename.
- Commits are authored by Juan's personal GitHub account, so the work shows as Juan's own contributions. Which email the commits use (personal or GitHub's noreply alias, both link to the same profile) is Juan's choice.
- Before the first push: check the history for anything private.

## Donations

Donations are the only income. Stores have different rules, so each build gets its own Support screen:

| Channel | How | Notes |
|---|---|---|
| **GitHub** | `FUNDING.yml` in the org's `.github` repo, so every repo shows a Sponsor button: GitHub Sponsors (supports Argentina, no fee from personal sponsors), Ko-fi and Cafecito (custom URL); PayPal optional. | Set up once for all repos. |
| **itch.io** | Each game published free with pay-what-you-want (web build + APK). Revenue share is ours to choose; payout via PayPal or Payoneer. | The itch build's Support screen can link to all the donation pages. |
| **Google Play build** | **No donation links or donation wording.** Play's payments policy forbids steering to outside payments. The About screen links to the GitHub repo only (informational). | The repo page has a Sponsor button; that's a gray area, accepted as low risk. Re-check the policy before each launch. |
| **Play tip jar (later)** | Play Billing consumables, 2–3 amounts, once a game has players. | Needs the payments profile sorted (Argentina; profile country can't change) and the EU "trader" status checked: selling anything can make the address public on the listing. |

A build flag (`store = play | itch`) decides what the Support screen shows.

## Distribution

- **Each game is its own Play app,** with its own listing and stats, so we can see which games resonate. Also on itch.io.
- **Developer account: personal** (no existing account, no company). US$25, identity verification.
- **Closed test before each launch:** personal accounts created after 2023-11-13 need ≥12 testers opted in for 14 continuous days on the closed track before production. One standing tester group (friends, family, coworkers), reused for every game; they're also the first feedback group. Test the next game while the current one is in review.

## Art direction

All art is made by Claude in code; no AI image generators and no external asset files beyond CC0 fallbacks.

**Locked (2026-12-22): traced engraving.** Real animals and plants, traced from photos with their true proportions, then engraved like the drawings on old banknotes. The reference is `tools/art/traced-study.html` (penguin and hornero; its script is the worked example).

It replaces the look of 2026-11-24 (round young animals after the peso bills' chibi vignettes; `tools/art/engraving-study.html`). **Released games keep that look** and aren't redrawn. New games, from Acequias on, use this one; one game doesn't mix the two unless Juan chooses it. Teros does: traced adults, and the earlier round tero in brown as the chick (Juan, 2026-12-22), which reads as the baby.

Subjects:

- **Native animals as they are**, usually adults, in the pose and view where the species is easiest to recognize. Side view is fine; young ones are fine when the game is about them.
- **True proportions.** What makes the species (the guanaco's long neck, small dark face and long legs) is never shortened to make it cute: the first guanacos drawn that way looked like dogs. The head may grow up to 25% if the face gets lost, nothing else.
- **Native plants and flowers** the same way, the ceibo included. A cluster or group for large sizes, one flower for small ones.
- If one ink can't tell a species apart (the hornero is close to any small brown bird), add what does: its mud nest, for example.

How to make one:

1. **Find a photo** that is sharp and shows the whole subject. For anything released it must be **CC0 or public domain** (Wikimedia Commons, searching with `haslicense:unrestricted`), so our own license stays clear. Write its title and license in the drawing's script; don't commit the photo.
2. **Trace it:** `tools/art/trace-grid.mjs` puts a measuring grid on the photo; the points go through `smoothPath` and `frame` in the kit's `art/trace.mjs`.
3. **Check the outline over the photo** (`--shapes`) before any engraving, bodies included, not only heads. Say which parts the photo hides and were drawn by eye.
4. **Juan sees the shapes first** when a subject is new or hard, then the engraving.
5. **Engrave** with `art/engraving.mjs`, at both levels.

Drawing:

- **One ink per drawing** on cream paper `#f1e6d6`, no washes or tints (tested on 2026-11-24: on the cream paper they add little and lose the look). A game avoids looking monochrome by giving each subject its own ink (blue penguin, terracotta hornero, violet mburucuyá), picked from a shared portfolio set inspired by the bill colours.
- A solid outline of about 2 units (on a ~200-unit drawing) around the silhouette.
- **Tone is engraving, not stipple:** families of parallel lines that follow the form (curved cross-section lines), each line **swelling where the tone is dark and thinning or stopping where it is light**. Random ticks and dots look noisy when enlarged and are not used.
- Tone comes from the species' own markings first (the penguin's black back, the hornero's darker wing), then from soft light and shade that give the body volume. White parts stay bare paper. Neighbouring parts (body, neck, wing) can have their own line direction; where two meet, the lines should join without a seam.
- Pale markings (stripes, eyebrows) are **real shapes with a smooth thin outline** that the lines stop at, never just gaps in the lines.
- A **plain dot eye with one highlight** at its real size, in a thin ring of paper (a wide ring looks startled). About 40% bigger in the simple level. No anime eyes, and no dog noses or muzzles on other animals.
- **Two levels of detail**, drawn from the same subject definition:
  - **full** for 56 px and up;
  - **simple** for 40 px and below: about twice the outline width, shading lines spaced about twice as far apart (dark areas read as solid shapes), a larger eye, wider pale markings, and fine details replaced by a few bold strokes (the mburucuyá corona becomes thick spokes).

  A scaled-down full drawing does not read at 40 px; a game asks for the level that fits the size it shows (Bichoku's board cells use simple). Check every subject at 200, 80, 56 and 40 px side by side.

Rules:

- **Inspiration only.** Never reproduce a real bill, its layout, denominations, portraits, BCRA marks or security features.
- Source files (scripts, SVG) are committed; generated files are rebuilt by a script, so the art is reproducible and open.
- Never imitate existing characters or brands.
- The churrinche itself is the logo. **Locked 2026-11-25:** a round male churrinche on a rising twig, one brick-red ink (`tools/art/studio-logo.mjs`, `docs/brand/churrinche-500.png`). Juan picked the composition from a generated sketch (a round ball body, a smaller head, the dark mask in straight lines, a folded wing with pale scallops, a fanned tail, two-toed feet); it is redrawn in code, so the art-in-code rule holds. Not liked along the way: a lump or spikes on the crown, a bare (bald-looking) crown, a neck notch, legs crossing the feet.
- Not chosen: a pixel art version of the style.

## Sound

- **Real recordings, not synthesis** (Juan, 2026-12-22: "more organic, more real"). Music and effects are performed by **Payada Sound Engine** (`~/src/payada-sound-engine`) from recordings we may use: CC0, public domain, CC BY with credit, the author's permission, or Juan's own. How: its `docs/guide.md`.
- **Music:** traditional rhythms (milonga, chacarera, zamba) and traditional melodies are fair game; modern recordings and arrangements are not. At least two contrasting halves, and a part of its own for each instrument.
- **Effects:** layers of recordings, in several takes, quieter than the music.
- **Juan approves every sound** by ear, on Payada's listening page.
- Released games keep their synthesized sound (`synth.mjs`) until each one is redone, with Juan's yes.
- Every game has separate mute toggles for music and effects, saved locally.

## Stack: Godot 4

**Godot 4.7** (installed: 4.7.2), **GDScript**, Android export as AAB, plus a web export for itch.io. Godot is also Argentine-born, which fits the brand.

- **Tests:** GUT (pinned, vendored in `addons/gut`), run headless: `godot --headless -s addons/gut/gut_cmdln.gd -gexit`. Pure logic lives in plain scripts (`RefCounted`, no nodes) so it's easy to test. **TDD is the rule.** The exit code must reflect failures (see the `godot-gdscript-headless-testing` skill).
- **Lint and format:** gdtoolkit (`gdlint`, `gdformat`), pinned.
- **Build check:** a headless import plus an export of each preset must succeed with no script errors.
- **Translations:** CSV files + `tr()` + `TranslationServer`; rioplatense Spanish and English, following the device language, with a switch in settings.
- **Mobile basics, in the kit:** Android back button (`NOTIFICATION_WM_GO_BACK_REQUEST`), pause and save on background (`NOTIFICATION_APPLICATION_PAUSED`), safe areas (`DisplayServer.get_display_safe_area()`), layouts that work at 360 px wide.
- **Toolchain to install** (needs Juan's OK): JDK 17, Android SDK platform and build-tools 35+, Godot export templates for 4.7.2, butler for itch.io uploads, gdtoolkit.
- Signing keystores and their passwords never enter any repo.

### Approaches considered (engine)

| Approach | Trade-off | Verdict |
|---|---|---|
| Godot 4 | Real engine with physics, animation and a web export; open source like us; Argentine-born. New language and a weaker testing story, solved with GUT and logic kept out of nodes. | **Chosen by Juan** |
| Web stack + Capacitor (Bichoku's stack) | Reuses Bichoku as is, but physics games are a stretch. | Rejected; Bichoku gets ported to Godot |
| Unity | Too heavy; licensing history. | Rejected |

## Repos and code sharing

**One repo per game, plus one kit repo.** Juan ruled out a single repo for everything.

```
~/src/game-kit/       the kit (Godot addon), shared skills, this design doc: home base
                      → github.com/churrinche-games/kit
~/src/<game>/         each game: a Godot project → github.com/churrinche-games/<game>
~/src/sudoku/         Bichoku's current web version; the Godot port is a new repo
```

What gets shared, and how:

| What | How | Why |
|---|---|---|
| **Kit code** (`addons/churrinche_kit`) | **Vendored copy at a kit tag**: a sync script copies the addon from a kit tag into the game and records the tag and its commit in `addons/churrinche_kit/SYNCED_FROM`. It refuses to overwrite local edits to the game's copy (committed or not) unless forced. Committed in the game repo. | Anyone can clone a game and open it in Godot, with no submodules or package manager. Each game stays on the kit version it shipped with and upgrades on purpose. |
| **Claude skills** (`.claude/skills/`) | Copied by the same sync script. | Every project has the same skills; see below. |
| **Setup files** (`project.godot` basics, export presets without secrets, CLAUDE.md, `.claude/settings.json`, `.gitignore`, lint config) | Created by the `new-game` skill from templates in the kit. | Written once per game. |
| **Game logic** | Not shared. | Each game's rules are its own. |

Rules:

- **Never edit `addons/churrinche_kit` inside a game.** Fix it in the kit, tag a release, sync. A check in the sync script refuses to overwrite local changes.
- Kit releases are semver tags (`vX.Y.Z`); breaking changes bump the major. Never move or delete a tag.
- The committed copy is always from a tag. Copying from the kit's working tree while developing kit and game together is not built yet (v0.1 syncs from tags only); add it when the first game needs it.
- Later option: publish the kit on the Godot Asset Library. Not needed now.

### Approaches considered (code sharing)

| Approach | Trade-off | Verdict |
|---|---|---|
| One repo for everything | Easiest sharing, but every game tied into one repo. | Rejected by Juan |
| Git submodule in `addons/` | Pins an exact commit, but clones need `--recursive` (bad for open-source visitors) and edits inside are error-prone. | Rejected |
| Godot Asset Library | Proper Godot install flow, but public review for every release; slow loop. | Later, maybe |
| Hand copy-paste | Copies drift. | Rejected |
| Vendored copy at a tag, by script | Self-contained repos, pinned versions, one command to upgrade. | **Chosen** |

## Claude skills in every project

The kit holds the skills every project uses, in `.claude/skills/`, and the sync script copies them into each game.

**Third-party, vendored at a pinned commit with their license files** (read in full and vetted on 2026-11-21: nothing unsafe, current for Godot 4.7):

- From GodotPrompter (MIT): `gdscript-patterns`, `godot-testing`, `mobile-development`, `export-pipeline`, `localization`, `responsive-ui`, `audio-system`.
- From awesome-gamedev-agent-skills (Apache-2.0): `godot-gdscript-headless-testing`, `puzzle`, `game-feel`.

Not included: `addon-development` (editor plugins; our kit is runtime code), godot-mcp (the shell is enough for now), AI pixel-art generators, Unity skills.

**Our own** (written with the writing-skills process):

- `new-game`: creates `~/src/<game>` with the harness, the kit and the skills.
- `game-art`: how to make a game's drawings with the art engine: finding a photo, tracing, checking, engraving.
- `release-game`: releasing an update with the kit's publishing tool (`tools/publish/`; design in `2026-11-30-publish-tool-design.md`).

`THIRD_PARTY.md` in the kit lists each vendored skill with its source, commit and license. Updating a skill is a deliberate kit release.

## Shared kit (`churrinche_kit`)

- **About screen:** game name and version, "Source code on GitHub" link, licenses and credits, Support entry (store-dependent, see Donations).
- **More games screen:** a static list of the portfolio's games with their Play (or itch.io) links. The current game and unreleased games are hidden.
- **Feedback:** opens an email with the game and version filled in ("Comentarios sobre X v…" / "Feedback on X v…"), plus a link to GitHub issues.
- **Rating prompt:** Play In-App Review, asked once, after 3 wins and on the second session or later; never after a loss, never on first launch. Play build only.
- **Sound:** effects player (picks among an effect's takes), music player, mute settings.
- **Settings and storage:** a small versioned save file in `user://`, tolerant of old and broken saves.
- **i18n:** shared strings (es/en) and the language switch.
- **Theme:** a shared Godot `Theme` base and palette slots each game fills.
- **Mobile:** back button, pause on background, safe areas.
- **Tip jar (later):** Play Billing wrapper.

## Game catalog

Ordered by build sequence. Each game is a genre with our own Argentine theme.

| # | Game | Mode | Notes |
|---|---|---|---|
| 1 | **Bichoku** (sudoku, Argentine animals) | levels by difficulty | Port of the web version to Godot. Proves the whole pipeline: kit, art direction, Play, itch.io. |
| 2 | **Moneditas** (2048-style merge, Argentine coins → bills) | endless + album | Repo `~/src/moneditas`. Released 2026-12-01 (Play and itch.io). |
| 3 | **Comealfajores** (swipe alfajores from a stack to hungry animals, match three) | endless | Repo `~/src/comealfajores`. Released 2026-12-15 (Play and itch.io). Quick release; replaces the alfajor stacker. |
| 4 | **Teros** (territory logic puzzle: one nest per row, column and territory) | trail + daily | Repo `~/src/teros`. In development since 2026-12-21. |
| 5 | **Acequias** (turn channel pieces to water a Mendoza vineyard) | trail + daily | Repo `~/src/acequias` (design there). In development since 2026-12-22. |
| 6 | **Chin** (the speed card game, against animals) | four rivals | Repo `~/src/chin` (design there). First card game. In development since 2026-12-22. |
| 7 | **Telar** (nonograms that join into large weavings) | weavings | [Design](2026-12-22-telar-design.md). |
| 8 | **Sapo** (flick discs into the toad's mouth) | rounds + challenges | [Design](2026-12-22-sapo-design.md). First game with flight and bounces. |
| later | Generala (dice), Bondi traffic (sliding blocks), Fileteado blocks | | Small candidates. |
| later | Subte, Rayuela, Peludo, Bochas, Barrilete, Asado | | Ideas from 2026-12-21. |
| later | Match-3, Merge-2, Peg shooter, Pinball | | Bigger; match-3 is close to Comealfajores. |
| later | Escoba, Chinchón | vs computer | Can reuse Chin's deck. |
| later | Truco | vs computer | Needs a bluffing AI; its own project. |

The order after #2 is not fixed; quick releases can slot in between bigger ones.

## The batch of December 2026 (games 5 to 8)

How Acequias, Chin, Telar and Sapo are built. Juan chose release candidates over designs only or prototypes (2026-12-21).

- Juan approves the four designs together. Each game is then built in that order to a **release candidate**: the game complete, `tools/check.sh` passing, AAB and web builds, store graphics, listings in es-419 and en-US, the gameplay clip, the privacy policy text and `docs/release-checklist.md`.
- **Final art and sound come from the studio's two new tools** (Juan, 2026-12-22), both ready: Payada for sound (`~/src/payada-sound-engine`), and the kit's art engine (`art/trace.mjs` and `art/engraving.mjs`, the `game-art` skill). So each game is built in two stages:
  1. **Playable:** rules, boards, screens, texts, saves and tests, with plain shapes and no sound. No throwaway art or synth sounds. This doesn't wait for the tools.
  2. **Release candidate:** final art and sound, then the store material, which shows them.
- The four games follow the traced engraving rules in the Art direction section.
- **One art sheet per game** goes to Juan before the game's final art is built on it. While it waits, work goes on with the next game.
- Each game: Godot 4.7, a repo made by `new-game.sh` from the newest kit tag, package `com.churrinche.<game>`, offline, no data collected, audience 13+, Spanish and English. Its design moves from this folder to its own repo.
- Names: web searches on 2026-12-22 found no app called Acequias or Telar; Sapo wasn't settled, and an old iPhone app was called Chin. Search Google Play for each before its first upload.
- Everything stays local. Creating GitHub repos, pushing and publishing wait for Juan, each time.
- What Juan finds playing Teros' release candidate goes into Acequias, which shares its trail and daily.

## Release process (per game)

1. Game design doc in `docs/superpowers/specs/`, starting with its core moment (the `new-game` skill says how).
2. Build with TDD; tests, lint and the build check pass.
3. Signed AAB (Play App Signing) and web/APK builds for itch.io.
4. Store listings in es-419 and en-US: name, descriptions, icon, screenshots, feature graphic, and a gameplay clip ([docs/gameplay-clip.md](../../gameplay-clip.md)), all made in code like the game.
5. Privacy policy (required by Play even with no data collected) on the GitHub Pages site.
6. Content rating, target audience 13+, Data safety (no data collected).
7. Closed test with the standing tester group for 14 days; collect feedback.
8. Production on Play; publish on itch.io; make the repo public if it isn't yet. Every update after the first Play upload goes out with the kit's publishing tool (`tools/publish/publish.mjs`, the `release-game` skill).
9. Add the game to the kit's More games list, tag a kit release, sync it into the other games with their next update.

## Left to the builder

- Where the More games list lives in the kit and how a game marks itself as current.
- Whether the feedback email is a dedicated address (needed before the first release; never Juan's personal address).

## Decided with Juan

- **2026-11-21 Language:** Spanish (rioplatense, voseo) and English in every game and listing.
- **2026-11-21 Audience:** 13+ in Play Console, family-friendly content.
- **2026-11-21 Code sharing:** one repo per game plus a kit repo.
- **2026-11-22 Open source:** all repos public; each game links to its repo.
- **2026-11-22 Monetization:** donations (see Donations).
- **2026-11-22 Engine:** Godot for every game.
- **2026-11-22 Art:** banknote-engraving style or a pixel art version of it (choice pending).
- **2026-11-22 Brand:** Churrinche Games (replaces Electro Chicken).
- **2026-11-22 Skills:** every project includes the vetted skills.
- **2026-11-23 Licenses:** MIT for code, CC BY-NC 4.0 for art and sound, name and logo not licensed.
- **2026-11-24 Art direction:** banknote engraving after the bills' chibi vignettes (see Art direction); no pixel art, no carpincho.
- **2026-11-24 Colour and size:** one ink per drawing with no tints, each subject its own ink; a simple level of detail for 40 px and below.
- **2026-12-22 Traced engraving:** realistic subjects traced from photos replace the chibi look for new games; released games aren't redrawn (see Art direction). The ceibo is allowed again.
- **2026-12-22 Sound:** real recordings performed by Payada Sound Engine replace synthesis (see Sound).
- **2026-12-22 Next games:** Acequias, Chin, Telar and Sapo, to release candidates (see the batch section).
- **2026-11-30 Moneditas exception:** Moneditas (#2, the merge game) shows real Argentine coin and bill values, written small, on deliberately simplified pieces (one motif each, no portraits). Real layouts, portraits, BCRA marks, seals and security features stay forbidden. The rule holds for every other game. See `~/src/moneditas/docs/superpowers/specs/2026-11-30-moneditas-design.md`.

## Still open

- GitHub org created under the brand (recommended over a personal account).
- Payments profile and the Play tip jar (later).
- Feedback email address.
- INPI check for the name.
