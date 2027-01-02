import { Suit } from "../types";
import type { Card, Rank, Seat } from "../types";

export const NUMBER_OF_PLAYERS = 4;
export const SEATS: readonly Seat[] = [0, 1, 2, 3];
export const SUITS: readonly Suit[] = [
  Suit.Spades,
  Suit.Hearts,
  Suit.Clubs,
  Suit.Diamonds,
];
export const RANKS: readonly Rank[] = [3, 5, 7, 8, 9, 10, 11, 12, 13, 14];

export const TRICKS_PER_GAME = 10;

// The seat to the left, whose turn is next
export const nextSeat = (seat: Seat): Seat =>
  ((seat + 1) % NUMBER_OF_PLAYERS) as Seat;

// All 40 cards, in order
export const createDeck = (): Card[] =>
  SUITS.flatMap(suit => RANKS.map(rank => ({ suit, rank })));

// What a card is worth to the team that takes it
export const cardPoints = ({ suit, rank }: Card): number => {
  if (rank >= 10) return 10;
  if (rank === 5) return 5;
  if (rank === 3 && suit === Suit.Spades) return 30;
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
