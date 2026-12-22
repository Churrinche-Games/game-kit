# Chin: design

Date: 2026-12-22. Status: approved by Juan 2026-12-22, then reviewed for flaws the same day (last section).

Choices marked *(my call)* are Claude's proposals; Juan can overrule any of them. The [portfolio design](2026-11-21-portfolio-design.md) governs everything not said here, including how this batch is built.

## Intent

The speed card game people in Argentina and Uruguay play as Chin (or Yin), against native animals. No turns: you get rid of your cards faster than the rival, and slap the table when the two piles match. It's our first card game and our first game played against somebody.

The rules follow [the Spanish Wikipedia page](https://es.wikipedia.org/wiki/Chin_(juego_de_naipes)), which Juan pointed to. That page cites no sources and leaves gaps; the gaps are filled below and marked.

## Core moment

The two piles match, you slap first, "¡CHIN!", and the rival has to swallow every card on the table.

Clip test, muted, 15 seconds: cards fly from both sides; a 7 lands next to a 7; a hand slams down; the cards sweep over to a dismayed fox.

## Goals

- Someone who never played it gets it within one game.
- Everyone can find a rival that suits them.
- It feels fast: a tap plays the card on that same frame.
- Losing feels like being slower, never like being cheated.
- Chin happens several times in every duel.

## Non-goals (first release)

- Two players on one phone (the first candidate for an update), online play.
- Betting, coins, or anything that looks like gambling.
- Other card games with the deck.

## Anti-goals

- A rival that reacts to things the player can't see yet.
- Winning by tapping everything as fast as possible.
- Having to read small cards at speed.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| A ladder of eight rivals, each opening the next | A long goal; twice the tuning and drawing, and a player can get stuck | First choice, changed by Juan |
| **Four rivals, all open: picking the rival is picking the difficulty** | Nobody gets stuck; less to unlock, so medals give the goal | **Chosen** (Juan, 2026-12-22) |
| Two players on one phone | Great at a table, useless alone | Later |

**Simulated matches** (two scripted players, 3,000 games per setting) shaped two decisions. A game lasts about 40 seconds, but Chin comes up only about once. So a duel is **best of three**, which gives two or three Chins between close players, and the first-minutes text teaches setting it up. These are scripts, not people: the real numbers come from playtesting.

## Rules

- **Deck:** 48 Spanish cards, 1 to 12 in four suits *(my call: the 40-card deck jumps from 7 to 10)*. Suits don't matter.
- **Deal:** 24 cards each, as a face-down **reserve**. Each player turns up a **hand** of four. Both hands are visible.
- **Start:** each player flips one reserve card to the centre, making two piles.
- **Play:** at any moment, put a card on either pile if it is one higher or one lower than the top card. 12 and 1 connect. One card at a time.
- **Refill:** a used slot refills from the reserve. Equal cards in a hand stack in one slot, automatically, and the free slot refills; a stack is played one card at a time *(my call)*.
- **Chin:** when both tops have the same number, the first to call it makes the other take both piles. Those cards are **shuffled together with that player's whole reserve** (Juan, 2026-12-22: the piles are runs of consecutive numbers, so left in order they would be far too easy to play again). Each player then flips a new card to restart.
- **Wrong call:** calling when the tops don't match makes the caller take both piles, shuffled in the same way. A call that arrives within 0.35 seconds after a match was covered by another card is ignored, not punished *(my call)*.
- **Small piles:** if either pile has two cards or fewer, a call does nothing.
- **Nobody can play:** after a one-second beat (three seconds if there's a Chin on the table that can still be called), both flip a reserve card, one on each pile. If a player has no reserve, the other supplies the card (also when restarting after a Chin). If the two reserves together don't have two cards, each pile is shuffled and its new top card turned up.
- **Winning a game:** the first to have no reserve and no hand. This is checked before any Chin on that last card *(my call)*.
- **Winning a duel:** two games.

## Controls

- **Tap a hand card** to play it. If it fits both piles, it goes to the nearer one; **drag** it to choose *(my call)*.
- **Tap the centre** (both piles are one big target) to call Chin.
- A card that doesn't fit shakes, and your hand locks for 0.3 seconds, so mashing doesn't pay *(my call)*. If the card did fit until the rival covered the pile a moment before (0.25 seconds), there's no lock.
- A Chin tie goes to the player.
- Web keyboard: 1–4 play, Space calls Chin.

## Rivals

Four rivals *(changed by Juan from eight)*, **all open from the start**. Picking the rival is picking the difficulty. Each has a time between plays, a reaction time for Chin, and one habit you can learn and use:

| Rival | Between plays | Calls Chin in | Habit | A 1.2 s player wins |
|---|---|---|---|---|
| Tranquilo | 2.6 s | 1.8 s | Sometimes doesn't see the Chin | about 100% of duels |
| Distraído | 1.8 s | 1.2 s | Now and then calls it wrongly | about 97% |
| Vivo | 1.3 s | 0.9 s | Sets up Chins on purpose | about 70% |
| Rayo | 1.0 s | 0.65 s | Fast in bursts, then rests | about 15% |

- The last column comes from simulated players, without the habits. It's a starting point; Juan's playtest sets the final times, which live in one data file. If the rivals feel too fast, those times change, not the rules.
- Every time varies randomly by up to 40%.
- A rival's clock starts when the card has visibly landed, the same moment the player can see it. It never uses hidden cards.
- Each rival has two medals: one for winning a duel, one for winning it 2–0.

## First minutes

The first launch goes straight to a short practice game with the slowest rival, which waits for you: play one higher or lower; 12 and 1 connect; the piles match, so slap. Its last line gives the trick: put down the card that makes the piles match, and have your hand ready.

## Screens

Portrait 720×1280.

```
 ←  Rival 3            (♪) (⏸)
      [the rival]      ● ○
   rival hand  [4][9][9][1]   reserve 14
 ┌──────────────────────────────┐
 │        ┌────┐   ┌────┐       │
 │        │  7 │   │  7 │       │   tap here: ¡CHIN!
 │        └────┘   └────┘       │
 └──────────────────────────────┘
   your hand  [ 6 ][ 8 ][12 ][ 3 ]   (large)
              reserve 11
```

- **Home:** the four rivals, from slowest to fastest, with your medals. Tap one to play.
- **Pause** hides the cards. Leaving the app pauses; coming back counts down from three. An interrupted game is saved as paused.
- **Win sheet:** games won, your fastest Chin, "Revancha" and "Otro rival".
- Settings and the other shared pages come from the kit.

## Art

Final art is made with the kit's art engine (the `game-art` skill): subjects traced from CC0 or public domain photos, then engraved. Until then the game uses plain shapes, behind one script that says which drawing goes where.

- Our own 48-card deck, with the four traditional suits drawn from scratch. The number is very large in two corners and reads at a glance. 10, 11 and 12 are animals. No existing deck is copied.
- Four native animals with three faces each: calm, playing, dismayed.
- **Art sheet for Juan:** the table at phone size with both hands, one card of each kind, the card back, and two rivals with their three faces.

## Sound

Real recordings, through Payada, the studio's sound engine ([design](2026-12-22-sound-engine-design.md)). Until it exists the game is silent, but every sound already has its name and its moment in the code.

- **Effects:** cards snapping down, a hand slapping a table for Chin, cards swept up, a small sound for each rival. The word "¡CHIN!" is drawn, not spoken.
- **Music:** a quick chacarera or malambo *(my call)*, with a tighter version for when someone has few cards left.
- **Recordings to find or make:** a real Spanish deck on a wooden table (Juan can record it), a table slap, a bombo legüero.

## Testing

- The game is a pure script driven by time steps and events, with a seeded shuffle, written test first. All 48 cards must be accounted for after every event.
- Rivals are tested as scripts: thousands of simulated duels check that the four rivals get harder in order, that every game ends, and that Chin averages at least two per duel between close players.
- Edge cases: empty reserve, both reserves empty, a call at the same instant, a last card that also makes a match, small piles.

## Main risk

Rival speed that feels unfair. The four rivals work with plain shapes before the final art goes in, and Juan's playtest of the release candidate sets the final times. The times live in one data file.

## Left to the builder

Which animal gets which habit, exact timings and animations, file layout.

## Review, 2026-12-22

- **Piles in order** (found by Juan): taken cards are now shuffled into the reserve. In simulation the length and balance of games stay the same.
- **Punished for being almost first:** if the rival covers a match just as you slap, that was a wrong call and cost you both piles. There's now a short grace period, and one for cards too.
- **A lost Chin:** when nobody could play, the automatic flip could cover a match a second after it appeared. It now waits longer.
- **Getting stuck** on the ladder needed a special "slower" offer. With all rivals open it isn't needed, so it's gone.
