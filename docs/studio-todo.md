# Churrinche Games: to do

What's still open across the studio (the kit, the games, the site, the stores). Tick items off and
add new ones here; a game's own release steps live in its `docs/release-checklist.md`.

Last reviewed: 2026-11-30.

## Waiting on someone else

- [ ] **GitHub Sponsors approval** (applied 2026-11-27; github.com/sponsors/Churrinche-Games still
      redirects to the org page). When it's approved:
  - [ ] Push the unpushed commits in the site, Bichoku, the kit and `.github` (the Sponsors and
        Ko-fi links, the itch.io link on the site, the itch cover renderer).
  - [ ] Rebuild Bichoku's web build (`tools/export.sh web`) and upload it to itch.io with butler
        (`butler push build/web churrinche-games/bichoku:web`), so the game's Support links include
        Sponsors and Ko-fi.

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
- [ ] GitHub org description (still empty), e.g. "Small, free, open-source games with Argentine
      animals."
- [ ] Tick **Sponsorships** under Settings → General → Features in `bichoku` and `game-kit`, so
      the Sponsor button shows.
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
  - [ ] Juan: a YouTube channel for the studio (the clips' home for Play and Shorts).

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
