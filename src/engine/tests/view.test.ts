import { MoveType, Phase, Suit } from "../types";
import { describe, expect, it } from "vitest";
import { bidWinner } from "../core/bidding";
import { sameCard, SEATS, sortCards } from "../utils/cards";
import { applyMove } from "../core/game";
import { randomBelow } from "../utils/random";
import { teammateOf } from "../core/scoring";
import { applySeriesMove, startNextGame, type Series } from "../core/series";
import {
  allPass,
  card,
  move,
  newSeries,
  oneSuitEach,
  randomMove,
  unwrapSeries,
} from "./testHelpers";
import { phaseOf, turnOf } from "../core/stages";
import type { Card, Game, Move, Seat } from "../types";
import { playerView, seriesView } from "../core/view";

interface Step {
  series: Series;
  // The running game as it was dealt, and the moves made in it since
  dealt: Game;
  moves: Move[];
}

// Every position of a random series
const randomSeries = (seed: number): Step[] => {
  let series = newSeries(seed);
  let dealt = series.game;
  let moves: Move[] = [];
  let moveSeed = seed;
  const steps: Step[] = [{ series, dealt, moves }];
  for (;;) {
    if (phaseOf(series.game) === Phase.GameOver) {
      const next = startNextGame(series);
      if (next.ok === false) return steps;
      series = next.series;
      dealt = series.game;
      moves = [];
    } else {
      let chosen: Move;
      [chosen, moveSeed] = randomMove(series.game, moveSeed);
      series = unwrapSeries(applySeriesMove(series, chosen));
      moves = [...moves, chosen];
    }
    steps.push({ series, dealt, moves });
  }
};

// The same moves after two seats were dealt each other's card, or null if the
// engine does not allow them then. The next seed is changed too
const swapped = (dealt: Game, moves: Move[], one: Card, two: Card) => {
  let game: Game = {
    ...dealt,
    nextSeed: (dealt.nextSeed + 1) >>> 0,
    hands: dealt.hands.map(hand =>
      sortCards(
        hand.map(each => {
          if (sameCard(each, one)) return two;
          return sameCard(each, two) ? one : each;
        })
      )
    ),
  };
  for (const each of moves) {
    const applied = applyMove(game, each);
    if (applied.ok === false) return null;
    game = applied.game;
  }
  return game;
};

const playing = (teammateCard = card(14, Suit.Hearts)) =>
  move(allPass(oneSuitEach()), {
    type: MoveType.ChooseTrump,
    seat: 0,
    trump: Suit.Spades,
    teammateCard,
  });

// Changes everything that can be reached from the value
const scribble = (value: unknown) => {
  if (!value || typeof value !== "object") return;
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    scribble(record[key]);
    record[key] = "changed";
  }
  if (Array.isArray(value)) value.push("added");
};

describe("a view", () => {
  it("does not change when two other seats swap hidden cards", () => {
    const swaps: Partial<Record<Phase, number>> = {};
    let teammateMoved = 0;
    let pickSeed = 1;
    const pick = <T>(items: T[]): T => {
      let index: number;
      [index, pickSeed] = randomBelow(pickSeed, items.length);
      return items[index];
    };

    for (let seed = 0; seed < 15; seed++) {
      for (const { series, dealt, moves } of randomSeries(seed)) {
        const { game } = series;
        for (const seat of SEATS) {
          const others = SEATS.filter(
            other => other !== seat && game.hands[other].length > 0
          );
          if (others.length < 2) continue;
          const first = pick(others);
          const second = pick(others.filter(other => other !== first));
          const changed = swapped(
            dealt,
            moves,
            pick(game.hands[first]),
            pick(game.hands[second])
          );
          if (!changed) continue;

          expect(changed.hands[first]).not.toEqual(game.hands[first]);
          expect(seriesView({ ...series, game: changed }, seat)).toEqual(
            seriesView(series, seat)
          );
          const phase = phaseOf(game);
          swaps[phase] = (swaps[phase] ?? 0) + 1;
          if (teammateOf(changed) !== teammateOf(game)) teammateMoved++;
        }
      }
    }

    // The swaps really happened, including ones that change who the teammate is
    for (const phase of [
      Phase.Bidding,
      Phase.ChoosingTrump,
      Phase.Playing,
      Phase.TrickDone,
    ] as const) {
      expect(swaps[phase]).toBeGreaterThan(50);
    }
    expect(teammateMoved).toBeGreaterThan(50);
  }, 30_000);

  it("has only these fields", () => {
    for (const { series } of randomSeries(1)) {
      const view = seriesView(series, 0);
      expect(Object.keys(view).sort()).toEqual(
        ["length", "gameNumber", "results", "totals", "winners", "game"].sort()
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
        expect(view.moves.length > 0).toBe(
          turnOf(game) === seat || view.phase === Phase.TrickDone
        );
        if (view.phase === Phase.GameOver) {
          expect(view.points.reduce((a, b) => a + b)).toBe(250);
        }
      }
    }
  });

  it("names the teammate only once the teammate card is played", () => {
    let game = playing();
    // Seat 1 holds the ace of hearts and knows it from the hand
    for (const seat of SEATS) {
      expect(playerView(game, seat).teammate).toBeNull();
    }
    expect(playerView(game, 1).hand).toContainEqual(card(14, Suit.Hearts));
    game = move(game, {
      type: MoveType.PlayCard,
      seat: 0,
      card: card(3, Suit.Spades),
    });
    expect(playerView(game, 0).teammate).toBeNull();
    game = move(game, {
      type: MoveType.PlayCard,
      seat: 1,
      card: card(14, Suit.Hearts),
    });
    for (const seat of SEATS) {
      expect(playerView(game, seat).teammate).toBe(1);
    }
  });

  it("gives the result only when the game is over", () => {
    for (const { series } of randomSeries(3)) {
      const view = seriesView(series, 2);
      const over = view.game.phase === Phase.GameOver;
      expect(view.game.result !== null).toBe(over);
      expect(view.results).toHaveLength(view.gameNumber - (over ? 0 : 1));
      if (over) expect(view.game.teammate).toBe(view.game.result?.teammate);
    }
  });

  it("cannot be used to change the series", () => {
    const steps = randomSeries(4);
    const phases = new Set<Phase>();
    for (const { series } of steps) {
      const before = JSON.stringify(series);
      const seat: Seat =
        turnOf(series.game) ?? (bidWinner(series.game.auction) as Seat);
      phases.add(phaseOf(series.game));
      scribble(seriesView(series, seat));
      expect(JSON.stringify(series)).toBe(before);
    }
    expect(phases.size).toBe(5);
  });
});
