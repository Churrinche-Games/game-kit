# Acequias: design

Date: 2026-12-22. Status: waiting for Juan's approval.

Choices marked *(my call)* are Claude's proposals; Juan can overrule any of them. The [portfolio design](2026-11-21-portfolio-design.md) governs everything not said here, including how this batch is built.

## Intent

A calm puzzle about bringing water to a Mendoza vineyard. The field is full of channel pieces turned the wrong way; you turn them until the water from the mountains reaches every vine. The genre is known (rotate the pipes). What's ours is the place: the acequias that made a desert green, and a vineyard that comes alive as you solve it.

## Core moment

You turn the last piece, the water runs down every channel, and the dry vines turn green one after another and fill with grapes.

Clip test, muted, 15 seconds: a half-dry field; three turns, each sending water further; the last turn; the whole vineyard greens.

## Goals

- The first board is solved without reading anything.
- Every turn shows its effect at once: connected channels carry water, the rest are dry.
- Every board has exactly one solution, reachable by logic.
- A reason to play one more (the trail) and to come back tomorrow (the daily).

## Non-goals (first release)

- Move limits, timers, scores, stars, leaderboards.
- Sluice gates and water shares, crossing channels, several water sources.
- Generating boards on the device; sharing; notifications.

## Anti-goals

- Looking like plumbing: no pipes, valves or metal.
- A wet/dry difference that can only be seen by colour.
- Water that is slow to watch or blocks the next tap.
- A player stuck on a board with no way forward.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **Turn channel pieces** | Learned in one tap, easy to check by code; a known genre | **Chosen** (Juan, 2026-12-22) |
| Open and close sluice gates to give each vine its share | More original; needs a prototype to know if it's fun | Rejected for now |
| Boards made on the device | Endless; would make the daily depend on the generator's version | Rejected *(my call)*, as in Teros |

A throwaway test (200 random full boards per size) found one solution in 100% of 4×4 boards, falling to about 90% at 9×9, and 74–99% needed no trial and error. Making boards in advance is therefore cheap. It did not test boards with rocks.

## Rules

- The board is N×N. Each cell holds a channel piece (end, straight, bend or T) or, from the 6×6 boards on, sometimes a **rock** with no channel. Four-way crosses are not used.
- One piece is the **toma**, where the water comes in. Every end piece is a **vine**, unless it is the toma.
- **Tap** turns a piece 90° clockwise. **Long press** pins it, so it can't be turned by accident; long press again frees it.
- Water fills everything connected to the toma, updated on every turn. Two pieces connect only if both open towards each other.
- **Solved** when every piece has water. The pieces have exactly as many ends as a network without loops needs, so a fully wet board has no leaks and no loops.
- Undo is unlimited; Restart asks first. No turn is counted or punished.

## Logic, grades and hints

One solver checks uniqueness, grades the board and gives the hints. It tries these in order:

| # | Technique | Example hint |
|---|---|---|
| 1 | The edge, a rock or a settled neighbour leaves one position | "Contra el borde, esta pieza va de una sola manera." |
| 2 | Any other position would close a loop or cut off part of the field | "Así el agua daría vueltas en círculo." |
| 3 | One position leads to a contradiction a few steps later | "Si va así, esta vid se queda sin agua." |

Grades: **easy** needs 1, **medium** 2, **hard** 3. The hint lights the piece and says why; tapping it again turns it and pins it. If a pinned piece is wrong, the hint points there first. Hints are unlimited. Solving without hints earns a bunch of grapes on the trail.

## Trail and daily *(my call)*

**Trail: 100 boards.** Solving one opens the next; published boards never change.

| Size | 4×4 | 5×5 | 6×6 | 7×7 | 8×8 | 9×9 |
|---|---|---|---|---|---|---|
| Boards | 6 | 14 | 20 | 25 | 20 | 15 |

Grades rise within each size, with an easier board after each hard one.

**Daily:** the same system as Teros: 728 boards shipped, a list that starts on Monday 2027-01-04 and repeats, the device's local date, a month calendar, and a streak that never nags. Sizes: Monday 5×5, Tuesday and Wednesday 6×6, Thursday and Friday 7×7, Saturday 8×8, Sunday 9×9 and hard.

The trail, daily, streak and calendar logic is copied from Teros and adapted, not moved to the kit. If a third game needs it, it becomes a kit piece.

## Screens

Portrait 720×1280, same frame as Teros.

```
 Acequias                 (♪) (⚙)      ←  Finca 34           (♪) (⚙)
 ┌─────────────────────────────┐        ┌─────────────────────────────┐
 │ El riego de hoy  mar 22 dic │        │   ▲ the Andes, with snow    │
 │ 6×6        Racha: 4 días    │        │   │ toma                    │
 │ [ Jugar ]     [ Calendario ]│        │         N×N field           │
 └─────────────────────────────┘        │                             │
   the trail: fincas along one          └─────────────────────────────┘
   long acequia, green when solved       Vides con agua 7/12
 [ Seguir: finca 34 ]                    [↶ Deshacer] [Pista] [⟲ Reiniciar]
```

- **First launch** opens board 1 directly. Boards 1–3 teach turning, that everything must be wet, and pinning, in one line each.
- **Win:** the water and the greening take about 2 seconds, skippable. Then a sheet with a drawing, a short fact and "Siguiente finca".
- Settings, language, About, More games, Feedback and Support come from the kit. Android back works as in Teros. On the web, arrows move, Space turns, P pins, H hints, U undoes.
- Every change is saved, per board.

## Art

- Engraving style. The companion is a **young pichiciego**, the tiny armadillo of the Mendoza plains *(my call)*. It pops out of the ground on the win.
- Dry channels are cracked bare earth; wet ones have flowing engraved lines and a dark edge, so the difference survives greyscale. Vines have two states with different silhouettes: bare and leafy with grapes.
- **Art sheet for Juan:** a 5×5 half solved, a 9×9 solved, both at phone size and in greyscale, plus the pichiciego.

## Sound

A wooden clunk per turn, a trickle that grows with the share of wet channels, a rising run of notes as the vines green. Music: a calm loop with a cueca or tonada feel *(my call)*, original.

## Text and facts

The win facts are few, and each is checked against a source before release. They credit the Huarpe people, whose channels the colonial network was built on.

## Testing

- Rules, water, solver, dates, streak and saves are pure scripts, written test first.
- One test goes through every shipped board: right piece counts, one solution, stored grade right, start position not solved, none repeated.
- The board script is seeded: the same seed rebuilds the same file.

## Left to the builder

How often rocks appear (after testing that they keep boards unique), timings, file layout, the final order of the trail within the rules above.
