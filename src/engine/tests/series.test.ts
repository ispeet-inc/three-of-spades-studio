import { describe, expect, it } from "vitest";
import { DECK_SIZE, GAMES_PER_SERIES, OPENING_BID, SEATS } from "../rules";
import { MoveType, Rejection } from "../types";
import { createDeck, nextSeat } from "../utils/cards";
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
} from "../core/series";
import {
  finishedGame,
  newSeries,
  outcomeOf,
  playRandomGame,
  unwrapSeries,
} from "./testHelpers";
import type { Card, Game, Move } from "../types";

// Plays the current game to its end, one series move at a time
const finishCurrentGame = (series: Series): Series => {
  const { moves } = playRandomGame(series.game, series.game.nextSeed);
  let next = series;
  for (const move of moves) {
    next = unwrapSeries(applySeriesMove(next, move));
  }
  return next;
};

// Plays the whole series. Returns the series as it was at the end of each game
const playSeries = (series: Series): Series[] => {
  let current = finishCurrentGame(series);
  const afterEachGame = [current];
  while (!isSeriesOver(current)) {
    current = finishCurrentGame(unwrapSeries(startNextGame(current)));
    afterEachGame.push(current);
  }
  return afterEachGame;
};

// Whether cutting these cards somewhere, and dealing them, gives these hands
const isDealtFromCut = (game: Game, cards: Card[]): boolean => {
  const hands = JSON.stringify(game.hands);
  for (let cutAt = 0; cutAt < cards.length; cutAt++) {
    const cutCards = [...cards.slice(cutAt), ...cards.slice(0, cutAt)];
    if (JSON.stringify(deal(cutCards)) === hands) return true;
  }
  return false;
};

describe("a new series", () => {
  it("rejects bad options", () => {
    const create = (options: unknown) =>
      outcomeOf(createSeries(options as NewSeriesOptions));

    expect(create(undefined)).toBe(Rejection.BadSeed);
    expect(create({ seed: -1, numberOfGames: 4 })).toBe(Rejection.BadSeed);
    for (const numberOfGames of [0, -1, 1.5, NaN, Infinity, "4", undefined]) {
      expect(create({ seed: 1, numberOfGames })).toBe(
        Rejection.BadNumberOfGames
      );
    }
    const missingOneCard = createDeck().slice(1);
    expect(create({ seed: 1, numberOfGames: 4, deck: missingOneCard })).toBe(
      Rejection.BadDeck
    );
  });

  it("picks the first opener from the seed", () => {
    const openers = new Set();
    for (let seed = 0; seed < 40; seed++) {
      openers.add(newSeries(seed).game.opener);
    }
    expect(openers).toEqual(new Set(SEATS));
    expect(newSeries(5)).toEqual(newSeries(5));
  });

  it("can cut the last deck instead of shuffling", () => {
    const lastGame = finishCurrentGame(newSeries(1)).game;
    const deck = cardsInPlayOrder(lastGame);

    const fromLastDeck = unwrapSeries(
      createSeries({ seed: 2, numberOfGames: 4, deck })
    );
    expect(isDealtFromCut(fromLastDeck.game, deck)).toBe(true);
    const fromNewDeck = newSeries(2);
    expect(isDealtFromCut(fromNewDeck.game, deck)).toBe(false);
  });
});

describe("a series of the usual length", () => {
  const afterEachGame = playSeries(newSeries(3));
  const beforeTheEnd = afterEachGame.slice(0, -1);
  const atTheEnd = afterEachGame[afterEachGame.length - 1];

  it("has 4 games, and the next seat opens each one", () => {
    expect(GAMES_PER_SERIES).toBe(4);
    expect(afterEachGame).toHaveLength(4);
    for (let i = 1; i < afterEachGame.length; i++) {
      const lastOpener = afterEachGame[i - 1].game.opener;
      expect(afterEachGame[i].game.opener).toBe(nextSeat(lastOpener));
    }
  });

  it("deals each later game from a cut of the last game's cards", () => {
    for (const series of beforeTheEnd) {
      const cards = cardsInPlayOrder(series.game);
      expect(cards).toHaveLength(DECK_SIZE);
      const next = unwrapSeries(startNextGame(series));
      expect(isDealtFromCut(next.game, cards)).toBe(true);
    }
  });

  it("adds up the scores for each seat", () => {
    const results = seriesResults(atTheEnd);
    expect(results).toHaveLength(4);
    const totals = seriesTotals(atTheEnd);
    for (const seat of SEATS) {
      const [first, second, third, fourth] = results.map(
        result => result.scores[seat]
      );
      expect(totals[seat]).toBe(first + second + third + fourth);
    }
  });

  it("starts no game after the last one", () => {
    expect(outcomeOf(startNextGame(atTheEnd))).toBe(Rejection.SeriesOver);
  });

  it("has winners only once it is over", () => {
    for (const series of beforeTheEnd) {
      expect(seriesWinners(series)).toEqual([]);
    }
    expect(seriesWinners(atTheEnd).length).toBeGreaterThan(0);
  });

  it("survives a round trip through JSON", () => {
    const send = <T>(value: T) => JSON.parse(JSON.stringify(value)) as T;
    let series = newSeries(3);
    for (;;) {
      for (const move of playRandomGame(series.game, 1).moves) {
        const afterMove = applySeriesMove(send(series), send<Move>(move));
        expect(afterMove).toEqual(applySeriesMove(series, move));
        series = unwrapSeries(afterMove);
      }
      expect(send(series)).toEqual(series);
      if (isSeriesOver(series)) break;
      series = unwrapSeries(startNextGame(send(series)));
    }
    expect(seriesResults(series)).toHaveLength(4);
  });
});

describe("a series", () => {
  it("can have any number of games", () => {
    for (const numberOfGames of [1, 2, 3, 7]) {
      const afterEachGame = playSeries(newSeries(4, numberOfGames));
      expect(afterEachGame).toHaveLength(numberOfGames);
      const atTheEnd = afterEachGame[numberOfGames - 1];
      expect(outcomeOf(startNextGame(atTheEnd))).toBe(Rejection.SeriesOver);
    }
  });

  it("starts the next game only when this one is over", () => {
    expect(outcomeOf(startNextGame(newSeries(1)))).toBe(Rejection.GameNotOver);
  });

  it("passes on why a move was rejected", () => {
    const tooEarly = applySeriesMove(newSeries(1), {
      type: MoveType.NextTrick,
    });
    expect(outcomeOf(tooEarly)).toBe(Rejection.WrongPhase);
  });

  it("shares a win between all seats tied for first", () => {
    // The bidding team takes too few points, so both defenders score the bid
    const series: Series = {
      numberOfGames: 1,
      earlierResults: [],
      game: finishedGame(OPENING_BID, 160),
    };
    expect(seriesTotals(series)).toEqual([0, 165, 0, 165]);
    expect(seriesWinners(series)).toEqual([1, 3]);
  });

  it("can end in a tie between all four seats", () => {
    // Seats 1 and 3 score in two games, and seats 0 and 2 in the other two
    const game = finishedGame(OPENING_BID, 160);
    const oneGame = { numberOfGames: 1, earlierResults: [], game };
    const [oddSeatsScore] = seriesResults(oneGame);
    const evenSeatsScore = { ...oddSeatsScore, scores: [165, 0, 165, 0] };
    const series: Series = {
      numberOfGames: 4,
      earlierResults: [evenSeatsScore, oddSeatsScore, evenSeatsScore],
      game,
    };
    expect(seriesWinners(series)).toEqual([0, 1, 2, 3]);
  });
});
