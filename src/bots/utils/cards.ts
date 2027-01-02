// Questions about cards that the bots ask. When two cards are equally good, the first
// one in the list is returned
import {
  cardPoints,
  createDeck,
  DECK_SIZE,
  includesCard,
  SUITS,
} from "../../engine";
import type { Card, Rank, Suit } from "../../engine";

export const ACE: Rank = 14;
export const KING: Rank = 13;
export const QUEEN: Rank = 12;

export const CARDS_PER_SUIT = DECK_SIZE / SUITS.length;

// The cards of one suit
export const cardsOfSuit = (cards: Card[], suit: Suit): Card[] =>
  cards.filter(card => card.suit === suit);

// The first card that no other card in the list is better than
const bestCard = (
  cards: Card[],
  isBetter: (card: Card, than: Card) => boolean
): Card => {
  let best = cards[0];
  for (const card of cards) {
    if (isBetter(card, best)) best = card;
  }
  return best;
};

// The card with the lowest rank
export const lowestRanked = (cards: Card[]): Card =>
  bestCard(cards, (card, than) => card.rank < than.rank);

// The card with the highest rank
export const highestRanked = (cards: Card[]): Card =>
  bestCard(cards, (card, than) => card.rank > than.rank);

// The card that costs the least to lose: the fewest points, then the lowest rank
export const cheapest = (cards: Card[]): Card =>
  bestCard(cards, (card, than) => {
    const points = cardPoints(card);
    const pointsToBeat = cardPoints(than);
    if (points === pointsToBeat) return card.rank < than.rank;
    return points < pointsToBeat;
  });

// The card with the most points, then the lowest rank
export const mostPoints = (cards: Card[]): Card =>
  bestCard(cards, (card, than) => {
    const points = cardPoints(card);
    const pointsToBeat = cardPoints(than);
    if (points === pointsToBeat) return card.rank < than.rank;
    return points > pointsToBeat;
  });

// The cheapest card of any other suit. If the hand has only this suit, the cheapest
// card of the hand
export const cheapestOutsideSuit = (hand: Card[], suit: Suit): Card => {
  const otherCards = hand.filter(card => card.suit !== suit);
  return cheapest(otherCards.length > 0 ? otherCards : hand);
};

// The cards that other players may still hold: not in this hand, and not seen yet
const unseenCards = (hand: Card[], seenCards: Card[]): Card[] =>
  createDeck().filter(
    card => !includesCard(hand, card) && !includesCard(seenCards, card)
  );

// Whether nobody else can hold a higher card of the same suit
export const isUnbeatable = (
  card: Card,
  hand: Card[],
  seenCards: Card[]
): boolean => {
  const unseenOfSuit = cardsOfSuit(unseenCards(hand, seenCards), card.suit);
  return !unseenOfSuit.some(unseen => unseen.rank > card.rank);
};

// The cards of a suit that this hand should not expect to win a trick with. Each
// higher card that others hold can be drawn out by giving up one lower card. So a
// card cannot win if there are more higher cards out there than lower cards here
export const unwinnableCards = (
  hand: Card[],
  suit: Suit,
  seenCards: Card[]
): Card[] => {
  const suitCards = cardsOfSuit(hand, suit);
  const unseenOfSuit = cardsOfSuit(unseenCards(hand, seenCards), suit);
  return suitCards.filter(card => {
    const higherElsewhere = unseenOfSuit.filter(each => each.rank > card.rank);
    const lowerHere = suitCards.filter(each => each.rank < card.rank);
    return higherElsewhere.length > lowerHere.length;
  });
};

// The card of a suit to give to a partner who wins the trick: the most points that
// this hand could not win itself. If there are none, the cheapest card
export const bestToGiveAway = (
  hand: Card[],
  suit: Suit,
  seenCards: Card[]
): Card => {
  const unwinnable = unwinnableCards(hand, suit, seenCards);
  return unwinnable.length > 0
    ? mostPoints(unwinnable)
    : cheapest(cardsOfSuit(hand, suit));
};
