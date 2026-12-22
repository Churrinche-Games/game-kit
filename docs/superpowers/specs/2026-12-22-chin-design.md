# Chin: design

Date: 2026-12-22. Status: waiting for Juan's approval.

Choices marked *(my call)* are Claude's proposals; Juan can overrule any of them. The [portfolio design](2026-11-21-portfolio-design.md) governs everything not said here, including how this batch is built.

## Intent

The speed card game people in Argentina and Uruguay play as Chin (or Yin), against young native animals. No turns: you get rid of your cards faster than the rival, and slap the table when the two piles match. It's our first card game and our first game played against somebody.

The rules follow [the Spanish Wikipedia page](https://es.wikipedia.org/wiki/Chin_(juego_de_naipes)), which Juan pointed to. That page cites no sources and leaves gaps; the gaps are filled below and marked.

## Core moment

The two piles match, you slap first, "¡CHIN!", and the rival has to swallow every card on the table.

Clip test, muted, 15 seconds: cards fly from both sides; a 7 lands next to a 7; a hand slams down; the cards sweep over to a dismayed fox.

## Goals

- Someone who never played it gets it within one game.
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
- A player stuck forever on one rival.

## Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A ladder of rival animals** | A goal and some character; needs the most tuning | **Chosen** (Juan, 2026-12-22) |
| Quick match with a difficulty setting | Simpler; less reason to return | Rejected |
| Two players on one phone | Great at a table, useless alone | Later |

**Simulated matches** (two scripted players, 3,000 games per setting) shaped two decisions. A game lasts about 40 seconds, but Chin comes up only about once, or 1.5 times when both players set it up on purpose. So a duel is **best of three**, and the first-minutes text teaches setting it up. These are scripts, not people: the real numbers come from playtesting.

## Rules

- **Deck:** 48 Spanish cards, 1 to 12 in four suits *(my call: the 40-card deck jumps from 7 to 10)*. Suits don't matter.
- **Deal:** 24 cards each, as a face-down **reserve**. Each player turns up a **hand** of four. Both hands are visible.
- **Start:** each player flips one reserve card to the centre, making two piles.
- **Play:** at any moment, put a card on either pile if it is one higher or one lower than the top card. 12 and 1 connect. One card at a time.
- **Refill:** a used slot refills from the reserve. Equal cards in a hand stack in one slot, automatically, and the free slot refills; a stack is played one card at a time *(my call)*.
- **Chin:** when both tops have the same number, the first to call it makes the other take both piles, which go under their reserve *(my call: the page doesn't say where)*. Each player then flips a new card to restart.
- **Wrong call:** calling when the tops don't match makes the caller take both piles.
- **Small piles:** if either pile has two cards or fewer, a call does nothing.
- **Nobody can play:** after a one-second beat, both flip a reserve card, one on each pile. If a player has no reserve, the other supplies the card (also when restarting after a Chin). If the two reserves together don't have two cards, each pile is shuffled and its new top card turned up.
- **Winning a game:** the first to have no reserve and no hand. This is checked before any Chin on that last card *(my call)*.
- **Winning a duel:** two games.

## Controls

- **Tap a hand card** to play it. If it fits both piles, it goes to the nearer one; **drag** it to choose *(my call)*.
- **Tap the centre** (both piles are one big target) to call Chin.
- A card that doesn't fit shakes, and your hand locks for 0.3 seconds, so mashing doesn't pay *(my call)*.
- A Chin tie goes to the player.
- Web keyboard: 1–4 play, Space calls Chin.

## Rivals

Eight rivals *(my call)*, each with a time between plays, a reaction time for Chin, and one habit you can learn and use:

| # | Habit |
|---|---|
| 1 | Slow, and never calls Chin |
| 2 | Slow, calls late |
| 3 | Calls Chin wrongly now and then |
| 4 | Gets nervous: slows down when it has few cards left |
| 5 | Watches one pile more than the other |
| 6 | Fast in bursts, then rests |
| 7 | Sets up Chins on purpose |
| 8 | Fast at everything, with few mistakes |

- Starting points from the simulation: 2.6 s between plays and 1.8 s to call Chin for the slow ones, down to 0.9 s and 0.6 s for the last. Every time varies randomly.
- A rival's clock starts when the card has visibly landed, the same moment the player can see it. It never uses hidden cards.
- Beating a rival opens the next. Beaten rivals can be replayed; winning a duel 2–0 earns a medal.
- After two lost duels in a row against the same rival, the game offers "Más tranquilo", which slows that rival by a quarter. It's offered openly, and it still opens the next one.

## First minutes

The first launch goes straight to a short practice game with the first rival, which waits for you: play one higher or lower; 12 and 1 connect; the piles match, so slap. Its last line gives the trick: put down the card that makes the piles match, and have your hand ready.

## Screens

Portrait 720×1280.

```
 ←  Rival 3            (♪) (⏸)
      [young animal]   ● ○
   rival hand  [4][9][9][1]   reserve 14
 ┌──────────────────────────────┐
 │        ┌────┐   ┌────┐       │
 │        │  7 │   │  7 │       │   tap here: ¡CHIN!
 │        └────┘   └────┘       │
 └──────────────────────────────┘
   your hand  [ 6 ][ 8 ][12 ][ 3 ]   (large)
              reserve 11
```

- **Home:** the ladder of rivals and one big button for the next duel.
- **Pause** hides the cards. Leaving the app pauses; coming back counts down from three. An interrupted game is saved as paused.
- **Win sheet:** games won, your fastest Chin, "Siguiente rival" or "Revancha".
- Settings and the other shared pages come from the kit.

## Art

- Our own 48-card deck in the engraving style, with the four traditional suits drawn from scratch. The number is very large in two corners and reads at a glance. 10, 11 and 12 are animals. No existing deck is copied.
- Eight young animals with three faces each: calm, playing, dismayed. Drawings from earlier games are reused where they exist.
- **Art sheet for Juan:** the table at phone size with both hands, one card of each kind, the card back, and two rivals with their three faces.

## Sound

Card snaps, a table slap for Chin, a sweep of cards, a short voice-like sound per rival. The word "¡CHIN!" is drawn, not spoken. Music: a quick loop with a chacarera or malambo feel *(my call)*, which tightens when someone has few cards left.

## Testing

- The game is a pure script driven by time steps and events, with a seeded shuffle, written test first. All 48 cards must be accounted for after every event.
- Rivals are tested as scripts: thousands of simulated duels check that the ladder gets harder in order, that every game ends, and that Chin averages at least two per duel between equal players.
- Edge cases: empty reserve, both reserves empty, a call at the same instant, a last card that also makes a match, small piles.

## Main risk

Rival speed that feels unfair. The ladder works with plain drawings before the final art goes in, and Juan's playtest of the release candidate sets the final times. The times live in one data file.

## Left to the builder

Which animal gets which habit, exact timings and animations, file layout.
