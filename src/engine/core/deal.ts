import { CARDS_PER_ROUND, SEATS } from "../rules";
import { sortCards } from "../utils/cards";
import { randomBelow } from "../utils/random";
import type { Card } from "../types";

// Put the cards in random order. Going from the last card to the first, swap
// each card with a random one at or before its place (the Fisher-Yates shuffle)
export const shuffle = (
  cards: Card[],
  seed: number
): [cards: Card[], nextSeed: number] => {
  const shuffled = [...cards];
  let nextSeed = seed;

  for (let last = shuffled.length - 1; last > 0; last--) {
    let random: number;
    [random, nextSeed] = randomBelow(nextSeed, last + 1);

    const card = shuffled[last];
    shuffled[last] = shuffled[random];
    shuffled[random] = card;
  }
  return [shuffled, nextSeed];
};

// Cut the deck: split it at a random point, never at either end, and put the
// bottom part on top
export const cut = (
  cards: Card[],
  seed: number
): [cards: Card[], nextSeed: number] => {
  const [random, nextSeed] = randomBelow(seed, cards.length - 1);
  // Add 1, so that there is always a card in the top part
  const cutPoint = random + 1;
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

// Give every seat its hand, sorted. The deck is dealt from the top, in rounds:
// 4 cards to each seat, starting with seat 0, then 4 more each, then 2 each
export const deal = (deck: Card[]): Card[][] => {
  const hands: Card[][] = SEATS.map(() => []);
  let cardsDealt = 0;
  for (const cardsThisRound of CARDS_PER_ROUND) {
    for (const hand of hands) {
      const newCards = deck.slice(cardsDealt, cardsDealt + cardsThisRound);
      hand.push(...newCards);
      cardsDealt += cardsThisRound;
    }
  }
  return hands.map(sortCards);
};
