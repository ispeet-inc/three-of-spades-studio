// How the greedy bot plays its cards. There are three cases: it leads the trick, it
// can follow the running suit, or it cannot
import { MoveType, NUMBER_OF_PLAYERS, SUITS } from "../../engine";
import type { Card, Move, PlayerView } from "../../engine";
import {
  CARDS_PER_SUIT,
  cardsOfSuit,
  cheapest,
  cheapestOutsideSuit,
  bestToGiveAway,
  highestRanked,
  isUnbeatable,
  lowestRanked,
  mostPoints,
  unwinnableCards,
} from "../utils/cards";
import { tableFacts, winningPlay, type TableFacts } from "../utils/table";

// Before asking for a teammate card that is not a trump, the bid winner waits until
// this many trumps are gone. Until then, someone could win the trick with a trump
const TRUMPS_GONE_TO_BE_SAFE = 4;

// Whether this seat plays the last card of the trick
const isLastToPlay = (facts: TableFacts): boolean =>
  facts.tableCards.length === NUMBER_OF_PLAYERS - 1;

// Whether someone outside this seat's team may still hold a trump
const mayOpponentsHaveTrump = (
  view: PlayerView,
  facts: TableFacts
): boolean => {
  const { trump, partner, discarded, seatsWithout } = facts;
  const trumpsGone = cardsOfSuit(discarded, trump).length;
  const trumpsInHand = cardsOfSuit(view.hand, trump).length;
  const trumpsElsewhere = CARDS_PER_SUIT - trumpsGone - trumpsInHand;
  if (trumpsElsewhere <= 0) return false;

  // Until the partner is known, all three others count as opponents
  const opponents = NUMBER_OF_PLAYERS - (partner === null ? 1 : 2);
  const opponentsWithoutTrump = [...seatsWithout[trump]].filter(
    seat => seat !== view.seat && seat !== partner
  );
  return opponentsWithoutTrump.length < opponents;
};

// Whether the bid winner should lead the suit of the teammate card, to find out who
// the teammate is
const shouldAskForTeammate = (view: PlayerView, facts: TableFacts): boolean => {
  const { trump, teammateCard, discarded } = facts;
  if (!facts.isBidWinner || facts.isTeammateRevealed) return false;

  const hasThatSuit = cardsOfSuit(view.hand, teammateCard.suit).length > 0;
  const isTeammateCardTrump = teammateCard.suit === trump;
  const trumpsGone = cardsOfSuit(discarded, trump).length;
  const isSafe = isTeammateCardTrump || trumpsGone >= TRUMPS_GONE_TO_BE_SAFE;
  return hasThatSuit && isSafe;
};

// A card that nobody can beat in its suit, leaving out trumps. Between several, the
// one from the suit that has been played the least, as the others should still have
// cards of it. Null if there is none
const surestWinner = (hand: Card[], facts: TableFacts): Card | null => {
  const { trump, discarded } = facts;
  let best: { card: Card; playedInSuit: number } | null = null;
  for (const suit of SUITS) {
    const suitCards = cardsOfSuit(hand, suit);
    if (suit === trump || suitCards.length === 0) continue;

    const card = highestRanked(suitCards);
    if (!isUnbeatable(card, hand, discarded)) continue;

    const playedInSuit = cardsOfSuit(discarded, suit).length;
    if (best === null || playedInSuit < best.playedInSuit) {
      best = { card, playedInSuit };
    }
  }
  return best ? best.card : null;
};

// The card to start a trick with
const leadTrick = (view: PlayerView, facts: TableFacts): Card => {
  const { hand } = view;
  const { trump, teammateCard, discarded } = facts;

  // 1. Make the teammate show who they are
  if (shouldAskForTeammate(view, facts)) {
    return bestToGiveAway(hand, teammateCard.suit, discarded);
  }

  // 2. The bidding team leads trumps, until the defenders have none left
  const trumpCards = cardsOfSuit(hand, trump);
  const isOnBiddingTeam = facts.isBidWinner || facts.isTeammate;
  if (
    isOnBiddingTeam &&
    trumpCards.length > 0 &&
    mayOpponentsHaveTrump(view, facts)
  ) {
    const highestTrump = highestRanked(trumpCards);
    const willWin = isUnbeatable(highestTrump, hand, discarded);
    return willWin ? highestTrump : cheapest(trumpCards);
  }

  // 3. Win with the best card of another suit, or else lose as little as possible
  return surestWinner(hand, facts) ?? cheapestOutsideSuit(hand, trump);
};

// Whether the trick should go to this seat's team without its help
const willPartnerWin = (view: PlayerView, facts: TableFacts): boolean => {
  const { trump, teammateCard, partner, discarded, tableCards } = facts;
  const runningSuit = tableCards[0].suit;
  const isLast = isLastToPlay(facts);
  const winning = winningPlay(view, trump);

  if (winning.seat === partner) {
    const hasTrumpedIn = winning.card.suit === trump && runningSuit !== trump;
    const seenCards = [...discarded, ...tableCards];
    return (
      isLast || hasTrumpedIn || isUnbeatable(winning.card, view.hand, seenCards)
    );
  }

  // The bid winner does not know the teammate yet, but when this is the suit of the
  // teammate card, expects them to play it and win
  const isWaitingForTeammate = facts.isBidWinner && partner === null;
  return isWaitingForTeammate && runningSuit === teammateCard.suit && !isLast;
};

// The card to play when this seat has cards of the running suit
const followSuit = (view: PlayerView, facts: TableFacts): Card => {
  const { hand } = view;
  const { trump, teammateCard, discarded, tableCards } = facts;
  const runningSuit = tableCards[0].suit;
  const seenCards = [...discarded, ...tableCards];
  const suitCards = cardsOfSuit(hand, runningSuit);
  const isLast = isLastToPlay(facts);

  // 1. Show the bid winner who their teammate is, by playing the teammate card
  const canShowTeammateCard =
    facts.isTeammate &&
    !facts.isTeammateRevealed &&
    runningSuit === teammateCard.suit;
  if (canShowTeammateCard && !isLast) return teammateCard;

  // 2. If the partner wins anyway, give them points
  if (willPartnerWin(view, facts)) {
    return bestToGiveAway(hand, runningSuit, seenCards);
  }

  // 3. Win if possible. If not, lose as little as possible
  const winningCard = winningPlay(view, trump).card;
  const isBeatenByTrump = winningCard.suit !== runningSuit;
  if (isBeatenByTrump) return cheapest(suitCards);

  const higherCards = suitCards.filter(card => card.rank > winningCard.rank);
  if (higherCards.length === 0) return cheapest(suitCards);
  // Nobody plays after the last player, so any higher card is enough
  if (isLast) return lowestRanked(higherCards);
  const highestCard = highestRanked(higherCards);
  const willWin = isUnbeatable(highestCard, hand, seenCards);
  return willWin ? highestCard : cheapest(suitCards);
};

// The card to play when this seat has no card of the running suit
const playAnotherSuit = (view: PlayerView, facts: TableFacts): Card => {
  const { hand } = view;
  const { trump, discarded, tableCards } = facts;

  // 1. If the partner wins anyway, give them points that this hand could not win
  if (willPartnerWin(view, facts)) {
    const seenCards = [...discarded, ...tableCards];
    const canGiveAway: Card[] = [];
    for (const suit of SUITS) {
      if (suit === trump) continue;
      canGiveAway.push(...unwinnableCards(hand, suit, seenCards));
    }
    return canGiveAway.length > 0
      ? mostPoints(canGiveAway)
      : cheapestOutsideSuit(hand, trump);
  }

  // 2. Win with the lowest trump that is enough
  const winningCard = winningPlay(view, trump).card;
  const trumpCards = cardsOfSuit(hand, trump);
  const trumpsThatWin =
    winningCard.suit === trump
      ? trumpCards.filter(card => card.rank > winningCard.rank)
      : trumpCards;
  if (trumpsThatWin.length > 0) return lowestRanked(trumpsThatWin);

  // 3. Lose as little as possible
  return cheapestOutsideSuit(hand, trump);
};

// Play a card
export const chooseCard = (view: PlayerView): Move => {
  const facts = tableFacts(view);
  return {
    type: MoveType.PlayCard,
    seat: view.seat,
    card: cardToPlay(view, facts),
  };
};

// Which of the three cases this is, and the card for it
const cardToPlay = (view: PlayerView, facts: TableFacts): Card => {
  const isLeading = facts.tableCards.length === 0;
  if (isLeading) return leadTrick(view, facts);

  const runningSuit = facts.tableCards[0].suit;
  const canFollow = cardsOfSuit(view.hand, runningSuit).length > 0;
  return canFollow ? followSuit(view, facts) : playAnotherSuit(view, facts);
};
