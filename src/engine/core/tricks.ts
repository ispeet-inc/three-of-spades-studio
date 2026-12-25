import { cardPoints } from "../utils/cards";
import type { Card, Game, Play, Seat, Suit } from "../types";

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

// The card points in a trick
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
