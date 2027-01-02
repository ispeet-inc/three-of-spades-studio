// The game engine: (game, move) -> new game, or the reason it is not allowed.
// Everything outside this folder imports from here.
//
// core/   the rules, in the order of play: game.ts calls the others
//         game      create a game, apply a move, list the legal moves
//         stages    which phase it is and whose turn
//         deal      shuffle, cut and deal
//         bidding   the auction
//         tricks    following suit and who wins a trick
//         scoring   teams, points and the result
//         series    1 or 4 games in a row
//         view      what one seat may see
// utils/  cards, seeded random numbers and input checks
// tests/  tests and their helpers
export { randomBelow } from "./utils/random";
export {
  bidWinner,
  currentBid,
  MAX_BID,
  minimumRaise,
  OPENING_BID,
} from "./core/bidding";
export {
  cardPoints,
  createDeck,
  NUMBER_OF_PLAYERS,
  sameCard,
  SEATS,
  SUITS,
} from "./utils/cards";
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
  type SeriesLength,
  type SeriesResult,
} from "./core/series";
export { phaseOf, turnOf } from "./core/stages";
export { completedTricks, trickWinner } from "./core/tricks";
export { MoveType, Phase, Rejection, Suit } from "./types";
export type * from "./types";
export {
  playerView,
  seriesView,
  type PlayerView,
  type SeriesView,
} from "./core/view";
