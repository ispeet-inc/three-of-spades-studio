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
// rules.ts  every number the rules use: players, deck, bids and bonuses
// utils/  cards, seeded random numbers and input checks
// tests/  tests and their helpers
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
export { phaseOf, turnOf } from "./core/stages";
export { completedTricks, trickWinner } from "./core/tricks";
export { MAX_BID, NUMBER_OF_PLAYERS, OPENING_BID, SEATS, SUITS } from "./rules";
export { MoveType, Phase, Rejection, Suit } from "./types";
export type * from "./types";
