import { NUMBER_OF_PLAYERS, cardPoints } from "../utils/cards";
import type { Card, Game, PlayedCard, Seat, Suit } from "../types";

// The highest trump wins, or else the highest card of the suit that was led
export const trickWinner = (trick: PlayedCard[], trump: Suit): Seat => {
  const trumps = trick.filter(played => played.card.suit === trump);
  const contenders = trumps.length
    ? trumps
    : trick.filter(played => played.card.suit === trick[0].card.suit);
  return contenders.reduce((best, played) =>
    played.card.rank > best.card.rank ? played : best
  ).seat;
};

// The card points in a trick
export const trickPoints = (trick: PlayedCard[]): number =>
  trick.reduce((sum, played) => sum + cardPoints(played.card), 0);

// Includes a full trick that is still on the table
export const completedTricks = (game: Game): PlayedCard[][] =>
  game.table.length === NUMBER_OF_PLAYERS
    ? [...game.tricks, game.table]
    : game.tricks;

// The cards of the hand that may be played on this table
export const playableCards = (hand: Card[], table: PlayedCard[]): Card[] => {
  const following = hand.filter(card => card.suit === table[0]?.card.suit);
  return following.length ? following : hand;
};
