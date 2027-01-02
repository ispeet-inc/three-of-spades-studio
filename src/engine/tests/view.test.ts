import { describe, expect, it } from "vitest";
import { SEATS, TOTAL_CARD_POINTS } from "../rules";
import { MoveType, Phase, Suit } from "../types";
import type { Card, Game, Move } from "../types";
import { applyMove } from "../core/game";
import { phaseOf, turnOf } from "../core/phases";
import { teammateOf } from "../core/scoring";
import { applySeriesMove, startNextGame, type Series } from "../core/series";
import { playerView, seriesView } from "../core/view";
import { sortCards } from "../utils/cards";
import { randomBelow } from "../utils/random";
import {
  allPass,
  card,
  newSeries,
  oneSuitEach,
  playMoves,
  randomMove,
  swapCards,
  unwrapSeries,
} from "./testHelpers";

// One moment in a series
interface Position {
  series: Series;
  // The current game as it was dealt, and the moves made in it since
  dealt: Game;
  moves: Move[];
}

// Plays a random series, and returns every position it went through
const randomSeries = (seed: number): Position[] => {
  let series = newSeries(seed);
  let dealt = series.game;
  let moves: Move[] = [];
  let nextSeed = seed;
  const positions: Position[] = [{ series, dealt, moves }];

  for (;;) {
    if (phaseOf(series.game) === Phase.GameOver) {
      const nextGame = startNextGame(series);
      if (nextGame.ok === false) return positions;
      series = nextGame.series;
      dealt = series.game;
      moves = [];
    } else {
      let move: Move;
      [move, nextSeed] = randomMove(series.game, nextSeed);
      series = unwrapSeries(applySeriesMove(series, move));
      moves = [...moves, move];
    }
    positions.push({ series, dealt, moves });
  }
};

// The same game, if these two cards had been dealt the other way round. The next
// seed is changed too, as it is also a secret. Null if the moves made so far are
// not allowed with these hands
const replayWithSwap = (
  { dealt, moves }: Position,
  first: Card,
  second: Card
): Game | null => {
  let game: Game = {
    ...dealt,
    nextSeed: dealt.nextSeed === 0 ? 1 : 0,
    hands: swapCards(dealt.hands, first, second).map(sortCards),
  };
  for (const move of moves) {
    const result = applyMove(game, move);
    if (result.ok === false) return null;
    game = result.game;
  }
  return game;
};

// Seat 0 is the bid winner, and seat 1 holds the teammate card
const afterTrumpChosen = (): Game =>
  playMoves(allPass(oneSuitEach()), {
    type: MoveType.ChooseTrump,
    seat: 0,
    trump: Suit.Spades,
    teammateCard: card(14, Suit.Hearts),
  });

// Changes everything that can be reached from the value
const changeEverythingIn = (value: unknown) => {
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    changeEverythingIn(record[key]);
    record[key] = "changed";
  }
  if (Array.isArray(value)) value.push("added");
};

describe("a view", () => {
  it("does not change when two other seats swap hidden cards", () => {
    const swapsInPhase = new Map<Phase, number>();
    let swapsThatMovedTheTeammate = 0;
    let pickSeed = 1;
    const pick = <T>(items: T[]): T => {
      let index: number;
      [index, pickSeed] = randomBelow(pickSeed, items.length);
      return items[index];
    };

    for (let seed = 0; seed < 15; seed++) {
      for (const position of randomSeries(seed)) {
        const { series } = position;
        const { game } = series;
        for (const seat of SEATS) {
          const others = SEATS.filter(
            other => other !== seat && game.hands[other].length > 0
          );
          if (others.length < 2) continue;
          const first = pick(others);
          const second = pick(others.filter(other => other !== first));
          const swapped = replayWithSwap(
            position,
            pick(game.hands[first]),
            pick(game.hands[second])
          );
          if (swapped === null) continue;

          // The game is not the same, but this seat cannot tell
          expect(swapped.hands[first]).not.toEqual(game.hands[first]);
          const viewAfterSwap = seriesView({ ...series, game: swapped }, seat);
          expect(viewAfterSwap).toEqual(seriesView(series, seat));

          const phase = phaseOf(game);
          swapsInPhase.set(phase, (swapsInPhase.get(phase) ?? 0) + 1);
          if (teammateOf(swapped) !== teammateOf(game)) {
            swapsThatMovedTheTeammate++;
          }
        }
      }
    }

    // The swaps really happened, including ones that change who the teammate is
    for (const phase of [
      Phase.Bidding,
      Phase.ChoosingTrump,
      Phase.Playing,
      Phase.TrickDone,
    ]) {
      expect(swapsInPhase.get(phase)).toBeGreaterThan(50);
    }
    expect(swapsThatMovedTheTeammate).toBeGreaterThan(50);
  }, 30_000);

  it("has only these fields", () => {
    for (const { series } of randomSeries(1)) {
      const view = seriesView(series, 0);
      expect(Object.keys(view).sort()).toEqual(
        [
          "numberOfGames",
          "gameNumber",
          "results",
          "totals",
          "winners",
          "game",
        ].sort()
      );
      expect(Object.keys(view.game).sort()).toEqual(
        [
          "seat",
          "phase",
          "turn",
          "opener",
          "hand",
          "cardCounts",
          "auction",
          "contract",
          "table",
          "tricks",
          "points",
          "moves",
          "teammate",
          "result",
        ].sort()
      );
    }
  });

  it("shows the seat's hand, moves and counts, and the points taken", () => {
    for (const { series } of randomSeries(2)) {
      const { game } = series;
      for (const seat of SEATS) {
        const view = playerView(game, seat);
        expect(view.hand).toEqual(game.hands[seat]);
        expect(view.cardCounts).toEqual(game.hands.map(hand => hand.length));

        // Anyone may clear a full trick. Any other move is for the seat whose
        // turn it is
        const canMove = turnOf(game) === seat || view.phase === Phase.TrickDone;
        expect(view.moves.length > 0).toBe(canMove);

        if (view.phase === Phase.GameOver) {
          const [first, second, third, fourth] = view.points;
          expect(first + second + third + fourth).toBe(TOTAL_CARD_POINTS);
        }
      }
    }
  });

  it("names the teammate only once the teammate card is played", () => {
    let game = afterTrumpChosen();
    // Not even in the view of seat 1, who can see the card in their own hand
    for (const seat of SEATS) {
      expect(playerView(game, seat).teammate).toBeNull();
    }
    expect(playerView(game, 1).hand).toContainEqual(card(14, Suit.Hearts));
    game = playMoves(game, {
      type: MoveType.PlayCard,
      seat: 0,
      card: card(3, Suit.Spades),
    });
    expect(playerView(game, 0).teammate).toBeNull();
    game = playMoves(game, {
      type: MoveType.PlayCard,
      seat: 1,
      card: card(14, Suit.Hearts),
    });
    for (const seat of SEATS) {
      expect(playerView(game, seat).teammate).toBe(1);
    }
  });

  it("gives the points of a trick to the seat that won it", () => {
    const game = playMoves(
      allPass(oneSuitEach()),
      {
        type: MoveType.ChooseTrump,
        seat: 0,
        trump: Suit.Hearts,
        teammateCard: card(14, Suit.Hearts),
      },
      // Seat 0 leads 30 points, and seat 1 wins them with a trump
      { type: MoveType.PlayCard, seat: 0, card: card(3, Suit.Spades) },
      { type: MoveType.PlayCard, seat: 1, card: card(3, Suit.Hearts) },
      { type: MoveType.PlayCard, seat: 2, card: card(3, Suit.Clubs) },
      { type: MoveType.PlayCard, seat: 3, card: card(3, Suit.Diamonds) }
    );
    expect(playerView(game, 2).points).toEqual([0, 30, 0, 0]);
  });

  it("gives the result only when the game is over", () => {
    for (const { series } of randomSeries(3)) {
      const view = seriesView(series, 2);
      const isGameOver = view.game.phase === Phase.GameOver;
      const gamesFinished = isGameOver ? view.gameNumber : view.gameNumber - 1;
      expect(view.results).toHaveLength(gamesFinished);
      expect(view.game.result !== null).toBe(isGameOver);
      if (isGameOver) {
        expect(view.game.teammate).toBe(view.game.result?.teammate);
      }
    }
  });

  it("cannot be used to change the series", () => {
    const phasesSeen = new Set<Phase>();
    for (const { series } of randomSeries(4)) {
      phasesSeen.add(phaseOf(series.game));
      const before = JSON.stringify(series);
      // The seat whose turn it is has moves in its view, which are checked too
      const seat = turnOf(series.game) ?? 0;
      changeEverythingIn(seriesView(series, seat));
      expect(JSON.stringify(series)).toBe(before);
    }
    expect(phasesSeen).toEqual(new Set(Object.values(Phase)));
  });
});
