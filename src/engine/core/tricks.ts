import { NUMBER_OF_PLAYERS, cardPoints } from "../utils/cards";
import type { Card, Game, PlayedCard, Seat, Suit } from "../types";

// The highest trump wins, or else the highest card of the suit that was led
export const trickWinner = (trick: PlayedCard[], trump: Suit): Seat => {
  const runningSuit = trick[0].card.suit;
  const trumpCards = trick.filter(played => played.card.suit === trump);
  const runningSuitCards = trick.filter(
    played => played.card.suit === runningSuit
  );

  const contenders = trumpCards.length > 0 ? trumpCards : runningSuitCards;
  const winner = contenders.reduce((best, played) =>
    played.card.rank > best.card.rank ? played : best
  );
  return winner.seat;
};

// The card points in a trick
export const trickPoints = (trick: PlayedCard[]): number =>
  trick.reduce((sum, played) => sum + cardPoints(played.card), 0);

// Includes a full trick that is still on the table
export const completedTricks = (game: Game): PlayedCard[][] => {
  const isTableFull = game.table.length === NUMBER_OF_PLAYERS;
  return isTableFull ? [...game.tricks, game.table] : game.tricks;
};

// The cards of the hand that may be played on this table: those of the running
// suit, or any card if there are none
export const playableCards = (hand: Card[], table: PlayedCard[]): Card[] => {
  if (table.length === 0) return hand;

  const runningSuit = table[0].card.suit;
  const runningSuitCards = hand.filter(card => card.suit === runningSuit);
  return runningSuitCards.length > 0 ? runningSuitCards : hand;
};
