// Where the game is now. It is worked out from what has happened, never stored
import { NUMBER_OF_PLAYERS, nextSeat, TRICKS_PER_GAME } from "../utils/cards";
import { bidWinner, nextBidder } from "./bidding";
import { trickWinner } from "./tricks";
import type { Game, Phase, Seat } from "../types";

// What the game is waiting for
export const phaseOf = (game: Game): Phase => {
  if (!game.contract) {
    return bidWinner(game.auction) === null ? "bidding" : "choosingTrump";
  }
  if (game.tricks.length === TRICKS_PER_GAME) return "gameOver";
  return game.table.length === NUMBER_OF_PLAYERS ? "trickDone" : "playing";
};

// The seat that has to act, or null when no particular seat does
export const turnOf = (game: Game): Seat | null => {
  switch (phaseOf(game)) {
    case "bidding":
      return nextBidder(game.auction);
    case "choosingTrump":
      return bidWinner(game.auction);
    case "playing": {
      const last = game.table[game.table.length - 1];
      if (last) return nextSeat(last.seat);
      const previous = game.tricks[game.tricks.length - 1];
      // The opener leads the first trick, then whoever won the last one
      return previous && game.contract
        ? trickWinner(previous, game.contract.trump)
        : game.opener;
    }
    default:
      return null;
  }
};
