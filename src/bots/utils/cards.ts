// Questions about cards that the bots ask. Where cards tie, the first one in
// the list wins
import { cardPoints, createDeck, sameCard, SUITS } from "../../engine";
import type { Card, Suit } from "../../engine";

export const CARDS_PER_SUIT = createDeck().length / SUITS.length;

// Whether the card is in the list
export const holds = (cards: Card[], card: Card) =>
  cards.some(each => sameCard(each, card));

// The cards of one suit
export const ofSuit = (cards: Card[], suit: Suit) =>
  cards.filter(card => card.suit === suit);

// The card with the lowest rank
export const lowestRanked = (cards: Card[]) =>
  cards.reduce((low, card) => (card.rank < low.rank ? card : low));

// The card with the highest rank
export const highestRanked = (cards: Card[]) =>
  cards.reduce((high, card) => (card.rank > high.rank ? card : high));

// Fewest points, then lowest rank
export const leastValuable = (cards: Card[]) =>
  cards.reduce((least, card) => {
    const difference = cardPoints(card) - cardPoints(least);
    return difference < 0 || (difference === 0 && card.rank < least.rank)
      ? card
      : least;
  });

// Most points, then lowest rank
export const mostPoints = (cards: Card[]) =>
  cards.reduce((most, card) => {
    const difference = cardPoints(card) - cardPoints(most);
    return difference > 0 || (difference === 0 && card.rank < most.rank)
      ? card
      : most;
  });

// The least valuable card outside the suit, or of the hand if it is all one suit
export const leastValuableAvoiding = (hand: Card[], suit: Suit) => {
  const others = hand.filter(card => card.suit !== suit);
  return leastValuable(others.length ? others : hand);
};

// The cards that are neither in the hand nor seen
export const unseenCards = (hand: Card[], seen: Card[]) =>
  createDeck().filter(card => !holds(hand, card) && !holds(seen, card));

// Whether no unseen card of the same suit ranks higher
export const isUnbeatable = (card: Card, hand: Card[], seen: Card[]) =>
  !unseenCards(hand, seen).some(
    other => other.suit === card.suit && other.rank > card.rank
  );

// Cards that cannot win: more higher cards are unseen than the hand has lower
// cards to give up first
export const unwinnableCards = (hand: Card[], suit: Suit, seen: Card[]) => {
  const held = ofSuit(hand, suit);
  const unseen = ofSuit(unseenCards(hand, seen), suit);
  return held.filter(
    card =>
      unseen.filter(other => other.rank > card.rank).length >
      held.filter(other => other.rank < card.rank).length
  );
};

// The unwinnable card with the most points, or else the least valuable card
export const bestToGiveAway = (hand: Card[], suit: Suit, seen: Card[]) => {
  const unwinnable = unwinnableCards(hand, suit, seen);
  return unwinnable.length
    ? mostPoints(unwinnable)
    : leastValuable(ofSuit(hand, suit));
};
