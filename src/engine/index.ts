// The game engine: (game, move) -> new game, or the reason it is not allowed.
// Everything outside this folder imports from here.
// README.md has a map of the files
export { bidWinner, currentBid, lowestNextBid } from "./core/bidding";
export {
  cardPoints,
  createDeck,
  includesCard,
  nextSeat,
  sameCard,
} from "./utils/cards";
export { randomBelow } from "./utils/random";
export { applyMove, createGame, legalMoves } from "./core/game";
export {
  gameResult,
  isTeammateRevealed,
  cardsInPlayOrder,
  teammateOf,
  teamPoints,
  type GameResult,
  type TeamPoints,
} from "./core/scoring";
export {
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
} from "./core/series";
export { phaseOf, turnOf } from "./core/phases";
export { completedTricks, trickWinner } from "./core/tricks";
export {
  playerView,
  seriesView,
  type PlayerView,
  type SeriesView,
} from "./core/view";
export {
  GAMES_PER_SERIES,
  DECK_SIZE,
  MAX_BID,
  NUMBER_OF_PLAYERS,
  OPENING_BID,
  SEATS,
  SUITS,
} from "./rules";
export { MoveType, Phase, Rejection, Suit } from "./types";
export type * from "./types";
