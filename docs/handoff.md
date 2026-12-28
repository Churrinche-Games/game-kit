# Handoff: the December 2026 batch

Written 2026-12-28, for whoever picks this up next. The checklist is in [studio-todo.md](studio-todo.md); each
game's `CLAUDE.md` and design have the rest. Update or delete this file when it stops being true.

## Where things stand

- **Acequias, Chin and Telar 0.1.0 are out:** Google Play, itch.io and the studio's home page. Juan installed them from
  Google Play: they work and sound fine.
- **More games** now opens a page of the site, https://churrinche-games.github.io/mas-juegos/ (live; repo
  `churrinche-games.github.io`, folder `mas-juegos/`), so new games show up without updating the old ones. **Its address and
  its options (`game`, `store`, `lang`) can never change.** No donations there, nor links to the home page. Kit v1.0.0 has it.
- **Seven updates carry it,** committed locally with their release notes. Juan saw the plan of all seven.

| Game | Version | State |
|---|---|---|
| Chin | 0.1.1 | Juan said yes on 2026-12-28: see the note below |
| Bichoku | 0.2.1 | waits |
| Moneditas | 0.1.2 | waits |
| Comealfajores, Teros, Acequias, Telar | 0.1.1 | wait |

**Chin:** if `gh release view v0.1.1 -R Churrinche-Games/chin` finds it, it's published. If not, run `publish.mjs` for it again:
it skips the steps already done.

## Next, in order

1. **Try More games for real in Chin 0.1.1:** on itch.io, that the button opens the page in a new tab; Juan, on the phone
   with the update from Google Play, that it opens the browser.
2. **Then ask Juan for a yes to publish the other six,** with `publish.mjs` (the `release-game` skill). They want to type the key's
   password only once for the six: one card (file delivery), one command that runs the six and deletes the file at the end.
3. **Sapo** (below).

## Working with Juan

- Push, publish, send for review and spend only with a yes, each time. End a question like that in its own paragraph.
- Routine boxes of the Play Console (policies, export laws, IARC): tick them; new terms: ask.
- **A Play commit through the API sends everything waiting to review.** `listing.mjs` stops unless `--review`; for a new app
  use it only while the Console says the review is locked ([play-first-release.md](play-first-release.md)).
- The Play Console and itch.io are signed in, in the T3 browser. In the Console, small arrows open the closed sections, and
  pop-ups can cover a button: check on a fresh page that a save stuck.
- A new itch.io page: copy Teros' settings; the description comes from the game's `docs/store/itch.md`.

## Sapo: `~/src/sapo`, branch `engraved-look` (`35188bc`), no GitHub repo

Only the throw and a match against a rival. Design and playtest decisions:
`docs/superpowers/specs/2026-12-23-sapo-design.md` ("First try on a phone").

**Sapo** (Juan hasn't played `35188bc`, the table with the toad in the middle)
1. Does the new table feel fair, the rival included?
2. When a match ends, do they want another? This decides whether the full game is built.
3. Is the engraved look the final one? They like it, but haven't said so outright.

If the answers are yes: merge `engraved-look` into `main`; balance the points from real throws; design the full game (several
rivals, challenges, screens) and get it approved; then the toad's gulp and blink, the vine, the rivals' portraits, music,
icon and store material. Its few sounds are a first version, not approved. **Before it is released,** remove `_note()` from
`src/screen/try_page.gd`: it sends every flick to the test server. It needs kit v1.0.0 (see the CHANGELOG).

## Putting a game on Juan's phone

Phone and computer on the same Wi-Fi. Run each server in the background; it prints its address.

```sh
tools/export.sh web && tools/export.sh apk                          # in the game
python3 tools/try/serve.py ~/src/<game>/build/web 8003              # the web build (HTTPS)
python3 tools/try/serve.py --http ~/src/<game>/build/android 8002   # then open /<game>.apk
node tools/try/web-shots.mjs https://localhost:8003 <out prefix> 140,258 300,262   # does it run? (Node 26)
```

- The phone warns about the certificate once: go on anyway. Godot's web builds need HTTPS.
- **Telar with every weaving open**: copy the repo to a temporary folder
  (without `.git`, `.godot`, `build`), run `patch -p1 < tools/try/unlocked.patch` there, export and serve
  that copy. It keeps its own save file. Never apply the patch in the repo.
- **Sapo's throws are recorded** when it's played from `serve.py`: each one is a request,
  `/flick_<speed>_<angle>_<whole>_<long>_<target>`, in the server's output. Save that output, add the new
  throws to `tools/sim/real_flicks.json`, and `tools/sim/replay.gd` throws them all again on the table
  as it is.

## What we learned

- **Judge feel with Juan's real play.** A simulated finger said Sapo was easy; Juan missed 19 of 24, then
  12 of 12. On the current table their 36 recorded flicks go in 52% of the time (11% before), about 2,000
  points a match; the fox makes about 1,050. That is a replay, not Juan playing the new table.
- Juan judges sound inside the game, on the phone, more than on Payada's listening page.
- Hints explain and never play for you; fewer buttons are better; no messages to explain a decoration.
- A drawn, faked flight felt wrong however it was tuned; real physics felt right at once.
