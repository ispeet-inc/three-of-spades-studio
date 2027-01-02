import {
  FIVE_POINTS,
  HIGH_CARD_POINTS,
  LOWEST_HIGH_CARD,
  NUMBER_OF_PLAYERS,
  RANKS,
  SUITS,
  THREE_OF_SPADES_POINTS,
} from "../rules";
import { Suit } from "../types";
import type { Card, Rank, Seat } from "../types";

// The next seat round the table. After the last seat comes seat 0 again
export const nextSeat = (seat: Seat): Seat =>
  ((seat + 1) % NUMBER_OF_PLAYERS) as Seat;

// Every card once, in order
export const createDeck = (): Card[] => {
  const deck: Card[] = [];
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      deck.push({ suit, rank });
    }
  }
  return deck;
};

// What a card is worth to the team that takes it
export const cardPoints = ({ suit, rank }: Card): number => {
  if (rank >= LOWEST_HIGH_CARD) return HIGH_CARD_POINTS;
  if (rank === 5) return FIVE_POINTS;
  if (rank === 3 && suit === Suit.Spades) return THREE_OF_SPADES_POINTS;
  return 0;
};

// Whether two cards have the same suit and rank
export const sameCard = (a: Card, b: Card): boolean =>
  a.suit === b.suit && a.rank === b.rank;

// Whether this card is among these cards
export const includesCard = (cards: Card[], card: Card): boolean =>
  cards.some(held => sameCard(held, card));

// Group the cards by suit, and order each suit from low to high. Returns a copy
export const sortCards = (cards: Card[]): Card[] =>
  [...cards].sort((a, b) => {
    if (a.suit === b.suit) return a.rank - b.rank;
    return SUITS.indexOf(a.suit) - SUITS.indexOf(b.suit);
  });
