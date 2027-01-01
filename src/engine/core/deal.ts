import { SEATS, sortCards } from "../utils/cards";
import { randomBelow } from "../utils/random";
import type { Card } from "../types";

// Put the cards in random order
export const shuffle = (
  cards: Card[],
  seed: number
): [cards: Card[], nextSeed: number] => {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    let j: number;
    [j, seed] = randomBelow(seed, i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return [shuffled, seed];
};

// Cut the deck at a random point, never at either end
export const cut = (
  cards: Card[],
  seed: number
): [cards: Card[], nextSeed: number] => {
  const [below, nextSeed] = randomBelow(seed, cards.length - 1);
  const point = below + 1;
  return [[...cards.slice(point), ...cards.slice(0, point)], nextSeed];
};

// Seat 0 is dealt first: 4 cards each, then 4 again, then 2
export const deal = (deck: Card[]): Card[][] => {
  const hands: Card[][] = SEATS.map(() => []);
  let dealt = 0;
  for (const count of [4, 4, 2]) {
    for (const hand of hands) {
      hand.push(...deck.slice(dealt, dealt + count));
      dealt += count;
    }
  }
  return hands.map(sortCards);
};
