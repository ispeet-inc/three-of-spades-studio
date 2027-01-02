import {
  currentBid,
  MAX_BID,
  randomBelow,
  SUITS,
  Phase,
  MoveType,
} from "../engine";
import type { Card, Move, PlayerView } from "../engine";
import { ofSuit } from "./utils/cards";
import type { Bot } from "./types";

// A legal move by chance: it passes half the time, and cuts half the time when
// it can
export const randomBot: Bot = (view, seed) => {
  if (!view.moves.length) throw new Error("This seat has no move to make");

  const below = (limit: number) => {
    let value: number;
    [value, seed] = randomBelow(seed, limit);
    return value;
  };
  const pick = <T>(items: T[]) => items[below(items.length)];

  return [choose(view, below, pick), seed];
};

// A move by chance for whichever phase the game is in
const choose = (
  view: PlayerView,
  below: (limit: number) => number,
  pick: <T>(items: T[]) => T
): Move => {
  const { seat, hand, moves } = view;

  switch (view.phase) {
    case Phase.Bidding: {
      const pass: Move = { type: MoveType.Pass, seat };
      const bids = moves.flatMap(move =>
        move.type === MoveType.Bid ? [move] : []
      );
      if (!bids.length || below(2) === 0) return pass;
      // The smallest raise, or else 10 more where that is allowed
      const bid = currentBid(view.auction);
      if (bid + 10 > MAX_BID || below(2) !== 0) return bids[0];
      return bids.find(move => move.amount === bid + 10) ?? bids[0];
    }
    case Phase.ChoosingTrump: {
      const trump = pick([...SUITS]);
      const named = moves.filter(
        move => move.type === MoveType.ChooseTrump && move.trump === trump
      );
      return pick(named);
    }
    case Phase.Playing: {
      const card = chooseCard(view, hand, below, pick);
      return { type: MoveType.PlayCard, seat, card };
    }
    default:
      return moves[0];
  }
};

// A card by chance from those that may be played
const chooseCard = (
  view: PlayerView,
  hand: Card[],
  below: (limit: number) => number,
  pick: <T>(items: T[]) => T
): Card => {
  const led = view.table[0]?.card.suit;
  if (!led) return pick(hand);
  const following = ofSuit(hand, led);
  if (following.length) return pick(following);

  const trumps = view.contract ? ofSuit(hand, view.contract.trump) : [];
  return trumps.length && below(2) === 0 ? pick(trumps) : pick(hand);
};
