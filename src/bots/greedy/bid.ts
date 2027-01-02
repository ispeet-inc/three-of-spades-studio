// How the greedy bot bids: it guesses how many tricks its team will lose, and bids
// up to what is left
import { MAX_BID, MoveType, SUITS } from "../../engine";
import type { Card, Move, PlayerView } from "../../engine";
import { ACE, cardsOfSuit, KING } from "../utils/cards";

// What the bot expects to lose with each trick it does not win
const POINTS_PER_LOST_TRICK = 20;

// How many tricks the cards of one suit should win
const expectedWinsInSuit = (suitCards: Card[]): number => {
  const aces = suitCards.filter(card => card.rank === ACE).length;
  const kings = suitCards.filter(card => card.rank === KING).length;

  // A suit with one card, or none, wins only with the ace
  if (suitCards.length < 2) return aces;

  // In a longer suit, the first two tricks go to whoever has the ace and the king.
  // By then the others should have run out, so every card after that wins
  const winsAfterTwoTricks = suitCards.length - 2;
  return aces + kings + winsAfterTwoTricks;
};

// The highest bid this hand is worth
const highestBidFor = (hand: Card[]): number => {
  let expectedWins = 0;
  for (const suit of SUITS) {
    expectedWins += expectedWinsInSuit(cardsOfSuit(hand, suit));
  }
  const expectedLosses = hand.length - expectedWins;

  // The teammate should win one of those tricks, and a third of the others
  const lostTricks = Math.round(((expectedLosses - 1) * 2) / 3);
  return MAX_BID - lostTricks * POINTS_PER_LOST_TRICK;
};

// Make the lowest bid that is allowed, if the hand is worth it. If not, pass
export const chooseBid = (view: PlayerView): Move => {
  // The bids in a view go from low to high, so the first one is the lowest
  const lowestBid = view.moves.find(move => move.type === MoveType.Bid);
  const pass: Move = { type: MoveType.Pass, seat: view.seat };

  // There is no bid left to make once someone has bid the maximum
  if (lowestBid?.type !== MoveType.Bid) return pass;
  const isWorthIt = lowestBid.amount <= highestBidFor(view.hand);
  return isWorthIt ? lowestBid : pass;
};
