# Handoff: the December 2026 batch

Written 2026-12-25, for whoever picks this up next. The checklist is in [studio-todo.md](studio-todo.md);
each game's `CLAUDE.md` and design have the rest. Update or delete this file when it stops being true.

## Where each game stands

**2026-12-26:** Acequias, Chin and Telar 0.1.0 are out: Google Play (Juan installed them from there: they work and sound
fine), itch.io and the studio's home page. 

**2026-12-28, More games:** it opens a page of the site (`/mas-juegos/`, live; its address and options can never change), so
new games show up without updating the old ones. Kit v1.0.0 is tagged locally, not pushed. The seven games have it, with
release notes, committed locally: Bichoku 0.2.1, Moneditas 0.1.2, the others 0.1.1. Publishing them needs Juan's yes to the
plan (`publish.mjs`). A new game: a row at the top of the page (the site's README). After that, Sapo.

Acequias, Chin and Telar are public on GitHub since 2026-12-25 (`Churrinche-Games/acequias`, `chin`, `telar`),
with Juan's yes, and the kit's `main` was pushed the same day. Their privacy pages are live
on the site since the same day. No store has them yet: next is Google Play, one game at a time, Acequias first.
Sapo has no GitHub repo. Pushing needs Juan's
yes, each time.

| Game | Repo, commit | State | Waiting for |
|---|---|---|---|
| Acequias | `~/src/acequias`, `main` `d6417a4` | release candidate | Google Play (its checklist, step 3) |
| Chin | `~/src/chin`, `main` `70d1cb9` | release candidate; the slap changed on 2026-12-25 | Google Play (its checklist, step 3) |
| Telar | `~/src/telar`, `main` `cf59694` | release candidate; rules, art, sound and icon approved | Google Play (its checklist, step 3) |
| Sapo | `~/src/sapo`, branch **`engraved-look`** `35188bc` | only the throw and a match | the answers below |

Juan ran the Android builds of Acequias, Chin and Telar on their phone (2026-12-25): icons, smoothness and
sound are fine.

## What Juan has to answer

**Acequias, Chin and Telar:** the phone test passed (2026-12-25): icons, smoothness, sound, progress kept,
back button, and Chin's slaps, which now always get an answer. Next: Juan's yes to publish, step by step.
`build/android/chin.aab` and `telar.aab` are from before the last changes: the release build replaces them.

**Telar,** settled on 2026-12-25: the 10×10 cells stay, and Juan approved the store material and the remade clip's pace (it solves its paño by logic). Changed the same day, after they played: the llama wears the cloth in progress; rows and columns
are easier to follow (bands behind the numbers, clearer lines, the finger's whole row and column lit); long
titles shrink instead of being cut. Juan finds the rows and columns "a little better"; if they come up again, carry the
bands on faintly across the board. `build/android/telar.aab` is from
before them: the release build replaces that file.

**Sapo** (Juan hasn't played `35188bc`, the table with the toad in the middle)
1. Does the new table feel fair, the rival included?
2. When a match ends, do they want another? This decides whether the full game is built.
3. Is the engraved look the final one? They like it, but haven't said so outright.

## What comes next

- **Acequias, Chin, Telar:** once the phone test is fine, follow each `docs/release-checklist.md`, with
  Juan's yes for each step. The first Play release goes by [play-first-release.md](play-first-release.md).
- **Sapo,** if the answers are yes: merge `engraved-look` into `main`; balance the points from real
  throws; design the full game (several rivals, challenges, screens) and get it approved; then the
  toad's gulp and blink, the vine, the rivals' portraits, music, icon and store material. Its few sounds
  are a first version, not approved.
- **Before Sapo is released,** remove `_note()` from `src/screen/try_page.gd`: it sends every flick to
  the test server.
- Small cleanup: the faces "startled" and "lament" in Chin's `tools/art/rivals.mjs` aren't used.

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
