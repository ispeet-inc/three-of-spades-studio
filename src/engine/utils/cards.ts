import {
  FIVE_POINTS,
  HIGH_CARD_POINTS,
  NUMBER_OF_PLAYERS,
  RANKS,
  SUITS,
  THREE_OF_SPADES_POINTS,
} from "../rules";
import { Suit } from "../types";
import type { Card, Rank, Seat } from "../types";

// The seat to the left, whose turn is next
export const nextSeat = (seat: Seat): Seat =>
  ((seat + 1) % NUMBER_OF_PLAYERS) as Seat;

// Every card once, in order
export const createDeck = (): Card[] =>
  SUITS.flatMap(suit => RANKS.map(rank => ({ suit, rank })));

// What a card is worth to the team that takes it
export const cardPoints = ({ suit, rank }: Card): number => {
  if (rank >= 10) return HIGH_CARD_POINTS;
  if (rank === 5) return FIVE_POINTS;
  if (rank === 3 && suit === Suit.Spades) return THREE_OF_SPADES_POINTS;
  return 0;
};

// Whether two cards have the same suit and rank
export const sameCard = (a: Card, b: Card): boolean =>
  a.suit === b.suit && a.rank === b.rank;

// By suit, then from low to high
export const sortCards = (cards: Card[]): Card[] =>
  [...cards].sort((a, b) => {
    if (a.suit === b.suit) return a.rank - b.rank;
    return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
  });
