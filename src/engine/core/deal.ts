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

// Cut the deck: split it at a random point, never at either end, and put the
// bottom part on top
export const cut = (
  cards: Card[],
  seed: number
): [cards: Card[], nextSeed: number] => {
  const [below, nextSeed] = randomBelow(seed, cards.length - 1);
  const cutPoint = below + 1;
  const top = cards.slice(0, cutPoint);
  const bottom = cards.slice(cutPoint);
  return [[...bottom, ...top], nextSeed];
};

// Cut the deck, then cut it again
export const cutTwice = (
  cards: Card[],
  seed: number
): [cards: Card[], nextSeed: number] => {
  const [cutOnce, nextSeed] = cut(cards, seed);
  return cut(cutOnce, nextSeed);
};

// How many cards each seat gets in each round of dealing
const CARDS_PER_ROUND = [4, 4, 2];

// Seat 0 is dealt first: 4 cards each, then 4 again, then 2
export const deal = (deck: Card[]): Card[][] => {
  const hands: Card[][] = SEATS.map(() => []);
  let dealt = 0;
  for (const count of CARDS_PER_ROUND) {
    for (const hand of hands) {
      hand.push(...deck.slice(dealt, dealt + count));
      dealt += count;
    }
  }
  return hands.map(sortCards);
};
