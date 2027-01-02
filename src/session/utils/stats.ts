import type { SeriesView } from "@/engine";
import {
  loadStats,
  saveStats,
  updateGameStats,
  updateSeriesStats,
} from "@/lib/statsEngine";
import { GameMode } from "@/types/game";
import type { GameLogEntry, SeriesLogEntry } from "@/types/stats";

// What the statistics keep of the last finished game
export const gameEntry = (view: SeriesView): GameLogEntry => {
  const { seat } = view.game;
  const result = view.results[view.results.length - 1];
  const score = result.scores[seat];
  // Only the winning team scores
  const isWon = score > 0;
  return {
    mode: view.numberOfGames > 1 ? GameMode.Series : GameMode.Single,
    isWon,
    score,
    bidPlaced: result.bidWinner === seat,
    whitewash: isWon && result.whitewash,
    timestamp: new Date().toISOString(),
  };
};

// What the statistics keep of a finished series. A tie is a win for everyone
export const seriesEntry = (view: SeriesView): SeriesLogEntry => {
  const { seat } = view.game;
  return {
    isWon: view.winners.includes(seat),
    score: view.totals[seat],
    timestamp: new Date().toISOString(),
  };
};

// Saves the last finished game to the statistics
export const recordGame = (view: SeriesView) =>
  saveStats(updateGameStats(loadStats(), gameEntry(view)));

// Saves a finished series to the statistics
export const recordSeries = (view: SeriesView) =>
  saveStats(updateSeriesStats(loadStats(), seriesEntry(view)));
