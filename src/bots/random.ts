// The random bot: it picks its moves by chance, out of the moves that are allowed
import { currentBid, MoveType, Phase, randomBelow, SUITS } from "../engine";
import type { Move, PlayerView } from "../engine";
import type { Bot } from "./types";
import { cardsOfSuit } from "./utils/cards";

// How far above the current bid the bot goes when it raises by more than it must
const LARGE_RAISE = 10;

// Makes the random choices of one turn, each with a new seed
interface Chance {
  // Heads or tails
  flipCoin: () => boolean;
  // Any one of these
  pickOne: <T>(items: readonly T[]) => T;
  // The seed to use after this turn
  nextSeed: () => number;
}

const startChance = (firstSeed: number): Chance => {
  let seed = firstSeed;
  const below = (limit: number): number => {
    const [value, nextSeed] = randomBelow(seed, limit);
    seed = nextSeed;
    return value;
  };
  return {
    flipCoin: () => below(2) === 0,
    pickOne: items => items[below(items.length)],
    nextSeed: () => seed,
  };
};

// Pass half the time. If not, make the lowest bid, or sometimes a larger raise
const chooseBid = (view: PlayerView, chance: Chance): Move => {
  const pass: Move = { type: MoveType.Pass, seat: view.seat };
  // The bids in a view go from low to high, so the first one is the lowest
  const bids = view.moves.filter(move => move.type === MoveType.Bid);
  if (bids.length === 0) return pass;
  if (chance.flipCoin()) return pass;

  const lowestBid = bids[0];
  const largerAmount = currentBid(view.auction) + LARGE_RAISE;
  const largerBid = bids.find(move => move.amount === largerAmount);
  if (largerBid && chance.flipCoin()) return largerBid;
  return lowestBid;
};

// Any trump, and then any teammate card that is allowed
const chooseTrump = (view: PlayerView, chance: Chance): Move => {
  const trump = chance.pickOne(SUITS);
  const movesWithTrump = view.moves.filter(
    move => move.type === MoveType.ChooseTrump && move.trump === trump
  );
  return chance.pickOne(movesWithTrump);
};

// Any card that is allowed. Without a card of the running suit, half the time it is
// a trump
const chooseCard = (view: PlayerView, chance: Chance): Move => {
  const { hand, table, contract } = view;
  const moves = view.moves.filter(move => move.type === MoveType.PlayCard);
  const isLeading = table.length === 0;
  if (isLeading || !contract) return chance.pickOne(moves);

  const runningSuit = table[0].card.suit;
  const canFollow = cardsOfSuit(hand, runningSuit).length > 0;
  if (canFollow) return chance.pickOne(moves);

  const trumpMoves = moves.filter(move => move.card.suit === contract.trump);
  const playsTrump = trumpMoves.length > 0 && chance.flipCoin();
  return chance.pickOne(playsTrump ? trumpMoves : moves);
};

// The move for the phase the game is in
const chooseMove = (view: PlayerView, chance: Chance): Move => {
  if (view.moves.length === 0) throw new Error("This seat has no move to make");
  switch (view.phase) {
    case Phase.Bidding:
      return chooseBid(view, chance);
    case Phase.ChoosingTrump:
      return chooseTrump(view, chance);
    case Phase.Playing:
      return chooseCard(view, chance);
    case Phase.TrickDone:
    case Phase.GameOver:
      // The only move here is to clear the trick
      return view.moves[0];
  }
};

export const randomBot: Bot = (view, seed) => {
  const chance = startChance(seed);
  const move = chooseMove(view, chance);
  return [move, chance.nextSeed()];
};
