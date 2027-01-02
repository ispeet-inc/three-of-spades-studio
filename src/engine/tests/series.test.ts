import { MoveType, Rejection } from "../types";
import { describe, expect, it } from "vitest";
import { createDeck, nextSeat, SEATS } from "../utils/cards";
import { deal } from "../core/deal";
import { cardsInPlayOrder } from "../core/scoring";
import {
  applySeriesMove,
  createSeries,
  isSeriesOver,
  seriesResults,
  seriesTotals,
  seriesWinners,
  startNextGame,
  type NewSeriesOptions,
  type Series,
  type SeriesResult,
} from "../core/series";
import {
  finishedGame,
  newSeries,
  playRandomGame,
  unwrapSeries,
} from "./testHelpers";
import type { Card, Game, Move } from "../types";

const why = (result: SeriesResult) =>
  result.ok === false ? result.reason : "accepted";

// Plays the running game to its end through applySeriesMove
const playOut = (series: Series): Series =>
  playRandomGame(series.game, series.game.nextSeed).moves.reduce(
    (next, move) => unwrapSeries(applySeriesMove(next, move)),
    series
  );

const playSeries = (series: Series): Series[] => {
  const games = [playOut(series)];
  while (!isSeriesOver(games[games.length - 1])) {
    const next = unwrapSeries(startNextGame(games[games.length - 1]));
    games.push(playOut(next));
  }
  return games;
};

// Whether these hands are what some cut of the cards would deal
const dealtFromCut = (game: Game, cards: Card[]) =>
  cards.some((_, point) => {
    const rotated = [...cards.slice(point), ...cards.slice(0, point)];
    return JSON.stringify(deal(rotated)) === JSON.stringify(game.hands);
  });

describe("a new series", () => {
  it("rejects bad options", () => {
    const create = (options: unknown) =>
      why(createSeries(options as NewSeriesOptions));
    expect(create(undefined)).toBe(Rejection.BadSeed);
    expect(create({ seed: -1, length: 4 })).toBe(Rejection.BadSeed);
    for (const length of [0, 2, 5, "4", undefined]) {
      expect(create({ seed: 1, length })).toBe(Rejection.BadLength);
    }
    expect(create({ seed: 1, length: 4, deck: createDeck().slice(1) })).toBe(
      Rejection.BadDeck
    );
  });

  it("picks the first opener from the seed", () => {
    const openers = Array.from(
      { length: 40 },
      (_, seed) => newSeries(seed).game.opener
    );
    expect(new Set(openers)).toEqual(new Set(SEATS));
    expect(newSeries(5)).toEqual(newSeries(5));
  });

  it("can cut the last deck instead of shuffling", () => {
    const last = cardsInPlayOrder(playOut(newSeries(1, 1)).game);
    const next = unwrapSeries(createSeries({ seed: 2, length: 4, deck: last }));
    expect(dealtFromCut(next.game, last)).toBe(true);
    expect(dealtFromCut(newSeries(2).game, last)).toBe(false);
  });
});

describe("a series of 4", () => {
  const games = playSeries(newSeries(3));

  it("has 4 games, and the next seat opens each one", () => {
    expect(games).toHaveLength(4);
    const first = games[0].game.opener;
    const expected = [first];
    while (expected.length < 4) {
      expected.push(nextSeat(expected[expected.length - 1]));
    }
    expect(games.map(each => each.game.opener)).toEqual(expected);
  });

  it("deals each later game from a cut of the last game's cards", () => {
    for (let i = 1; i < games.length; i++) {
      const cards = cardsInPlayOrder(games[i - 1].game);
      expect(cards).toHaveLength(40);
      // games[i] is played out, so deal it again to see the hands
      const next = unwrapSeries(startNextGame(games[i - 1]));
      expect(dealtFromCut(next.game, cards)).toBe(true);
    }
  });

  it("adds up the scores for each seat", () => {
    const results = seriesResults(games[3]);
    expect(results).toHaveLength(4);
    expect(seriesTotals(games[3])).toEqual(
      SEATS.map(seat =>
        results.reduce((sum, result) => sum + result.scores[seat], 0)
      )
    );
  });

  it("starts no game after the last one", () => {
    expect(why(startNextGame(games[3]))).toBe(Rejection.SeriesOver);
  });

  it("has winners only once it is over", () => {
    for (const each of games.slice(0, 3)) {
      expect(seriesWinners(each)).toEqual([]);
    }
    expect(seriesWinners(games[3]).length).toBeGreaterThan(0);
  });

  it("survives a round trip through JSON", () => {
    let series = newSeries(3);
    const send = <T>(value: T) => JSON.parse(JSON.stringify(value)) as T;
    for (let i = 0; i < 4; i++) {
      for (const move of playRandomGame(series.game, i).moves) {
        const applied = applySeriesMove(send(series), send<Move>(move));
        expect(applied).toEqual(applySeriesMove(series, move));
        series = unwrapSeries(applied);
      }
      expect(send(series)).toEqual(series);
      if (i < 3) series = unwrapSeries(startNextGame(send(series)));
    }
    expect(isSeriesOver(series)).toBe(true);
  });
});

describe("a series", () => {
  it("starts the next game only when this one is over", () => {
    expect(why(startNextGame(newSeries(1)))).toBe(Rejection.GameNotOver);
  });

  it("passes on why a move was rejected", () => {
    expect(
      why(applySeriesMove(newSeries(1), { type: MoveType.NextTrick }))
    ).toBe(Rejection.WrongPhase);
  });

  it("of one game ends after it", () => {
    const series = playOut(newSeries(4, 1));
    expect(isSeriesOver(series)).toBe(true);
    expect(why(startNextGame(series))).toBe(Rejection.SeriesOver);
  });

  it("shares a win between all seats tied for first", () => {
    // The bid is not made, so both defenders score it
    const series: Series = {
      length: 1,
      earlier: [],
      game: finishedGame(165, 160),
    };
    expect(seriesTotals(series)).toEqual([0, 165, 0, 165]);
    expect(seriesWinners(series)).toEqual([1, 3]);
  });

  it("can end in a tie between all four seats", () => {
    const game = finishedGame(165, 160);
    const series: Series = { length: 4, earlier: [], game };
    const [lost] = seriesResults(series);
    const mirrored = { ...lost, scores: [165, 0, 165, 0] };
    const level: Series = {
      length: 4,
      earlier: [mirrored, lost, mirrored],
      game,
    };
    expect(seriesWinners(level)).toEqual([0, 1, 2, 3]);
  });
});
