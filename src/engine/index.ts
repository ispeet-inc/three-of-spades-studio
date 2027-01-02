// The game engine: (game, move) -> new game, or the reason it is not allowed.
// Everything outside this folder imports from here.
// README.md has a map of the files
export { bidWinner, currentBid } from "./core/bidding";
export { cardPoints, createDeck, sameCard } from "./utils/cards";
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
export { phaseOf, turnOf } from "./core/phases";
export { completedTricks, trickWinner } from "./core/tricks";
export { MAX_BID, NUMBER_OF_PLAYERS, OPENING_BID, SEATS, SUITS } from "./rules";
export { MoveType, Phase, Rejection, Suit } from "./types";
export type * from "./types";
