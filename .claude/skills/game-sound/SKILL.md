---
name: game-sound
description: Use when a Churrinche game needs music or sound effects made, changed, balanced or approved, or when Juan says a sound is wrong, too loud, artificial or missing.
---

# Game sound

Every sound is performed from real recordings by Payada Sound Engine, in `~/src/payada-sound-engine`. **Read `~/src/payada-sound-engine/docs/guide.md` first and follow it:** it has the steps, tested examples, what Juan's ears have approved, and every instrument and sound there is to play.

## The rules that matter most

- **You can't hear it; Juan can.** `payada check` finds mistakes, never taste. Nothing is done until Juan approves it on the listening page. Never swap an approved recording or instrument without them hearing the new one.
- **Never synthesize** to fill a gap in the library. Add a real recording (the guide says how, and which licenses are allowed), or ask Juan to record one with a phone.
- **Look for Juan's notes before changing anything:** `sound/notes.json` and `sound/mix.json`.
- Released games (Bichoku, Moneditas, Comealfajores) keep their sound until Juan says yes to changing that game.

## In the game

- `KitSound.add_takes(&"step", [step_1, step_2, …])` for an effect with several takes: `play(&"step")` picks one, never the same twice in a row. `add_effect` is for a single one, and `set_music` loops the song.
- Takes that mean something in order (a scale of chirps, one per chick) are separate effects, not takes.
- Two switches, music and effects, saved by the game.
- Copy `~/src/teros/tests/tools/test_sound.sh` and change its names, so the finished files can't drift from their recipes.
