# Acequias: design

Date: 2026-12-22. Status: approved by Juan 2026-12-22, then reviewed for flaws the same day (last section).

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

A throwaway test (200 random boards per setting, its solver checked against brute force on 600 small boards) found one solution in 92–100% of boards at every size, with and without rocks. Making boards in advance is therefore cheap. It also showed that random boards are nearly all easy; see the grades below.

## Rules

- The board is N×N. Each cell holds a channel piece (end, straight, bend or T) or, from the 6×6 boards on, sometimes a **rock** with no channel. Four-way crosses are not used.
- One piece in the top row is the **toma**: the water comes down from the mountains into it, whichever way it is turned. Every end piece is a **vine**, unless it is the toma.
- **Tap** turns a piece 90° clockwise. **Long press** pins it, so it can't be turned by accident; long press again frees it.
- Water fills everything connected to the toma, updated on every turn. Two pieces connect only if both open towards each other.
- **Solved** when every piece has water. The pieces have exactly as many ends as a network without loops needs, so a fully wet board has no leaks and no loops.
- A board never starts solved, and at least two thirds of its pieces start turned wrong. Undo is unlimited and covers turns and pins; Restart asks first. No turn is counted or punished.

## Logic, grades and hints

One solver checks uniqueness, grades the board and gives the hints. It tries these in order:

| # | Technique | Example hint |
|---|---|---|
| 1 | The edge, a rock or a settled neighbour leaves one position | "Contra el borde, esta pieza va de una sola manera." |
| 2 | Any other position would close a loop or cut off part of the field | "Así el agua daría vueltas en círculo." |
| 3 | One position leads to a contradiction a few steps later | "Si va así, esta vid se queda sin agua." |

**Grades.** The technique alone isn't enough: in the test, technique 1 solved 82–100% of random boards and only about 1% needed technique 3. So the grade adds how the board unfolds: how many pieces are settled at the start, and how many rounds of deductions follow from there. **Easy** boards open from many places; **medium** ones from few, or need technique 2; **hard** ones need technique 3, or technique 2 more than once. The build script makes many boards and picks the ones each slot needs. Hard boards start at 7×7. The hint lights the piece and says why; tapping it again turns it and pins it. If a pinned piece is wrong, the hint points there first. Hints are unlimited. Solving without hints earns a bunch of grapes on the trail.

## Trail and daily *(my call)*

**Trail: 100 boards.** Solving one opens the next; published boards never change.

| Size | 4×4 | 5×5 | 6×6 | 7×7 | 8×8 | 9×9 |
|---|---|---|---|---|---|---|
| Boards | 6 | 14 | 20 | 25 | 20 | 15 |

Grades rise within each size as far as the size allows, with an easier board after each hard one. Rocks are there for variety and shape, not difficulty: in the test they made boards slightly easier.

**Daily:** the same system as Teros: 728 boards shipped, a list that starts on Monday 2027-01-04 and repeats, the device's local date, a month calendar, and a streak that never nags. Sizes: Monday 5×5, Tuesday and Wednesday 6×6, Thursday and Friday 7×7, Saturday 8×8, Sunday 9×9 and hard. Neither the date list nor its boards change after release.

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

Final art is made with the studio's new art tool, once Juan has settled its look (portfolio design, batch section). Until then the game uses plain shapes, behind one script that says which drawing goes where.

- The companion is a **pichiciego**, the tiny armadillo of the Mendoza plains *(my call)*. It pops out of the ground on the win.
- Dry channels are cracked bare earth; wet ones have flowing lines and a dark edge, so the difference survives greyscale. Vines have two states with different silhouettes: bare, and leafy with grapes.
- **Art sheet for Juan:** a 5×5 half solved, a 9×9 solved, both at phone size and in greyscale, plus the pichiciego.

## Sound

Real recordings, through Fogón, the studio's sound engine ([design](2026-12-22-sound-engine-design.md)). Until it exists the game is silent, but every sound already has its name and its moment in the code.

- **Effects:** wood on wood per turn, water that grows with the share of wet channels, leaves as the vines green.
- **Music:** a calm cueca or tonada, guitar first *(my call)*, original.
- **Recordings to find or make:** running water in a ditch (Juan can record one), a wooden knock, leaves.

## Text and facts

The win facts are few, and each is checked against a source before release. They credit the Huarpe people, whose channels the colonial network was built on.

## Testing

- Rules, water, solver, dates, streak and saves are pure scripts, written test first.
- One test goes through every shipped board: right piece counts, one solution, stored grade right, start position not solved, none repeated.
- The board script is seeded: the same seed rebuilds the same file.

## Left to the builder

How often rocks appear, the exact limits between grades, timings, file layout, the final order of the trail within the rules above.

## Review, 2026-12-22

- **Difficulty:** grading by technique alone would have made almost every board "easy". Grades now also measure how a board unfolds.
- **The toma** could have been anywhere, while the screen shows the mountains above. It is now in the top row.
- **Starting position:** nothing stopped a board from starting nearly solved. Now two thirds must start wrong.
- **Rocks** were untested. They keep boards unique, and don't add difficulty.
