// Where the game is now. It is worked out from what has happened, never stored
import { NUMBER_OF_PLAYERS, nextSeat, TRICKS_PER_GAME } from "../utils/cards";
import { bidWinner, nextBidder } from "./bidding";
import { trickWinner } from "./tricks";
import type { Game, Phase, Seat } from "../types";

// What the game is waiting for
export const phaseOf = (game: Game): Phase => {
  const isBiddingOver = bidWinner(game.auction) !== null;
  const isTrumpChosen = game.contract !== null;
  const isLastTrickDone = game.tricks.length === TRICKS_PER_GAME;
  const isTableFull = game.table.length === NUMBER_OF_PLAYERS;

  if (!isBiddingOver) return "bidding";
  if (!isTrumpChosen) return "choosingTrump";
  if (isLastTrickDone) return "gameOver";
  if (isTableFull) return "trickDone";
  return "playing";
};

// The seat that plays the next card
const nextToPlay = (game: Game): Seat => {
  // During a trick, play goes round the table
  if (game.table.length > 0) {
    const lastPlayed = game.table[game.table.length - 1];
    return nextSeat(lastPlayed.seat);
  }

  // The opener leads the first trick
  if (!game.contract || game.tricks.length === 0) return game.opener;

  // The winner of a trick leads the next one
  const lastTrick = game.tricks[game.tricks.length - 1];
  return trickWinner(lastTrick, game.contract.trump);
};

// The seat that has to act, or null when no particular seat does
export const turnOf = (game: Game): Seat | null => {
  switch (phaseOf(game)) {
    case "bidding":
      return nextBidder(game.auction);
    case "choosingTrump":
      return bidWinner(game.auction);
    case "playing":
      return nextToPlay(game);
    case "trickDone":
    case "gameOver":
      return null;
  }
};
