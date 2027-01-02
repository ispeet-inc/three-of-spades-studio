import { Phase, Rejection } from "../types";
import { NUMBER_OF_PLAYERS, nextSeat, SEATS } from "../utils/cards";
import { applyMove, createGame } from "./game";
import { randomBelow } from "../utils/random";
import { gameResult, cardsInPlayOrder, type GameResult } from "./scoring";
import { phaseOf } from "./stages";
import type { Card, Game, Move, Seat } from "../types";
import { isObject, isSeed } from "../utils/validation";

// A single game, or a series of 4
export type SeriesLength = 1 | 4;

// Totals, winners and the next deal are worked out from this and never stored.
// It holds the running Game, so never send it to a player
export interface Series {
  length: SeriesLength;
  // Results of the games before the running one
  earlier: GameResult[];
  game: Game;
}

export interface NewSeriesOptions {
  seed: number;
  length: SeriesLength;
  // The cards of the last game played, if there was one
  deck?: Card[];
}

export type SeriesResult =
  | { ok: true; series: Series }
  | { ok: false; reason: Rejection };

// The move is not allowed, and why
const reject = (reason: Rejection): SeriesResult => ({ ok: false, reason });
// The move is allowed, and this is the series after it
const accept = (series: Series): SeriesResult => ({ ok: true, series });

// The seed picks who opens the first game, and then deals it
export const createSeries = (options: NewSeriesOptions): SeriesResult => {
  if (!isObject(options) || !isSeed(options.seed)) {
    return reject(Rejection.BadSeed);
  }
  const { seed, length, deck } = options;
  if (length !== 1 && length !== 4) return reject(Rejection.BadLength);

  const [opener, dealSeed] = randomBelow(seed, NUMBER_OF_PLAYERS);
  const created = createGame({ seed: dealSeed, opener: opener as Seat, deck });
  if (created.ok === false) return reject(created.reason);
  return accept({ length, earlier: [], game: created.game });
};

// applyMove for the running game
export const applySeriesMove = (series: Series, move: Move): SeriesResult => {
  const applied = applyMove(series.game, move);
  if (applied.ok === false) return reject(applied.reason);
  return accept({ ...series, game: applied.game });
};

// Every finished game, including the running one once it is over
export const seriesResults = (series: Series): GameResult[] => {
  const result = gameResult(series.game);
  return result ? [...series.earlier, result] : series.earlier;
};

// Whether the last game of the series is over
export const isSeriesOver = (series: Series): boolean =>
  seriesResults(series).length === series.length;

// Indexed by seat
export const seriesTotals = (series: Series): number[] => {
  const results = seriesResults(series);
  return SEATS.map(seat =>
    results.reduce((sum, result) => sum + result.scores[seat], 0)
  );
};

// Every seat tied for the highest total. Empty until the series is over
export const seriesWinners = (series: Series): Seat[] => {
  if (!isSeriesOver(series)) return [];
  const totals = seriesTotals(series);
  const best = Math.max(...totals);
  return SEATS.filter(seat => totals[seat] === best);
};

// The next seat opens, with the last game's cards cut. The finished game's
// nextSeed seeds the deal
export const startNextGame = (series: Series): SeriesResult => {
  if (phaseOf(series.game) !== Phase.GameOver) {
    return reject(Rejection.GameNotOver);
  }
  if (isSeriesOver(series)) return reject(Rejection.SeriesOver);

  const created = createGame({
    seed: series.game.nextSeed,
    opener: nextSeat(series.game.opener),
    deck: cardsInPlayOrder(series.game),
  });
  if (created.ok === false) return reject(created.reason);
  return accept({
    length: series.length,
    earlier: seriesResults(series),
    game: created.game,
  });
};
