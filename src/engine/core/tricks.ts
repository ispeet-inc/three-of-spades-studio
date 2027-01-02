// A trick is one round of the table: each player plays one card. The first card
// sets the running suit, which the others must follow if they can
import { NUMBER_OF_PLAYERS } from "../rules";
import { cardPoints } from "../utils/cards";
import type { Card, Game, PlayedCard, Seat, Suit } from "../types";

// Who wins the trick: the highest trump, or else the highest card of the running
// suit. Example: clubs are led and hearts are trump. A 3 of hearts beats the ace
// of clubs, and an ace of diamonds cannot win
export const trickWinner = (trick: PlayedCard[], trump: Suit): Seat => {
  const runningSuit = trick[0].card.suit;
  const trumpCards = trick.filter(played => played.card.suit === trump);
  const runningSuitCards = trick.filter(
    played => played.card.suit === runningSuit
  );

  // Only these cards can win. If anyone played a trump, it has to be a trump
  const contenders = trumpCards.length > 0 ? trumpCards : runningSuitCards;

  let highest = contenders[0];
  for (const played of contenders) {
    if (played.card.rank > highest.card.rank) {
      highest = played;
    }
  }
  return highest.seat;
};

// The card points in a trick, added up
export const trickPoints = (trick: PlayedCard[]): number => {
  let points = 0;
  for (const played of trick) {
    points += cardPoints(played.card);
  }
  return points;
};

// Every trick with all its cards played. A full trick stays on the table for a
// moment before it moves to game.tricks, and it already counts here
export const completedTricks = (game: Game): PlayedCard[][] => {
  const isTableFull = game.table.length === NUMBER_OF_PLAYERS;
  return isTableFull ? [...game.tricks, game.table] : game.tricks;
};

// The cards of this hand that the rules allow on this table. Example: clubs are
// led. With clubs in hand, only those clubs. Without, any card, even a trump
export const playableCards = (hand: Card[], table: PlayedCard[]): Card[] => {
  // The first player of a trick may lead any card
  if (table.length === 0) return hand;

  const runningSuit = table[0].card.suit;
  const runningSuitCards = hand.filter(card => card.suit === runningSuit);
  // Follow suit if possible. If not, the whole hand is allowed
  return runningSuitCards.length > 0 ? runningSuitCards : hand;
};
