import {
  NUMBER_OF_PLAYERS,
  cardPoints,
  createDeck,
  MAX_BID,
  sameCard,
  SUITS,
  Phase,
  MoveType,
  Suit,
} from "../engine";
import type { Card, Move, PlayerView } from "../engine";
import {
  bestToGiveAway,
  CARDS_PER_SUIT,
  highestRanked,
  holds,
  isUnbeatable,
  leastValuable,
  leastValuableAvoiding,
  lowestRanked,
  mostPoints,
  ofSuit,
  unwinnableCards,
} from "./utils/cards";
import { tableFacts, winningPlay, type TableFacts } from "./utils/table";
import type { Bot } from "./types";

const POINTS_PER_LOSING_TRICK = 20;

// The highest bid this hand is worth
const bidCeiling = (hand: Card[]) => {
  const winners = SUITS.reduce((total, suit) => {
    const held = ofSuit(hand, suit);
    const aces = held.filter(card => card.rank === 14).length;
    const kings = held.filter(card => card.rank === 13).length;
    if (held.length < 2) return total + aces;
    // The first two tricks of a suit need the A and K, later ones are won
    return total + held.length - 2 + aces + kings;
  }, 0);
  // The teammate is expected to help with one trick, and a third of the rest
  const losers = Math.round(((hand.length - winners - 1) * 2) / 3);
  return MAX_BID - losers * POINTS_PER_LOSING_TRICK;
};

// Makes the smallest raise the hand is worth, or passes
const chooseBid = (view: PlayerView): Move => {
  // Bids are listed from low to high
  const lowest = view.moves.find(move => move.type === MoveType.Bid);
  return lowest?.type === MoveType.Bid && lowest.amount <= bidCeiling(view.hand)
    ? lowest
    : { type: MoveType.Pass, seat: view.seat };
};

// The longest suit, or the one with the higher cards if two are as long
const bestTrump = (hand: Card[]): Suit => {
  const rated = SUITS.map(suit => {
    const held = ofSuit(hand, suit);
    const strength = held.reduce((sum, card) => sum + card.rank, 0);
    return { suit, count: held.length, strength };
  });
  return rated.reduce((best, each) =>
    each.count > best.count ||
    (each.count === best.count && each.strength > best.strength)
      ? each
      : best
  ).suit;
};

// How much a card is worth naming as the teammate card
const teammateScore = (card: Card, trump: Suit, hand: Card[]) => {
  const score =
    card.rank === 14
      ? 0.8
      : card.rank === 13
        ? 0.5
        : 0.15 - (12 - card.rank) * 0.015;
  let boost = 1;
  if (card.suit === trump) boost *= 1.5;
  if (card.suit === Suit.Spades) {
    // The teammate may then take the 3 of Spades
    if (holds(hand, { suit: Suit.Spades, rank: 3 })) boost *= 2;
    boost *= 1.6;
  }
  return Math.round(boost * score * 100) / 100;
};

// The highest card of the suit that the hand lacks, among as many of the top
// cards as the hand holds of the suit
const wantedCard = (hand: Card[], suit: Suit, top: number) =>
  ofSuit(createDeck(), suit)
    .slice(-top)
    .reverse()
    .find(card => !holds(hand, card));

// The card to name as the teammate card
const chooseTeammateCard = (hand: Card[], trump: Suit): Card => {
  let options = SUITS.flatMap(suit => {
    const held = ofSuit(hand, suit);
    if (!held.length) return [];
    const card = wantedCard(hand, suit, held.length);
    if (!card) return [];
    // Points that this hand cannot win by itself in the suit
    const top = ofSuit(createDeck(), suit).slice(-held.length);
    const stranded = held
      .filter(each => !holds(top, each))
      .reduce((sum, each) => sum + cardPoints(each), 0);
    return [{ card, stranded }];
  });
  // Every suit held is all top cards: take the best card this hand lacks
  if (!options.length) {
    options = SUITS.flatMap(suit => {
      const card = wantedCard(hand, suit, CARDS_PER_SUIT);
      return card ? [{ card, stranded: 0 }] : [];
    });
  }

  const score = (card: Card) => teammateScore(card, trump, hand);
  return options.reduce((best, each) => {
    const difference = score(each.card) - score(best.card);
    return difference > 0 || (difference === 0 && each.stranded > best.stranded)
      ? each
      : best;
  }).card;
};

// Names the trump and the teammate card
const chooseTrump = (view: PlayerView): Move => {
  const trump = bestTrump(view.hand);
  return {
    type: MoveType.ChooseTrump,
    seat: view.seat,
    trump,
    teammateCard: chooseTeammateCard(view.hand, trump),
  };
};

// Whether a player outside the team may still hold a trump
const othersHaveTrump = (view: PlayerView, facts: TableFacts) => {
  const { trump, partner, discarded, missing } = facts;
  const unplayed =
    CARDS_PER_SUIT -
    ofSuit(discarded, trump).length -
    ofSuit(view.hand, trump).length;
  if (unplayed <= 0) return false;
  const team = [view.seat, partner];
  const without = [...missing[trump]].filter(seat => !team.includes(seat));
  return without.length < NUMBER_OF_PLAYERS - (partner === null ? 1 : 2);
};

// The card to start a trick with
const lead = (view: PlayerView, facts: TableFacts): Card => {
  const { hand } = view;
  const { trump, teammateCard, discarded, isBidWinner, isTeammate } = facts;

  // Make the teammate show themselves, once that is safe
  if (
    isBidWinner &&
    !facts.isRevealed &&
    ofSuit(hand, teammateCard.suit).length &&
    (teammateCard.suit === trump || ofSuit(discarded, trump).length >= 4)
  ) {
    return bestToGiveAway(hand, teammateCard.suit, discarded);
  }

  // The bidding team draws out the trumps
  const trumps = ofSuit(hand, trump);
  if (
    (isBidWinner || isTeammate) &&
    trumps.length &&
    othersHaveTrump(view, facts)
  ) {
    const highest = highestRanked(trumps);
    return isUnbeatable(highest, hand, discarded)
      ? highest
      : leastValuable(trumps);
  }

  // A card that wins its suit, from the suit seen least
  const winners = SUITS.filter(suit => suit !== trump).flatMap(suit => {
    const held = ofSuit(hand, suit);
    if (!held.length) return [];
    const card = highestRanked(held);
    if (!isUnbeatable(card, hand, discarded)) return [];
    return [{ card, seen: ofSuit(discarded, suit).length }];
  });
  if (!winners.length) return leastValuableAvoiding(hand, trump);
  return winners.reduce((best, each) => (each.seen < best.seen ? each : best))
    .card;
};

// Whether the trick will go to this seat's team without its help
const partnerWillWin = (view: PlayerView, facts: TableFacts) => {
  const { trump, teammateCard, partner, discarded, table } = facts;
  const led = table[0].suit;
  const isLast = table.length === NUMBER_OF_PLAYERS - 1;
  const winning = winningPlay(view, trump);

  if (winning.seat === partner) {
    const isCut = winning.card.suit === trump && trump !== led;
    return (
      isLast ||
      isCut ||
      isUnbeatable(winning.card, view.hand, [...discarded, ...table])
    );
  }
  // The bid winner counts on a teammate who has yet to play the card
  return (
    partner === null &&
    facts.isBidWinner &&
    led === teammateCard.suit &&
    !isLast
  );
};

// The card to play when this seat can follow the led suit
const followSuit = (view: PlayerView, facts: TableFacts): Card => {
  const { hand } = view;
  const { trump, teammateCard, discarded, table } = facts;
  const led = table[0].suit;
  const seen = [...discarded, ...table];
  const isLast = table.length === NUMBER_OF_PLAYERS - 1;
  const held = ofSuit(hand, led);

  // Show the team by playing the teammate card
  if (
    !facts.isRevealed &&
    facts.isTeammate &&
    led === teammateCard.suit &&
    !isLast
  ) {
    return hand.find(card => sameCard(card, teammateCard)) as Card;
  }
  if (partnerWillWin(view, facts)) return bestToGiveAway(hand, led, seen);

  const winning = winningPlay(view, trump).card;
  // Cut by a trump: nothing in the led suit can win
  if (winning.suit !== led) return leastValuable(held);

  const higher = held.filter(card => card.rank > winning.rank);
  if (!higher.length) return leastValuable(held);
  if (isLast) return lowestRanked(higher);
  const highest = highestRanked(higher);
  return isUnbeatable(highest, hand, seen) ? highest : leastValuable(held);
};

// This seat has no card of the led suit
const cutOrDiscard = (view: PlayerView, facts: TableFacts): Card => {
  const { hand } = view;
  const { trump, discarded, table } = facts;
  const led = table[0].suit;

  if (partnerWillWin(view, facts)) {
    const points = SUITS.filter(suit => suit !== trump && suit !== led).flatMap(
      suit => unwinnableCards(hand, suit, [...discarded, ...table])
    );
    return points.length
      ? mostPoints(points)
      : leastValuableAvoiding(hand, trump);
  }

  const trumps = ofSuit(hand, trump);
  if (trumps.length) {
    const winning = winningPlay(view, trump).card;
    if (winning.suit !== trump || trump === led) return lowestRanked(trumps);
    const higher = trumps.filter(card => card.rank > winning.rank);
    if (higher.length) return lowestRanked(higher);
  }
  return leastValuableAvoiding(hand, trump);
};

// Plays a card, depending on whether this seat leads or can follow
const chooseCard = (view: PlayerView): Move => {
  const facts = tableFacts(view);
  const [first] = facts.table;
  const choose = !first
    ? lead
    : ofSuit(view.hand, first.suit).length
      ? followSuit
      : cutOrDiscard;
  return {
    type: MoveType.PlayCard,
    seat: view.seat,
    card: choose(view, facts),
  };
};

// The move for whichever phase the game is in
const chooseMove = (view: PlayerView): Move => {
  if (!view.moves.length) throw new Error("This seat has no move to make");
  switch (view.phase) {
    case Phase.Bidding:
      return chooseBid(view);
    case Phase.ChoosingTrump:
      return chooseTrump(view);
    case Phase.Playing:
      return chooseCard(view);
    default:
      return view.moves[0];
  }
};

// Uses no chance, and hands back the seed as it got it
export const greedyBot: Bot = (view, seed) => [chooseMove(view), seed];
