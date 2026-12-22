# Sapo: design

Date: 2026-12-22. Status: approved by Juan 2026-12-22, then reviewed for flaws the same day (last section).

Choices marked *(my call)* are Claude's proposals; Juan can overrule any of them. The [portfolio design](2026-11-21-portfolio-design.md) governs everything not said here, including how this batch is built.

## Intent

The old game of clubs and patios: a wooden table full of holes, a toad with its mouth open, and twelve heavy bronze discs. You flick them from a distance. It's our first game of skill, and our first with things that fly and bounce.

## Core moment

A disc arcs across the yard and drops clean into the toad's open mouth. It gulps.

Clip test, muted, 15 seconds: one disc clips the edge and falls; one rattles into a hole; the third goes straight down the toad's throat, and it blinks, gulps and puffs up.

## Goals

- The first throw lands somewhere sensible, with no explanation.
- The same flick gives the same throw: you get better by practising.
- A round takes about a minute, and you want another.

## Non-goals (first release)

- Rivals and two-player matches, online play, leaderboards.
- Buying or upgrading discs, coins, betting.
- Wind, and a moving toad.

## Anti-goals

- A throw that feels random, or that is secretly helped or spoiled.
- Real-money or casino looks.
- Beer and cigarettes: the setting is a patio, not a bar.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **Flick, with our own simple throw simulation** | Repeatable, testable without a screen, fits flat engraved art; simpler bounces | **Chosen** (Juan, 2026-12-22) |
| Full 3D physics | Richer bounces; harder to tune, and to match with the art | Rejected |
| Stop a moving meter for aim and strength | Very easy to build; doesn't feel like throwing | Rejected *(my call)* |

## The throw

- Seen from behind the thrower: the disc at the bottom, the table ahead, the toad on top.
- **Flick upwards** from the disc. The angle sets the direction; the speed over the last stretch of the flick sets the strength, measured against screen height so every phone feels the same.
- **The flick is softened:** a finger is far less precise than an arm. Flicks from gentle to hard map onto the narrow band of throws that matter, from falling a little short to going a little long, and sideways error is reduced the same way. The rule is fixed and the same for every throw, so it isn't hidden help. Very slow or downward flicks cancel, and the disc goes back.
- The far distance changes the flight and how exact the flick must be, not the size of the table on screen, which always fills most of the width so the holes stay visible.
- The disc flies as a small body in 3D space (position, speed, gravity), in fixed time steps. The view is a drawing of that space: the disc shrinks as it goes, with a shadow on the ground and table.
- It can bounce off the table top, the toad and the back board, losing speed each time, then slide and drop into a hole when its centre passes the rim slowly enough. It falls off the front or the sides.
- No hidden randomness and no hidden help: the same flick always gives the same result. The one moving part is the mill, whose position is always in plain view.
- After each throw, a faint mark shows where the last disc landed, to help correct the next.

## The table and the points *(my call)*

The sources agree on the pieces (the toad, *la vieja*, the mill, holes that lead to numbered drawers) but tables differ, and I found no standard points. Ours:

| Target | Points | How hard |
|---|---|---|
| Toad's mouth | 1000 | A small opening, from the front and above |
| La vieja | 2000 | A smaller mouth, higher up |
| Molinete (a little spinning mill) | 500 | Its blades turn at a steady pace; pass between them |
| Two arches | 200 | Low, in front |
| Six holes | 50 to 150 | On the table top, the far ones worth more |

A disc that stays on the table or falls off scores nothing.

## Modes

- **Ronda:** twelve discs, the number in the Buenos Aires province rules. Your total against your best, kept per distance. Three distances: near, middle and far; the next opens when you reach a score at the one before.
- **Desafíos:** 40 short challenges that teach the table and give a path. Examples: "Embocá en los dos arcos", "Hacé 600 con tres fichas", "Un sapo después de un rebote". Each opens the next, with free retries. After five failures in a row it can be skipped.
- The first launch goes straight to challenge 1: a wide hole, very close.

## Screens

Portrait 720×1280.

```
 ←  Ronda · cerca        (♪) (⏸)
        Total 1350    Mejor 2400
          ┌───────────────┐
          │    la vieja   │
          │  ○  (TOAD) ⊛  │   ⊛ mill
          │  ∩   ○ ○   ∩  │
          │   ○   ○   ○   │
          └──┬─────────┬──┘
             patio floor
                 ◉            ← flick
        ● ● ● ● ● ● ○ ○ ○ ○ ○ ○
```

- **Home:** the toad on its table, Ronda and Desafíos.
- **End of a round:** each target hit, the total, your best, "Otra ronda" as the big button.
- Settings and the other shared pages come from the kit. On the web the mouse flicks the same way; there is no keyboard control for throwing.
- Progress and bests are saved; a round in progress is saved after each disc.

## Art

Final art is made with the kit's art engine (the `game-art` skill): subjects traced from CC0 or public domain photos, then engraved. Until then the game uses plain shapes, behind one script that says which drawing goes where.

- The toad is a **native toad** *(my call)*, alive rather than bronze: it follows the disc with its eyes, flinches when hit and gulps when fed. The traditional toad is a bronze figure; a living one gives the core moment its joke. The disc never seems to hurt it.
- *La vieja* is drawn as an old wooden figure, kindly, not a caricature.
- Table, patio with a vine trellis, bronze discs. The disc and holes must be clear at arm's length.
- **Art sheet for Juan:** the full table at phone size from the near and far distances, the toad's four expressions, la vieja.

## Sound

Real recordings, through Payada, the studio's sound engine ([design](2026-12-22-sound-engine-design.md)). Until it exists the game is silent, but every sound already has its name and its moment in the code.

- **Effects** carry the feel here: bronze on wood, bronze on bronze, the rattle down into the drawer, a deep gulp, the mill's tick. They come before the final tuning.
- **Music:** a relaxed tango or milonga *(my call)*, quiet by default.
- **Recordings to find or make:** heavy coins or washers dropped on wood and into a drawer, which Juan can record on a phone.

## Testing

- The simulation is a pure script, test first: the same input gives the same path; no disc passes through the table or gets stuck; every throw ends within a few seconds.
- Simulated players with a realistic finger spread must hit an easy hole at the near distance most of the time, and the toad's mouth now and then.
- For every target and every distance, a script searches the possible flicks and measures how wide the scoring range is. That keeps the points in line with the difficulty, and proves each target and each challenge is possible.
- Flick reading is tested with recorded touch traces, at 60 and 120 samples per second and on several screen sizes.

## Main risk

The feel of the flick can't be tested by code. A plain playable version, one table with no final art, comes before anything else is built, and Juan tries it on his phone. If the flick doesn't feel right after tuning, we talk before going on.

## Left to the builder

Exact dimensions, bounces and speeds, the opening scores for each distance, the 40 challenges, file layout.

## Review, 2026-12-22

- **Mostly luck:** with the flick's speed used directly, a simulated player with an ordinary finger (7% spread in speed, 2.5° in direction, both assumed) hits a hole of 8 cm radius 20% of the time from near and 6% from far. Softened, it's about 88% and 43%. The final softening comes from Juan's test on a phone.
- **Tiny table from far away:** the far view would have made the holes too small to see. The table now keeps its size.
- **The feel comes first:** the playable test is now the first thing built, before challenges, screens or art.
