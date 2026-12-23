import { bidWinner, nextBidder } from "./bidding";
import { cardPoints, nextSeat, TRICKS_PER_GAME } from "./cards";
import type { Card, Game, Phase, Play, Seat, Suit } from "./types";

// The highest trump wins, or else the highest card of the suit that was led
export const trickWinner = (trick: Play[], trump: Suit): Seat => {
  const trumps = trick.filter(play => play.card.suit === trump);
  const contenders = trumps.length
    ? trumps
    : trick.filter(play => play.card.suit === trick[0].card.suit);
  return contenders.reduce((best, play) =>
    play.card.rank > best.card.rank ? play : best
  ).seat;
};

export const trickPoints = (trick: Play[]): number =>
  trick.reduce((sum, play) => sum + cardPoints(play.card), 0);

// Includes a full trick that is still on the table
export const completedTricks = (game: Game): Play[][] =>
  game.table.length === 4 ? [...game.tricks, game.table] : game.tricks;

// The cards of the hand that may be played on this table
export const playableCards = (hand: Card[], table: Play[]): Card[] => {
  const following = hand.filter(card => card.suit === table[0]?.card.suit);
  return following.length ? following : hand;
};

export const phaseOf = (game: Game): Phase => {
  if (!game.contract) {
    return bidWinner(game.auction) === null ? "bidding" : "choosingTrump";
  }
  if (game.tricks.length === TRICKS_PER_GAME) return "gameOver";
  return game.table.length === 4 ? "trickDone" : "playing";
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
