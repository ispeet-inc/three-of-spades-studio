// How the greedy bot names the trump and the teammate card after it wins the bidding
import {
  cardPoints,
  createDeck,
  includesCard,
  MoveType,
  Suit,
  SUITS,
} from "../../engine";
import type { Card, Move, PlayerView } from "../../engine";
import { ACE, CARDS_PER_SUIT, cardsOfSuit, KING, QUEEN } from "../utils/cards";

// The longest suit. Between two that are as long, the one with the higher cards
const chooseTrumpSuit = (hand: Card[]): Suit => {
  let best = { suit: SUITS[0], count: -1, rankTotal: -1 };
  for (const suit of SUITS) {
    const suitCards = cardsOfSuit(hand, suit);
    const count = suitCards.length;
    let rankTotal = 0;
    for (const card of suitCards) rankTotal += card.rank;

    const isLonger = count > best.count;
    const isAsLong = count === best.count;
    if (isLonger || (isAsLong && rankTotal > best.rankTotal)) {
      best = { suit, count, rankTotal };
    }
  }
  return best.suit;
};

// How much the bot wants a card of this rank, before looking at its suit
const rankScore = (card: Card): number => {
  if (card.rank === ACE) return 0.8;
  if (card.rank === KING) return 0.5;
  // The queen gets 0.15, and each rank below it a little less
  return 0.15 - (QUEEN - card.rank) * 0.015;
};

// How much the bot wants this card as the teammate card. Higher is better
const teammateCardScore = (card: Card, trump: Suit, hand: Card[]): number => {
  const threeOfSpades: Card = { suit: Suit.Spades, rank: 3 };

  let boost = 1;
  // A teammate with a high trump is a strong one
  if (card.suit === trump) boost *= 1.5;
  if (card.suit === Suit.Spades) {
    // A teammate with a high spade can win the trick with the 3 of Spades in it,
    // which is worth even more when this hand holds the 3
    if (includesCard(hand, threeOfSpades)) boost *= 2;
    boost *= 1.6;
  }

  // Two decimals, so that cards that are about as good count as equal
  return Math.round(boost * rankScore(card) * 100) / 100;
};

// The top cards of a suit, from high to low
const topCardsOf = (suit: Suit, count: number): Card[] => {
  const lowToHigh = cardsOfSuit(createDeck(), suit);
  return lowToHigh.reverse().slice(0, count);
};

// A card the bot could name, and what naming it could save
interface Option {
  card: Card;
  // The points in this suit that the hand cannot win without help
  pointsAtRisk: number;
}

// For each suit in the hand, the highest card that is missing. With 3 cards of a
// suit, the bot looks for a gap in the top 3 only. A suit without a gap there is
// left out, as it needs no help
const optionsInSuitsHeld = (hand: Card[]): Option[] => {
  const options: Option[] = [];
  for (const suit of SUITS) {
    const suitCards = cardsOfSuit(hand, suit);
    const topCards = topCardsOf(suit, suitCards.length);
    const missingCard = topCards.find(card => !includesCard(hand, card));
    if (!missingCard) continue;

    let pointsAtRisk = 0;
    for (const card of suitCards) {
      if (!includesCard(topCards, card)) pointsAtRisk += cardPoints(card);
    }
    options.push({ card: missingCard, pointsAtRisk });
  }
  return options;
};

// For every suit, the highest card that is missing from the hand
const optionsInEverySuit = (hand: Card[]): Option[] => {
  const options: Option[] = [];
  for (const suit of SUITS) {
    const suitFromTheTop = topCardsOf(suit, CARDS_PER_SUIT);
    const missingCard = suitFromTheTop.find(card => !includesCard(hand, card));
    if (missingCard) options.push({ card: missingCard, pointsAtRisk: 0 });
  }
  return options;
};

// The card to name: the one with the best score. Between two with the same score,
// the one whose suit has more points at risk
const chooseTeammateCard = (hand: Card[], trump: Suit): Card => {
  let options = optionsInSuitsHeld(hand);
  // A hand with no gaps at all still has to name a card
  if (options.length === 0) options = optionsInEverySuit(hand);

  let best = options[0];
  for (const option of options) {
    const score = teammateCardScore(option.card, trump, hand);
    const bestScore = teammateCardScore(best.card, trump, hand);
    const isBetter = score > bestScore;
    const isEqual = score === bestScore;
    if (isBetter || (isEqual && option.pointsAtRisk > best.pointsAtRisk)) {
      best = option;
    }
  }
  return best.card;
};

// Name the trump and the teammate card
export const chooseTrump = (view: PlayerView): Move => {
  const trump = chooseTrumpSuit(view.hand);
  const teammateCard = chooseTeammateCard(view.hand, trump);
  return { type: MoveType.ChooseTrump, seat: view.seat, trump, teammateCard };
};
