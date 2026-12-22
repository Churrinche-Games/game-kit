# Telar: design

Date: 2026-12-22. Status: approved by Juan 2026-12-22, then reviewed for flaws the same day (last section).

Choices marked *(my call)* are Claude's proposals; Juan can overrule any of them. The [portfolio design](2026-11-21-portfolio-design.md) governs everything not said here, including how this batch is built.

## Intent

A nonogram where the picture is a weaving. Number clues tell you which threads show; each solved puzzle is one panel, and the panels join into a large cloth. The genre is known. What's ours is that the grid makes sense: a weaving really is made of rows and columns.

## Core moment

You finish the last panel, the panels join, and the whole cloth unrolls in colour, showing the big picture you couldn't see until now.

Clip test, muted, 15 seconds: a few cells fill in; a row snaps complete; the panel takes its colours; the view pulls back and the full weaving unrolls.

## Goals

- Someone who has never seen a nonogram solves the first panel.
- Every panel is solved by logic, never by guessing.
- Each finished weaving is something you'd want to look at again.

## Non-goals (first release)

- Puzzles with several colours to choose while solving.
- A daily puzzle, timers, lives, scores.
- A pattern editor, importing pictures, sharing.

## Anti-goals

- Copying or attributing designs of a specific Indigenous people, or suggesting the patterns mean something they don't.
- Panels that repeat or mirror each other: the same puzzle twice.
- Cells too small to hit, or clues too small to read.
- Punishing mistakes.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| One small picture per puzzle | Simple; modest reveals | Rejected |
| **Large weavings made of panels** | A bigger reward and small boards; more pattern design | **Chosen** (Juan, 2026-12-22) |
| Several thread colours as clues | Closer to a real textile; harder to read on a phone | Later, maybe |

A throwaway test (400 random patterns per setting) found that 93–94% of 10×10 mirrored patterns at 60% fill can be solved line by line, and 71–82% at 50% fill. Hand-made designs will need small fixes, not a different approach.

## Rules

In short: the numbers beside a row say how many cells in a row are woven. "3 1" means three together, then at least one gap, then one alone. Rows and columns cross, so each one helps solve the other.

- Each row and column has numbers: the lengths of its groups of filled cells, in order, with at least one empty cell between groups.
- A cell is **unknown**, **woven** or **ruled out** (a small cross).
- A switch under the board picks what a touch does: weave or rule out. Tapping sets the cell, or clears it if it already has that mark. **Dragging** paints along one row or column and never changes cells that hold the other mark.
- A clue dims when the player's own marks place its group for certain; it never looks at the solution. A full, correct row or column gets its crosses filled in automatically.
- If a row or column can no longer match its clues, its clues turn red with a mark. Nothing is lost.
- **Solved** when the woven cells match every clue; crosses don't matter.
- Undo is unlimited; Restart asks first.

## Logic and hints

- Every panel can be solved by looking at one row or column at a time. That also guarantees a single solution.
- **Hint:** lights the easiest line that gives something new, with a reason ("En esta fila el 7 siempre pasa por estas celdas"). Tapping again fills it. If something is wrong, the hint points there first. Unlimited.
- Grade: how many passes over the lines the solver needs, and how few cells each pass gives.

## The weavings *(my call)*

Twelve weavings, 77 panels:

| Weavings | Layout | Panel | Panels |
|---|---|---|---|
| 1–2 | 2×2 | 5×5 | 8 |
| 3–5 | 2×3 | 8×8 | 18 |
| 6–9 | 2×3 | 10×10 | 24 |
| 10–12 | 3×3 | 10×10 | 27 |

- Finishing a weaving opens the next. Inside a weaving, panels can be solved in any order.
- A weaving isn't symmetrical as a whole, because mirrored panels would be the same puzzle. Small motifs inside a panel can be.
- Each weaving has a subject drawn by us in blocky figures with geometric borders: native animals, plants and places. No panel equals another one in the game, turned or mirrored included.
- Each weaving has two or three thread colours. While solving, everything is one ink; the finished panel takes its colours.
- After the last one: a short thank-you. More weavings can come in updates, added at the end.

**Cell size:** on a small phone (360 dp), 10×10 cells come out near 27 dp once the clues have their space, smaller than the 34 dp we're still checking in Teros. To leave them that much, no row or column has more than four groups. Dragging along lines and free undo make this easier than in Teros, but it needs a real phone. If it misses, the 10×10 panels become 8×8, and those weavings are redrawn.

## Screens

Portrait 720×1280.

```
 Telar                    (♪) (⚙)      ←  Tejido 4 · paño 3   (♪) (⚙)
 ┌─────────────────────────────┐                 1     2
 │  the current weaving on its │               2 1  5  1  3 …
 │  loom: finished panels in   │            3 1 ■ ■ ■ · ■
 │  colour, the rest as bare   │              5 ■ ■ ■ ■ ■
 │  threads. Tap one to play   │            1 1 · ■ × ■ ·
 └─────────────────────────────┘                    …
  [finished weavings, rolled up]         [ ■ Tejer | × Descartar ]
 [ Seguir ]                              [↶ Deshacer] [Pista] [⟲ Reiniciar]
```

- **First launch** opens panel 1. The first weaving teaches, one step at a time and assuming the player has never seen a nonogram: a full row, a row with two groups, using a column to finish a row, ruling out, dragging. Juan has never played one, so he is the first test: if the first weaving isn't clear to him without help, it gets redone.
- **Win:** the panel takes its colours and joins the loom. The last panel unrolls the whole cloth, about 3 seconds, skippable, and then it can be looked at full screen.
- Settings and the other shared pages come from the kit. Web keyboard: arrows, Space weaves, X rules out, U undoes, H hints.
- Every change is saved, per panel.

## Art

Final art is made with the kit's art engine (the `game-art` skill): subjects traced from CC0 or public domain photos, then engraved. Until then the game uses plain shapes, behind one script that says which drawing goes where.

- Woven cells are drawn as interlaced threads, not flat squares; bare cells show the warp. It must read in greyscale.
- The companion is a **llama** *(my call)* that watches from beside the loom and wears a finished cloth on the win sheet.
- The cloth's colours are an exception to one ink per drawing, limited to finished weavings *(my call)*; everything else keeps one ink.
- **Art sheet for Juan:** a half-solved 10×10 at phone size, one finished 2×3 weaving in colour, the llama.

## Sound

Real recordings, through Payada, the studio's sound engine ([design](2026-12-22-sound-engine-design.md)). Until it exists the game is silent, but every sound already has its name and its moment in the code.

- **Effects:** the loom's comb per cell, softer when dragging; a firmer beat per finished line; a shuttle sweep on the win.
- **Music:** a slow baguala or huayno feel *(my call)*, original.
- **Recordings to find or make:** a wooden loom or a stand-in (comb, wood, yarn), a caja, a quena or charango with a usable license. If there's none, a slow guitar piece.

## Text and facts

Win sheets carry a few short facts about weaving in Argentina, each checked against a source, and describe traditions with respect and no claims about our own patterns.

## Testing

- Rules, line solver, clue states and saves are pure scripts, written test first.
- One test goes through every shipped panel: solvable line by line, at most two empty rows or columns, at most four groups per line, no repeat (turned and mirrored included), sizes matching the table.
- Weavings are text files in the repo, one character per cell; a script builds the game data and reports any panel that needs guessing.

## Left to the builder

The twelve subjects and their order, colours from the portfolio's inks, timings, file layout.

## Review, 2026-12-22

- **Clues too wide:** five groups in a line would have shrunk the cells further. Now four at most.
- **Symmetry against variety:** weavings are often symmetrical, but no two panels may mirror each other. The rule now says which one wins.
- **No empty lines** was too strict for real pictures. Up to two per panel are allowed.
- **First steps** assumed some knowledge of the genre. They no longer do.
