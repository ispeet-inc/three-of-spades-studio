// Where the game is now. It is worked out from what has happened, never stored
import { NUMBER_OF_PLAYERS, TRICKS_PER_GAME } from "../rules";
import { Phase } from "../types";
import { nextSeat } from "../utils/cards";
import { bidWinner, nextBidder } from "./bidding";
import { trickWinner } from "./tricks";
import type { Contract, Game, Seat } from "../types";

// What the game is waiting for
export const phaseOf = (game: Game): Phase => {
  const isBiddingOver = bidWinner(game.auction) !== null;
  const isTrumpChosen = game.contract !== null;
  const isLastTrickDone = game.tricks.length === TRICKS_PER_GAME;
  const isTableFull = game.table.length === NUMBER_OF_PLAYERS;

  if (!isBiddingOver) return Phase.Bidding;
  if (!isTrumpChosen) return Phase.ChoosingTrump;
  if (isLastTrickDone) return Phase.GameOver;
  if (isTableFull) return Phase.TrickDone;
  return Phase.Playing;
};

// The seat that plays the next card
const nextToPlay = (game: Game): Seat => {
  // During a trick, play goes round the table
  if (game.table.length > 0) {
    const lastPlayed = game.table[game.table.length - 1];
    return nextSeat(lastPlayed.seat);
  }

  // The opener leads the first trick
  if (game.tricks.length === 0) return game.opener;

  // The winner of a trick leads the next one. There is always a contract here,
  // as no card can be played before the trump is chosen
  const { trump } = game.contract as Contract;
  const lastTrick = game.tricks[game.tricks.length - 1];
  return trickWinner(lastTrick, trump);
};

// Whose turn it is. Null when a full trick is on the table or the game is over, as
// the game is not waiting for any one player then
export const turnOf = (game: Game): Seat | null => {
  switch (phaseOf(game)) {
    case Phase.Bidding:
      return nextBidder(game.auction);
    case Phase.ChoosingTrump:
      return bidWinner(game.auction);
    case Phase.Playing:
      return nextToPlay(game);
    case Phase.TrickDone:
    case Phase.GameOver:
      return null;
  }
};
