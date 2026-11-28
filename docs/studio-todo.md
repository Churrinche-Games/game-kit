# Churrinche Games: to do

What's still open across the studio (the kit, the games, the site, the stores). Tick items off and
add new ones here; a game's own release steps live in its `docs/release-checklist.md`.

Last reviewed: 2026-11-28.

## Waiting on someone else

- [ ] **GitHub Sponsors approval** (applied 2026-11-27; github.com/sponsors/Churrinche-Games still
      redirects to the org page). When it's approved:
  - [ ] Push the unpushed commits in the site, Bichoku, the kit and `.github` (the Sponsors and
        Ko-fi links, the itch.io link on the site, the itch cover renderer).
  - [ ] Rebuild Bichoku's web build (`tools/export.sh web`) and upload it to itch.io with butler
        (`butler push build/web churrinche-games/bichoku:web`), so the game's Support links include
        Sponsors and Ko-fi.

## Juan (accounts and settings)

- [ ] `butler login` once on the Mac (opens the browser), so builds can be uploaded to itch.io.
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

- [ ] **Publishing tool**: one command that publishes a game to Google Play (bundle, release notes)
      and to itch.io (butler). Brainstorm first; a local Node script was the leaning.
- [ ] Release kit v0.5.5 with the template's new support links, and sync it into Bichoku.

## Bichoku

- [ ] Next Google Play update when there's something for players: bump `version/code` (to 2) and
      `version/name` in both Android presets, `tools/export.sh aab-release`, release notes in
      Spanish and English. 0.1.0 is tagged `v0.1.0`.
