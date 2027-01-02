import { DECK_SIZE, RANKS, SEATS, SUITS } from "../rules";
import { MoveType } from "../types";
import type { Card, Move, Rank, Seat, Suit } from "../types";

// Checks for values that come from a caller, who may send anything

// Whether it is an object, so its fields can be read
export const isObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

// Whether it is a seat, 0 to 3
export const isSeat = (value: unknown): value is Seat =>
  SEATS.includes(value as Seat);

// Whether it is one of the four suits
const isSuit = (value: unknown): value is Suit => SUITS.includes(value as Suit);

// Whether it is a card of the deck
export const isCard = (value: unknown): value is Card =>
  isObject(value) && isSuit(value.suit) && RANKS.includes(value.rank as Rank);

// Whether it is a whole number that fits in 32 bits
export const isSeed = (value: unknown): value is number =>
  Number.isInteger(value) &&
  (value as number) >= 0 &&
  (value as number) <= 0xffffffff;

// Whether it is a full deck, with every card once
export const isDeck = (value: unknown): value is Card[] => {
  if (!Array.isArray(value) || value.length !== DECK_SIZE) return false;
  // Array.from turns holes into undefined, which every() would skip
  const cards: unknown[] = Array.from(value);
  if (!cards.every(isCard)) return false;

  // A set keeps one of each, so a card that is there twice makes it smaller
  const differentCards = new Set(
    cards.map(card => `${card.suit} ${card.rank}`)
  );
  return differentCards.size === DECK_SIZE;
};

// Keeps only the two card fields, so nothing else gets into the game
export const copyCard = ({ suit, rank }: Card): Card => ({ suit, rank });

// Whether it has the shape of a move. The rules are checked later
export const isMove = (value: unknown): value is Move => {
  if (!isObject(value)) return false;
  switch (value.type) {
    case MoveType.Bid:
      return isSeat(value.seat) && Number.isInteger(value.amount);
    case MoveType.Pass:
      return isSeat(value.seat);
    case MoveType.ChooseTrump:
      return (
        isSeat(value.seat) && isSuit(value.trump) && isCard(value.teammateCard)
      );
    case MoveType.PlayCard:
      return isSeat(value.seat) && isCard(value.card);
    case MoveType.NextTrick:
      return true;
    default:
      return false;
  }
};
