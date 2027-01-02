// Shared by the engine tests. Not exported from the engine
import { MoveType, Suit } from "../types";
import { cardPoints, createDeck, sameCard } from "../utils/cards";
import { cut } from "../core/deal";
import { applyMove, createGame, legalMoves } from "../core/game";
import { randomBelow } from "../utils/random";
import { turnOf } from "../core/stages";
import type {
  Card,
  Game,
  Move,
  PlayedCard,
  Rank,
  Result,
  Seat,
} from "../types";

export const card = (rank: Rank, suit: Suit): Card => ({ rank, suit });

export const unwrap = (result: Result): Game => {
  if (result.ok === false) throw new Error(`Rejected: ${result.reason}`);
  return result.game;
};

export const newGame = (seed = 1, opener: Seat = 0): Game =>
  unwrap(createGame({ seed, opener }));

export const move = (game: Game, ...moves: Move[]): Game =>
  moves.reduce((next, each) => unwrap(applyMove(next, each)), game);

export const reason = (result: Result): string =>
  result.ok === false ? result.reason : "accepted";

// The deck that, cut twice with this seed, deals the first 10 cards listed to
// seat 0, the next to seat 1, and so on
export const stackedDeck = (hands: Card[][], seed: number): Card[] => {
  const wanted = [
    ...hands.flatMap(hand => hand.slice(0, 4)),
    ...hands.flatMap(hand => hand.slice(4, 8)),
    ...hands.flatMap(hand => hand.slice(8, 10)),
  ];
  // Cuts only rotate a deck, so find how far and rotate back by as much
  const [once, nextSeed] = cut(createDeck(), seed);
  const [twice] = cut(once, nextSeed);
  const offset = createDeck().findIndex(each => sameCard(each, twice[0]));
  return wanted.map((_, i) => wanted[(i - offset + 40) % 40]);
};

export const gameWithHands = (hands: Card[][], opener: Seat = 0): Game => {
  const seed = 7;
  const deck = stackedDeck(hands, seed);
  return unwrap(createGame({ seed, opener, deck }));
};

export const suitHands = (): Card[][] =>
  [0, 10, 20, 30].map(start => createDeck().slice(start, start + 10));

// Seat 0 holds every spade, seat 1 every heart, and so on
export const oneSuitEach = (opener: Seat = 0): Game =>
  gameWithHands(suitHands(), opener);

// Everyone but the opener passes
export const allPass = (game: Game): Game => {
  let next = game;
  for (let i = 0; i < 3; i++) {
    next = move(next, { type: MoveType.Pass, seat: turnOf(next) as Seat });
  }
  return next;
};

// Passes half the time while bidding, so that auctions stay short
export const randomMove = (
  game: Game,
  seed: number
): [move: Move, nextSeed: number] => {
  const moves = legalMoves(game, turnOf(game) ?? 0);
  const [coin, seedAfterCoin] = randomBelow(seed, 2);
  const [index, nextSeed] = randomBelow(seedAfterCoin, moves.length);

  // While bidding, the first legal move is always the pass
  const firstMove = moves[0];
  if (firstMove.type === MoveType.Pass && coin === 0) {
    return [firstMove, nextSeed];
  }
  return [moves[index], nextSeed];
};

export const playRandomGame = (
  game: Game,
  seed: number
): { game: Game; moves: Move[] } => {
  const moves: Move[] = [];
  while (legalMoves(game, turnOf(game) ?? 0).length > 0) {
    let next: Move;
    [next, seed] = randomMove(game, seed);
    moves.push(next);
    game = move(game, next);
    if (moves.length > 200) throw new Error("The game is stuck");
  }
  return { game, moves };
};

// A finished game in which seat 0 bid `bid`, seat 2 is the teammate and their
// team took `taken` points. taken must be 40a + 5b, or 30 more with the 3 of
// Spades, with a up to 5 and b up to 4
export const finishedGame = (bid: number, taken: number): Game => {
  // Sort the deck by what the cards are worth
  const deck = createDeck();
  const zeros = deck.filter(each => cardPoints(each) === 0);
  const tens = deck.filter(each => cardPoints(each) === 10);
  const fives = deck.filter(each => cardPoints(each) === 5);
  const threeOfSpades = card(3, Suit.Spades);

  // Make 10 tricks: five worth 40, one worth 30 and four worth 5
  const groups: Card[][] = [];
  for (let i = 0; i < 20; i += 4) groups.push(tens.slice(i, i + 4));
  [threeOfSpades, ...fives].forEach((each, i) => {
    groups.push([each, ...zeros.slice(i * 3, i * 3 + 3)]);
  });

  // Seat 0 wins a trick whenever the bidding team still needs its points. Seat 1
  // wins the others
  let stillNeeded = taken;
  const winners = groups.map((group): Seat => {
    const worth = group.reduce((sum, each) => sum + cardPoints(each), 0);
    if (worth > stillNeeded) return 1;
    stillNeeded -= worth;
    return 0;
  });
  if (stillNeeded !== 0) throw new Error(`Cannot take ${taken} points`);

  const trump = Suit.Hearts;
  const strength = (each: Card) => (each.suit === trump ? 100 : 0) + each.rank;
  const tricks = groups.map((group, i) => {
    const winner = winners[i];
    // The winner leads the best card of the four
    return [...group]
      .sort((a, b) => strength(b) - strength(a))
      .map((each, turn) => ({
        seat: ((winner + turn) % 4) as Seat,
        card: each,
      }));
  });
  const teammateCard = (
    tricks.flat().find(played => played.seat === 2) as PlayedCard
  ).card;

  return {
    opener: 0,
    nextSeed: 0,
    hands: [[], [], [], []],
    auction: [
      { seat: 0, amount: bid },
      { seat: 1, amount: null },
      { seat: 2, amount: null },
      { seat: 3, amount: null },
    ],
    contract: { trump, teammateCard },
    table: [],
    tricks,
  };
};
