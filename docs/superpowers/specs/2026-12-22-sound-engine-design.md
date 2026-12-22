# Fogón: a sound engine for all projects (design)

Status: **for Juan's approval.** Nothing is built. When approved, this file moves to the engine's
own repo. "Fogón" (the campfire where someone always has a guitar) is a working name *(my call)*.

## Intent

Our sounds are made by a tiny synthesizer, and they sound artificial. Juan wants them to feel
"more organic, more real", from a tool that serves the Churrinche games and every other project in
`~/src`.

A listening test (2026-12-21/22) compared Teros' current milonga and footsteps with versions made
from real recordings. What it taught us:

| Juan heard | So the engine needs |
|---|---|
| Real guitar vs the current one: "a big difference" | Recordings of real instruments, played by a "performer" |
| Bass and drum added: "still lacks something, similar" to guitar alone | Arrangements: sections, instruments that take turns |
| Real footsteps: "better direction", still lacking | Layered effects: several recordings per sound, varied each time |
| Accordion and steps too loud | Balance set by ear, with the music playing, by Juan |

The approved balance is the reference: `game-kit/build/sound-test/10-together.wav` (local only).

## Goals

- Music and effects that sound like people, instruments and things, not like a synthesizer.
- One tool for all projects: Godot, Unity and web. No Churrinche branding, no Godot dependency.
- Juan can judge and balance sounds himself, without a music background.
- Everything can be rebuilt from scripts, and every recording's license is known.

## Not goals

- Playing or composing sound live inside a game. Projects get finished audio files.
- A music program with a piano roll or timeline. Songs are written as code, by Claude.
- AI-generated audio.
- Changing the sound of released games. Each one is a separate job, with Juan's yes.

It has failed if the sounds are "correct" but Juan still calls them artificial, or if using it in a
new project takes more than one small folder and one command.

## Approaches considered

1. **Real recordings plus a performer (Juan's pick).** The surest way to sound real. Needs a sample
   library and license care.
2. **Modelled instruments (Faust).** Small and flexible, but the likeliest to still sound
   artificial. Not in the first version; the fallback for an instrument nobody has recorded.
3. **Musicians record each song.** The most real, but slow and costly per song. The engine accepts
   a finished recording as a part, so it stays possible for a special song.

Existing tools don't fit whole: genny has no license, plinkfx only does effects, and Csound and
Faust are languages for making sound, not for performing and mixing recordings.

## What it is

A repo at `~/src/fogon` (Node 26, TypeScript, tests with Vitest) with four parts.

### 1. The library: recordings

- A lock file lists every recording: source address at a fixed version, checksum, license, author.
  A command downloads them to a folder git ignores. Only the files we use, not whole libraries.
- **Allowed:** CC0 and public domain; CC BY and written permission from the author, with credit;
  Juan's own recordings. **Never:** non-commercial, share-alike, unclear or missing licenses.
- Each build writes the project's sound credits from the lock file.
- Recordings are corrected on loading: tuning, late starts and uneven volume. (The test's guitar
  had notes up to 18 cents sharp and up to 41 ms late.)
- **First instruments:** nylon guitar and button accordion (FreePats), plucked double bass
  (Sneakybass), bass drum, frame drum and shakers (VCSL), all CC0; grass steps (Kenney, CC0).
- **To look for:** a better guitar with soft and strong plucks, and a real bombo legüero (the test
  used an orchestral drum). Bandoneón: Jörg Bleymehl's allows use in music and software; keep a copy
  of that permission before using it.
- Juan can record sounds with a phone (dry grass, plates, coins); they're added the same way.

### 2. The performer: music

- A song is a script: chords, tune, sections, and who plays what in each section.
- Each instrument plays like a hand would: varied touch and brightness, small timing drift, phrases
  that breathe, strings that stop when reused, never the same recording twice in a row, grace notes.
- Songs share one room. They loop with no gap or click, and randomness is seeded.
- **Arrangement rule:** songs have at least two contrasting sections, and every instrument has its
  own part. Adding one that only doubles another isn't an arrangement.
- Argentine rhythms are reusable patterns, added as songs need them: milonga first.

### 3. The layers: effects

- An effect is a script that stacks recordings (a step: weight, heel, toe, stalks brushing) with
  small random differences, and writes several takes.
- The current synthesizer's sources stay available as layers, for sounds nothing real makes.

### 4. The listening page

A local page (Vite, React, Tailwind, like Juan's other apps), opened with one command:

```
 Teros                                        [ Speakers: normal | phone ]
 ♪ Milonga     ▶ ───●────────── 0:12 / 0:36    ( now | last approved )
   Guitar  ────●──   Accordion ──●────   Bass ───●───   Drum ──●────
 Effects (tap while the music plays)
   [ Step ]  ──●────    [ Scream ] ────●──    [ Win ] ─────●─
   Note: "the scream is too sharp"                              [ Save ]
```

- Sliders change volume at once. **Save** writes them to the project, and the next build uses them.
- What the page plays is what the build makes: both add up the same finished parts, so the engine
  uses no effect that depends on the full mix (such as a compressor).
- "Now / last approved" compares versions at the same loudness. "Phone" imitates a small speaker.
- A note per sound, saved to the project, where Claude reads it.
- Optionally opens to the home Wi-Fi, to listen on a real phone. Off by default.

## In a project

```
sound/
  sound.json     engine version, where the files go, formats
  music/*.ts     songs
  effects/*.ts   effects
  mix.json       volumes, written by the listening page
  notes.json     Juan's notes, written by the listening page
```

Commands: `fogon init`, `fogon samples`, `fogon build`, `fogon check`, `fogon listen`.

- **Finished files are committed in the project**, so nobody needs the engine to run or build a game,
  and a new engine version never changes a project until it's rebuilt.
- `sound.json` names the engine version. A different major version refuses to build.
- Built-in recipes and recordings stay in the engine; a game's own songs and effects stay in the game.
- **Formats:** effects in WAV, music in OGG at 44.1 kHz stereo; mono for sounds placed in 3D
  (Unity); MP3 as an option for the web. An OGG of the 36-second milonga should be well under 1 MB;
  the WAV is 6.4 MB.
- OGG needs `vorbis-tools` from Homebrew: this Mac's `ffmpeg` has no good OGG encoder.

## Checks

Claude can't hear, so `fogon check` measures what can be measured, and fails the build on:

- notes out of tune, clipping, clicks at the loop point, silence, a missing or disallowed license;
- loudness off target: music at -21 LUFS. Effects are set against the music: Teros' approved step is
  16 LU below it;
- one instrument far louder than the rest, or a sound that a phone speaker would lose.

These catch mistakes. Only Juan's ear approves a sound.

The same script, engine version and machine give identical audio; another machine may differ
inaudibly.

## Order of work

1. **First version (this design):** the engine, the listening page, and all of Teros' sound: the
   milonga and every effect. Done when Juan approves it on the listening page and in the game on
   his phone.
2. **Kit:** `KitSound` learns to pick among several takes (its music player already loops OGG); the
   template and `new-game.sh` use the engine; the portfolio design's Sound section is updated.
   `synth.mjs` stays until every game has moved.
3. **Released games,** one at a time, each with Juan's yes: Bichoku, Moneditas, Comealfajores.
4. **Other projects** when they need it: ¡Pasala!, Blindstep, Birdwatcher Witness, web apps. This may
   add long ambiences and more formats.

For step 1, Teros picks among step takes itself, as it already does with the tero's screams.

## Left to the builder

File layout inside the engine, script format, the room's sound, how many takes per effect, the
page's exact look, and Teros' other effects (within "real recordings, layered, quieter than the
music").

## Decided by Juan

- **2026-12-22 Priority:** this engine and the art engine come first; the games wait. So Teros isn't
  released until it has its new sound (and its store clip is recorded again).

## Open for Juan

- **The name:** something from Argentine music plus "sound engine", so it's clear which tool it is.
- **Public or private:** it starts as a local repo. Publishing it (MIT) would let others rebuild
  Churrinche's open-source sounds. It can be decided later.
