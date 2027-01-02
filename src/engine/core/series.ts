// A series is a number of games in a row, with the scores added up. A single game
// is a series of 1
import { NUMBER_OF_PLAYERS, SEATS } from "../rules";
import { Phase, Rejection } from "../types";
import type { Card, Game, Move, Seat } from "../types";
import { nextSeat } from "../utils/cards";
import { randomBelow } from "../utils/random";
import { isObject, isSeed } from "../utils/validation";
import { applyMove, createGame } from "./game";
import { phaseOf } from "./phases";
import { cardsInPlayOrder, gameResult, type GameResult } from "./scoring";

// Everything that happened in a series. Totals and winners are worked out when
// asked and never stored. This holds the current game with all its hands: never
// send it to a player
export interface Series {
  // How many games the series has. Any number from 1 up
  numberOfGames: number;
  // The results of the games before the current one, oldest first
  earlierResults: GameResult[];
  // The current game. It stays here when it is over, until the next one starts
  game: Game;
}

// What createSeries needs to start a series
export interface NewSeriesOptions {
  // The random number to start from: the same seed always gives the same opener
  // and the same hands
  seed: number;
  numberOfGames: number;
  // The cards of the last game played before this series, in the order they were
  // played. Without them, a new deck is shuffled
  deck?: Card[];
}

// The new series, or the reason nothing changed
export type SeriesResult =
  | { ok: true; series: Series }
  | { ok: false; reason: Rejection };

// It is not allowed, and why
const reject = (reason: Rejection): SeriesResult => ({ ok: false, reason });
// It is allowed, and this is the series after it
const accept = (series: Series): SeriesResult => ({ ok: true, series });

// Whether a series can have this many games
const isNumberOfGames = (value: unknown): value is number =>
  Number.isInteger(value) && (value as number) >= 1;

// Start a series and deal its first game. The opener is picked at random
export const createSeries = (options: NewSeriesOptions): SeriesResult => {
  if (!isObject(options) || !isSeed(options.seed)) {
    return reject(Rejection.BadSeed);
  }
  const { seed, numberOfGames, deck } = options;
  if (!isNumberOfGames(numberOfGames)) {
    return reject(Rejection.BadNumberOfGames);
  }

  const [opener, seedForDeal] = randomBelow(seed, NUMBER_OF_PLAYERS);
  const firstGame = createGame({
    seed: seedForDeal,
    opener: opener as Seat,
    deck,
  });
  if (firstGame.ok === false) return reject(firstGame.reason);

  return accept({ numberOfGames, earlierResults: [], game: firstGame.game });
};

// Make a move in the current game
export const applySeriesMove = (series: Series, move: Move): SeriesResult => {
  const afterMove = applyMove(series.game, move);
  if (afterMove.ok === false) return reject(afterMove.reason);
  return accept({ ...series, game: afterMove.game });
};

// The result of every finished game, oldest first. This includes the current game
// once it is over
export const seriesResults = (series: Series): GameResult[] => {
  const currentResult = gameResult(series.game);
  if (currentResult === null) return series.earlierResults;
  return [...series.earlierResults, currentResult];
};

// Whether every game of the series is over
export const isSeriesOver = (series: Series): boolean => {
  const gamesFinished = seriesResults(series).length;
  return gamesFinished === series.numberOfGames;
};

// What each player has scored so far in the series. totals[2] is the total of
// seat 2
export const seriesTotals = (series: Series): number[] => {
  const totals = SEATS.map(() => 0);
  for (const result of seriesResults(series)) {
    for (const seat of SEATS) {
      totals[seat] += result.scores[seat];
    }
  }
  return totals;
};

// Who won the series: the player with the highest total, or all of them if there
// is a tie. Empty until the series is over
export const seriesWinners = (series: Series): Seat[] => {
  if (!isSeriesOver(series)) return [];
  const totals = seriesTotals(series);
  const highestTotal = Math.max(...totals);
  return SEATS.filter(seat => totals[seat] === highestTotal);
};

// Deal the next game of the series, once the current one is over
export const startNextGame = (series: Series): SeriesResult => {
  const finishedGame = series.game;
  if (phaseOf(finishedGame) !== Phase.GameOver) {
    return reject(Rejection.GameNotOver);
  }
  if (isSeriesOver(series)) return reject(Rejection.SeriesOver);

  // The next seat round the table opens. The cards of the finished game are cut
  // and dealt again, not shuffled
  const nextGame = createGame({
    seed: finishedGame.nextSeed,
    opener: nextSeat(finishedGame.opener),
    deck: cardsInPlayOrder(finishedGame),
  });
  if (nextGame.ok === false) return reject(nextGame.reason);

  return accept({
    ...series,
    earlierResults: seriesResults(series),
    game: nextGame.game,
  });
};
