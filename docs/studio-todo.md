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

## Bichoku

- [ ] Next update when there's something for players: write the release notes in
      `docs/store/release-notes/<version>.<lang>.txt` and release with the publishing tool (the
      `release-game` skill). 0.1.0 is tagged `v0.1.0`; the first real run of the tool.
  - [ ] After that first run on itch.io: butler creates a new `web` upload beside the one uploaded by
        hand. In the game's Edit page, tick "This file will be played in the browser" on the new
        one (with the same embed settings: 540×960, mobile friendly, fullscreen button) and delete
        the old upload. Later pushes replace the `web` upload in place.
- [ ] With the next kit sync (v0.7.0 or later): replace `src/screen/fireworks.gd` with the kit's
      `KitFireworks` (pass the bright animal inks), and add a More games entry to Ajustes
      (`KitPages.more_games`) once Moneditas is released.

## Moneditas

- [ ] Being built (`~/src/moneditas`, design 2026-11-30). When it's released, set `released` to
      true for it in the kit's `KitGames`, tag the kit and sync it into both games.
