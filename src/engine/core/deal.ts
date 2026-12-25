import { SEATS, sortCards } from "../utils/cards";
import { randomBelow } from "../utils/random";
import type { Card } from "../types";

// Put the cards in random order
export const shuffle = (
  cards: Card[],
  rng: number
): [cards: Card[], rng: number] => {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    let j: number;
    [j, rng] = randomBelow(rng, i + 1);
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return [shuffled, rng];
};

// Cut the deck at a random point, never at either end
export const cut = (
  cards: Card[],
  rng: number
): [cards: Card[], rng: number] => {
  const [below, next] = randomBelow(rng, cards.length - 1);
  const point = below + 1;
  return [[...cards.slice(point), ...cards.slice(0, point)], next];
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
