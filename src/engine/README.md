# The game engine

The rules of Three of Spades, with no screen, timers or bots in it. At its heart it
does one thing: take a game and a move, and return the game after that move, or the
reason the move is not allowed.

New here? Read [the rules](../../docs/rules.md) first, then `core/game.ts`.

## The files

An arrow means "uses".

```mermaid
flowchart TD
  outside["The rest of the app"] --> index["index.ts<br/>the only way in"]
  index --> series
  index --> view

  subgraph core["core: the rules"]
    series["series.ts<br/>games in a row, totals"]
    view["view.ts<br/>what one player may see"]
    game["game.ts<br/>starts a game, makes a move"]
    scoring["scoring.ts<br/>teams, points, result"]
    phases["phases.ts<br/>which phase, whose turn"]
    deal["deal.ts<br/>shuffle, cut, deal"]
    bidding["bidding.ts<br/>bids and the bid winner"]
    tricks["tricks.ts<br/>following suit, who wins"]
  end

  view --> series
  view --> game
  view --> scoring
  series --> game
  series --> scoring
  game --> deal
  game --> phases
  game --> bidding
  game --> tricks
  scoring --> phases
  scoring --> bidding
  scoring --> tricks
  phases --> bidding
  phases --> tricks
```

`index.ts` also shares helpers from the other files, such as `turnOf` and
`trickWinner`, and `series.ts` and `view.ts` use a few of them too. Those arrows are
left out to keep the map readable. So are these files:

| File                  | What is in it                                                         |
| --------------------- | --------------------------------------------------------------------- |
| `types.ts`            | The shapes: `Game`, `Move`, `Card` and the rest                       |
| `rules.ts`            | Every number in the rules: players, cards, bids and bonuses           |
| `utils/cards.ts`      | Small card helpers: the deck, card points, sorting                    |
| `utils/random.ts`     | Random numbers that can be repeated. `deal.ts` and `series.ts` use it |
| `utils/validation.ts` | Checks on what comes in from outside                                  |

## What happens to a move

Say a player taps a card. `applyMove` in `core/game.ts` asks three questions, in
this order:

```mermaid
flowchart TD
  move["applyMove(game, move)"] --> phase{"1. Is it a move this<br/>phase allows?"}
  phase -- no --> reject["Rejected, with the reason.<br/>The game stays as it was"]
  phase -- yes --> turn{"2. Is it this<br/>seat's turn?"}
  turn -- no --> reject
  turn -- yes --> rules{"3. Do the rules<br/>allow it?"}
  rules -- no --> reject
  rules -- yes --> accept["A new game,<br/>with the move made"]
```

| Question | Who answers it                                                                                                              |
| -------- | --------------------------------------------------------------------------------------------------------------------------- |
| 1        | `isMove` in `validation.ts`, then `phaseOf` in `phases.ts`                                                                  |
| 2        | `turnOf` in `phases.ts`                                                                                                     |
| 3        | `isValidBid` in `bidding.ts` for a bid, `playableCards` in `tricks.ts` for a card, `chooseTrump` in `game.ts` for the trump |

`nextTrick`, which clears a full trick, skips questions 2 and 3: it is nobody's turn
then.

## The phases of a game

```mermaid
stateDiagram-v2
  [*] --> Bidding: createGame
  Bidding --> ChoosingTrump: three players have passed
  ChoosingTrump --> Playing: chooseTrump
  Playing --> TrickDone: the fourth card of a trick
  TrickDone --> Playing: nextTrick
  Playing --> GameOver: the last card of the game
  GameOver --> [*]
```

The phase is never stored. `phaseOf` works it out from what has happened so far, so
it can never disagree with the cards on the table. The same goes for the turn, the
bid winner, the teams and the points. The comments on `Game` in `types.ts` list what
is stored.

## A series, and what players see

`core/series.ts` plays games in a row. `createSeries` deals the first game,
`applySeriesMove` makes a move in the current one, and `startNextGame` deals the next
one. A single game is a series of 1.

A `Series` and a `Game` hold every hand, so neither is ever shown to a player. Screens
and bots get a view from `core/view.ts` instead, with only what that seat may see.

## Where do I change...

| To change                         | Look in                             |
| --------------------------------- | ----------------------------------- |
| A number, such as the opening bid | `rules.ts`                          |
| Which bids are allowed            | `core/bidding.ts`                   |
| Which cards can be played         | `playableCards` in `core/tricks.ts` |
| Who wins a trick                  | `trickWinner` in `core/tricks.ts`   |
| What a player scores              | `gameResult` in `core/scoring.ts`   |
| How cards are dealt               | `core/deal.ts`                      |
| What a player can see             | `core/view.ts`                      |

Tests are in `tests/`. `rules.test.ts` has the same order as the rules document.
