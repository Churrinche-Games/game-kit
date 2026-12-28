# Churrinche Games: to do

What's still open across the studio (the kit, the games, the site, the stores). Tick items off and
add new ones here; a game's own release steps live in its `docs/release-checklist.md`.

Last reviewed: 2026-11-30.

## Waiting on someone else

- [x] **GitHub Sponsors approval** (applied 2026-11-27, approved 2026-12-21): the page is live at
      github.com/sponsors/Churrinche-Games. The site and the games' itch.io builds link to it.
  - [x] `.github` pushed (Sponsors and Ko-fi in `FUNDING.yml`).

## Juan (accounts and settings)

- [x] `butler login` once on the Mac (opens the browser), so builds can be uploaded to itch.io.
- [x] Play API access for the publishing tool (done 2026-11-30; checked read-only against Bichoku): a Google Cloud project with the Google Play Android
      Developer API enabled, a service account with a JSON key saved as
      `~/keys/churrinche-play.json` (back it up with the upload key), and that account invited in
      Play Console → Users and permissions with release permission for all apps.
- [ ] itch.io payouts: Settings → Payouts (PayPal) and the tax interview, so pay-what-you-want
      money reaches you; check the itch.io revenue share (default 10%, can be lowered).
- [ ] Ko-fi: check how to withdraw from PayPal to an Argentine account; open
      ko-fi.com/churrinchegames in a private window to see the page as visitors do.
- [x] GitHub org description: "Small, free, open-source games with Argentine animals."
- [x] **Sponsorships** turned on in all six public repos (2026-12-21), so the Sponsor button
      shows. A new repo starts with it off: Settings → General → Features.
- [x] Google Play developer page: the new header, `docs/brand/play-header-4096x2304.jpg` (made by
      `node tools/art/play-header.mjs`), and the description's "¡", saved on 2026-12-28. They are set in Play Console →
      Manage account → Developer account → Play developer profile (header: 4096x2304, up to 2 MB).
- [ ] Optional: itch.io profile (Edit theme): a short bio with links to the site and GitHub, the
      site's colours, and `docs/brand/banner-1500x500.png` as the header.

## Kit

- [x] **Publishing tool**: `tools/publish/publish.mjs` and the `release-game` skill (2026-11-30).
- [x] Kit v0.6.0 (the template's support links and `tools/export.sh`, the `release-game` skill),
      synced into Bichoku (2026-11-30). Push the tag with the other unpushed commits.
- [ ] **Gameplay clip recorder** (idea, 2026-12-02): a template tool that records each game's
      clip by the rules in [gameplay-clip.md](gameplay-clip.md) (a seeded demo scene, Godot's Movie
      Maker, ffmpeg to `build/store/clip-<lang>.mp4`). Try it by hand on Moneditas first; once it
      works, add a `gameplay-clip` skill for running it, and record clips for Bichoku and
      Moneditas.
  - [x] Hand-made test run on Moneditas (2026-12-02): `tools/clip.sh` in the game records
        `build/store/clip-es-419.mp4` and `clip-en-US.mp4` (1080×1920, 30 fps, H.264 + AAC, 20 s,
        about 30 s per language). The script is `tools/clip/clip_plan.gd` (tested in
        `tests/tools/test_clip_plan.gd`), the runner `tools/clip/clip.gd` + `clip.tscn`.
        **What worked:**
    - The plan as pure data with GUT tests for the rules: a seed, a start board, swipes at fixed
      times, captions in both languages; the tests check every swipe merges, the first merge
      lands before 3 s, the last swipe makes the payoff, 15–30 s, captions short and not
      overlapping. A throwaway script printing the board after each swipe found a good start
      board in two tries. A top-row cascade ($10 → $20 → $50 → $100, one swipe each) can't be
      spoiled by spawns: they can't land in a full row.
    - Driving the real game screen through what it already has: a save file for the start
      state, `swipe()`, `album_button()`, closing its `KitSheet`. No game code changed.
      `KitSound.clock` set to the clip's own time.
    - Movie Maker (`--write-movie x.avi --fixed-fps 30`) records the game's music and effects
      in the AVI. The audio is bit-identical between runs.
    - The scene and its script live in `tools/`, which the presets already exclude (checked:
      nothing of it in the web `.pck`). No `class_name`, so nothing reaches the class cache.
    - Captions in a `CanvasLayer` card (dark, paper text, the kit theme's font) in the top
      margin above the header.
    - The order: merges from 0.6 s, the $100 win card with fireworks, the card closed after the
      fireworks, then the album showing the new bill under "Completá el álbum".
    **What didn't, or needed a workaround:**
    - Movie Maker **ignores `--resolution`**: it records at the project's viewport size
      (720×1280). Fix: `clip.sh` writes a temporary `override.cfg` (viewport 1080×1920,
      `window/stretch/scale=1.5`, so the same 720×1280 layout renders sharper), removes it on
      exit, and the game's `.gitignore` lists it. The template tool should own this.
    - The AVI is MJPEG in full-range `yuvj420p`: ffmpeg must convert the range and matrix
      (`scale=in_range=pc:out_range=tv:in_color_matrix=bt601:out_color_matrix=bt709`) and tag
      BT.709. `editor/movie_writer/mjpeg_quality=1.0` is set in the override; not verified
      that it applies (the AVI's size barely changed). Recording a PNG sequence plus WAV would
      avoid the extra lossy step.
    - Homebrew's ffmpeg (4.4) was broken (missing `libunistring.2.dylib`); `brew upgrade ffmpeg`
      fixed it (9.1; it also upgraded `scrcpy`). The tool should check `ffmpeg -version` first.
    - Video is **not bit-identical** between runs: faint differences of a few levels at edges
      from about 1 s on, invisible to the eye; the cause wasn't found. "Same clip on every run"
      holds by eye, not by checksum.
    - Captions collide with game UI that comes and goes: the top caption covered the album's
      title, so a caption can be `low`. The template should let each caption say where it sits.
    - The win card opens on the same frame as the $100 merge, so the bill's own merge pop is
      hidden. Game-specific; a short delay before the win card would show it.
    - `tools/store.sh` starts with `rm -rf build/store`, which **deletes the clips**: run it
      before `clip.sh`, or have the template keep `clip-*.mp4`.
    - It needs a window, which opens on the screen for each language. **macOS stops drawing a
      covered window**: once focus went back to another app, `DisplayServer.window_can_draw()`
      turned false and Movie Maker repeated the last image while the sound went on, so the
      pieces looked frozen. Fix: `--always-on-top`, and the runner quits with an error the
      moment `window_can_draw()` is false. The template needs both; the skill should say not
      to switch Spaces or full-screen another app during a recording. A check worth adding:
      count changed frames (`ffmpeg -f framemd5`); a frozen clip has very few.
    **For the template and the skill:** generic: `clip.sh` (override, one recording per
    language, ffmpeg, a check of size, fps, length and audio), the caption overlay and a
    timeline runner that calls actions at times. Per game: the plan (start state, actions as
    callables on the game's screen, caption texts and positions) and its tests. The skill:
    run it, look at a contact sheet of frames in both languages, go through the table in
    gameplay-clip.md, then upload.
    - Listening found a real bug: the clip had **no music**, and neither does the released game
      (Play and itch.io). `KitSound.set_music` looped Moneditas' WAV, imported without a loop,
      over an empty range (`loop_end` 0): silence. Fixed in kit v0.7.2 and synced. The clip
      checks should include "music audible" (a spectrogram or `volumedetect` between effects),
      not only "has an audio stream".
    Still open: Juan to watch both clips with sound and judge them; upload once the channel
    exists; Bichoku's clip.
  - [x] Juan: a YouTube channel for the studio, Churrinche Games (2026-12-02).
  - [x] YouTube uploads (2026-12-02): `tools/publish/youtube-auth.mjs` (one sign-in as the brand
        channel; Desktop OAuth client in `~/keys/churrinche-youtube-client.json`, refresh token in
        `~/keys/churrinche-youtube-token.json`; the consent screen is "In production", unverified,
        so the token doesn't expire) and `tools/publish/youtube-upload.mjs <game> [--lang]
        [--privacy] [--plan]` (`build/store/clip-<lang>.mp4` with `docs/store/clip.<lang>.txt`).
        Moneditas' clips are up as unlisted (links in its `docs/store/youtube.md`).
  - [ ] The audit: Google's docs say uploads from unverified API projects are locked private,
        but unlisted uploads stayed unlisted after processing (2026-12-02). Keep an eye on them;
        if they ever flip to private, send the "YouTube API Services – Audit and Quota Extension"
        form (a studio privacy page covering the tools helps).

## Bichoku

- [x] 0.2.0 released with the publishing tool (2026-12-01; its first real run): More games and the
      kit's fireworks. Play live after Google's review.
  - [ ] Now that the tool has pushed to itch.io (Juan): butler creates a new `web` upload beside the one uploaded by
        hand. In the game's Edit page, tick "This file will be played in the browser" on the new
        one (with the same embed settings: 540×960, mobile friendly, fullscreen button) and delete
        the old upload. Later pushes replace the `web` upload in place.
- [x] Kit v0.7.1 synced (2026-12-01): the win fireworks are the kit's `KitFireworks`, and Ajustes
      has More games (lists Moneditas). Players get both with the next update.

## Moneditas

- [x] Released 2026-12-01: Google Play (`com.churrinche.moneditas`) and itch.io (web only);
      `released` in `KitGames` since kit v0.7.1.
- [x] 0.1.1 released 2026-12-02 with the publishing tool: the music (silent in 0.1.0; kit v0.7.2).
      Play live after Google's review.

## Teros

- [x] Its new sound, made with Payada, is approved on the listening page (2026-12-22), local only.
- [x] The double bass is in tune (Payada 0.3.0), approved by Juan (2026-12-22). The app builds
      and store clips have it too. Acequias' sound has the same correction.
- [x] Juan heard it in the game on his phone, in the web build (2026-12-22): fine.
- [x] Test AAB, web build and both store clips remade with the final sound (2026-12-22).
- [x] New birds (2026-12-22): traced adults, the earlier tero in brown as the chick; icon, store
      graphics and clip rebuilt. App builds (test AAB, web) rebuilt with them, the new sound and the
      tutorial.
- [x] Tutorial (2026-12-22): a guided first board on first launch and from How to play, free
      Next step on boards 1–8, automatic light footprints. Store screenshots and clips redone.
- [x] Juan tried the tutorial, sound and music on the web build (2026-12-22): approved.
- [x] On itch.io (public 2026-12-23), GitHub, and its privacy policy on the site.
- [x] On Google Play, in production (2026-12-23).
- [x] Installed from Play on Juan's phone (2026-12-26): works and sounds fine.
- [x] More games: a page of the site lists it, for every game (2026-12-28).
- [x] The 10×10 boards (nest 106 on) work on Juan's phone (2026-12-22): they stay.

- [ ] With its next kit sync (v0.10.0 or later): delete its `tools/art/trace.mjs` and import `tracer`,
      `frame` and `spot` from the kit's `art/trace.mjs`. `tests/tools/test_art.sh` must still pass (its
      eye, `part` and `light` may differ slightly from the kit's).

## More games on the site

- [x] The seven games' updates with kit v1.0.0 are published (2026-12-28): Bichoku 0.2.1, Moneditas 0.1.2; Chin,
      Comealfajores, Teros, Acequias and Telar 0.1.1. Play live after Google's review.

## The December 2026 batch

**Picking this up? Start with [handoff.md](handoff.md)** (2026-12-25).

Designs approved and reviewed 2026-12-22; how they're built: the batch section of the
[portfolio design](superpowers/specs/2026-11-21-portfolio-design.md).

- [x] **The sound engine (Payada) and the art engine come first** (Juan, 2026-12-22). Both are done, and
      Teros and Acequias use them.
  - [x] The art look is settled (2026-12-22): traced engraving, in the portfolio design's Art direction.
        The kit has the tracing helpers and the reference; the `game-art` skill says how to use them.
        **The art engine is done**; what each game draws is that game's work.
- [x] Acequias: playable version, plain shapes and no sound (2026-12-22, `~/src/acequias`, local only).
  - [x] Juan played it (2026-12-22): works as a first pass. Next: final art and sound, once the engines are ready.
  - [x] Art approved and in the game (2026-12-22). Left for the release candidate: Juan plays it on a phone, looking at the small vines.
  - [x] Sound made with Payada and in the game (2026-12-22): a tonada, and effects of wood, water and leaves. Juan: "fine for now".
  - [x] Icon (Juan's choice: a vine where a channel ends), win facts with their sources, store graphics, texts, clip and builds (2026-12-22). Next: `~/src/acequias/docs/release-checklist.md`.
- [x] Chin: playable version, plain shapes and no sound (2026-12-22, `~/src/chin`, local only).
  - [x] Juan played it (2026-12-23): the mechanics are fine. The practice, the Chin and "nobody can play" were polished the same day.
  - [x] Art (2026-12-23): criollo deck (sun, mate, facón, club), four engraved rivals, their paws, the blue tear. Juan: "very good, I like it very much".
  - [x] Sound made with Payada and in the game (2026-12-23): a malambo and the table's effects.
  - [x] Effects, clearer medals and the icon (your hand against the puma's paw); Juan is fine with the sound (2026-12-23).
  - [x] Release candidate (2026-12-23): store graphics, screenshots, texts, clip and builds.
  - [x] Android build on Juan's phone (2026-12-25): icon, smoothness and sound are fine, but some slaps felt lost. Now every slap that doesn't count says why.
  - [x] The slaps feel right, progress is kept, the back button is fine (2026-12-25).
  - [x] Out on Google Play, itch.io and the site (2026-12-26); Juan installed it from Play: works and sounds fine.
- [x] Telar: playable version, all twelve weavings, plain shapes and no sound (2026-12-23, `~/src/telar`, local only).
  - [x] Juan played it and saw the art (2026-12-23): taps instead of two buttons, hints that only explain, the llama beside the loom.
  - [x] Sound made with Payada and in the game (2026-12-23): a slow huayno and the loom's effects.
  - [x] Juan approved the sound, playing on a phone (2026-12-24).
  - [x] Release candidate (2026-12-24): the icon (the woven llama), store graphics, screenshots, texts, clip and builds.
  - [x] The llama wears the cloth in progress, not the last one (Juan, 2026-12-25); store screenshots redone.
  - [x] The 10×10 cells stay and the store material is approved (Juan, 2026-12-25). Rows and columns made easier to follow; the clip remade, solving by logic.
  - [x] Android build on Juan's phone (2026-12-25): icon, smoothness and sound are fine.
  - [x] Progress kept and the back button: fine (2026-12-25).
  - [x] Out on Google Play, itch.io and the site (2026-12-26); Juan installed it from Play: works and sounds fine.
- [ ] Sapo: the throw is built (2026-12-23, `~/src/sapo`, local only), with three feels to compare.
  - [x] Juan tried it (2026-12-24): too flat, no reason to go on, the mill belongs in front of the toad. Rebuilt the same day: deep view, a real table's layout, matches against a rival, slow motion.
  - [x] Real 3D and real physics seen as a flat engraving, a real toad, mouths that open, the toad in the middle with four holes behind it (2026-12-24). The throw is fitted to Juan's 36 recorded flicks.
  - [ ] Juan says whether they want a rematch: then the full game (rivals, challenges, screens) is designed.
