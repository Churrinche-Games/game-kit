# Handoff: the December 2026 batch

Written 2026-12-25, for whoever picks this up next. The checklist is in [studio-todo.md](studio-todo.md);
each game's `CLAUDE.md` and design have the rest. Update or delete this file when it stops being true.

## Where each game stands

Nothing of the batch is pushed or published, and the four games have no GitHub repo yet. The kit's
`main` also has unpushed commits. Pushing needs Juan's yes, each time.

| Game | Repo, commit | State | Waiting for |
|---|---|---|---|
| Acequias | `~/src/acequias`, `main` `d6417a4` | release candidate | Juan tries the Android build |
| Chin | `~/src/chin`, `main` `b9c99b7` | release candidate, all approved in the browser | Juan tries the Android build |
| Telar | `~/src/telar`, `main` `22ca41f` | release candidate; rules, art, sound and icon approved | the three answers below |
| Sapo | `~/src/sapo`, branch **`engraved-look`** `35188bc` | only the throw and a match | the three answers below |

No Android build of the four has been tried on a real phone yet.

## What Juan has to answer

**Telar**
1. Are the 10×10 cells comfortable to tap (weavings 6 and on)? If they're too small: 8×8, and seven
   cloths are redrawn.
2. The Android build: icon, smoothness, sound, and that progress is kept after closing it.
3. The final store material in `build/store/`: icon with the whole llama, clip, banners, screenshots,
   and the names "Telar: nonogramas tejidos" and "Telar: Woven Nonograms".

On 2026-12-25 Juan was playing it and noticed the llama wore the wrong cloth when a paño was finished.
Now it wears the one in progress; Juan hasn't seen the change yet. `build/android/telar.aab` is from before
it: the release build replaces that file.

**Sapo** (Juan hasn't played `35188bc`, the table with the toad in the middle)
1. Does the new table feel fair, the rival included?
2. When a match ends, do they want another? This decides whether the full game is built.
3. Is the engraved look the final one? They like it, but haven't said so outright.

**Acequias and Chin:** the Android build, as in Telar 2.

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
- **Telar with every weaving open** (for the 10×10 question): copy the repo to a temporary folder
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
