// Shared by the engine tests. Not exported from the engine
import {
  CARDS_PER_ROUND,
  DECK_SIZE,
  GAMES_PER_SERIES,
  NUMBER_OF_PLAYERS,
  SUITS,
} from "../rules";
import { MoveType, Phase, Suit } from "../types";
import { cutTwice } from "../core/deal";
import { applyMove, createGame, legalMoves } from "../core/game";
import { phaseOf, turnOf } from "../core/phases";
import { cardPoints, createDeck, nextSeat, sameCard } from "../utils/cards";
import { randomBelow } from "../utils/random";
import { createSeries, type Series, type SeriesResult } from "../core/series";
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

export const unwrapSeries = (result: SeriesResult): Series => {
  if (result.ok === false) throw new Error(`Rejected: ${result.reason}`);
  return result.series;
};

export const newSeries = (seed = 1, numberOfGames = GAMES_PER_SERIES): Series =>
  unwrapSeries(createSeries({ seed, numberOfGames }));

// Plays these moves one after the other. Throws if one is refused
export const playMoves = (game: Game, ...moves: Move[]): Game => {
  let next = game;
  for (const move of moves) {
    next = unwrap(applyMove(next, move));
  }
  return next;
};

// The reason a move was refused, or "accepted"
export const outcomeOf = (result: Result | SeriesResult): string =>
  result.ok === false ? result.reason : "accepted";

// The deck to pass to createGame, with this seed, to deal exactly these hands
export const stackedDeck = (hands: Card[][], seed: number): Card[] => {
  // The order the cards must be in when they are dealt, after the two cuts
  const dealtOrder: Card[] = [];
  let cardsTaken = 0;
  for (const cardsThisRound of CARDS_PER_ROUND) {
    for (const hand of hands) {
      dealtOrder.push(...hand.slice(cardsTaken, cardsTaken + cardsThisRound));
    }
    cardsTaken += cardsThisRound;
  }

  // Cutting a deck only moves cards from the top to the bottom. Cut a new deck to
  // find out how many cards the two cuts move
  const newDeck = createDeck();
  const [cutDeck] = cutTwice(newDeck, seed);
  const cardsMoved = newDeck.findIndex(each => sameCard(each, cutDeck[0]));

  // Move as many cards from the bottom to the top, so that the cuts undo it
  const splitAt = DECK_SIZE - cardsMoved;
  return [...dealtOrder.slice(splitAt), ...dealtOrder.slice(0, splitAt)];
};

// A new game in which each seat holds exactly these cards
export const gameWithHands = (hands: Card[][], opener: Seat = 0): Game => {
  const seed = 7;
  const deck = stackedDeck(hands, seed);
  return unwrap(createGame({ seed, opener, deck }));
};

// One suit for each seat: spades, hearts, clubs, diamonds
export const suitHands = (): Card[][] =>
  SUITS.map(suit => createDeck().filter(each => each.suit === suit));

// The same hands, but with these two cards swapped
export const swapCards = (
  hands: Card[][],
  first: Card,
  second: Card
): Card[][] =>
  hands.map(hand =>
    hand.map(each => {
      if (sameCard(each, first)) return second;
      if (sameCard(each, second)) return first;
      return each;
    })
  );

// Seat 0 holds every spade, seat 1 every heart, and so on
export const oneSuitEach = (opener: Seat = 0): Game =>
  gameWithHands(suitHands(), opener);

// Everyone but the opener passes
export const allPass = (game: Game): Game => {
  let next = game;
  for (let i = 0; i < NUMBER_OF_PLAYERS - 1; i++) {
    next = playMoves(next, { type: MoveType.Pass, seat: turnOf(next) as Seat });
  }
  return next;
};

// Passes at least half the time while bidding, so that auctions stay short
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

// Plays random moves until the game is over
export const playRandomGame = (
  game: Game,
  seed: number
): { game: Game; moves: Move[] } => {
  const moves: Move[] = [];
  let current = game;
  let nextSeed = seed;
  while (phaseOf(current) !== Phase.GameOver) {
    let move: Move;
    [move, nextSeed] = randomMove(current, nextSeed);
    current = playMoves(current, move);
    moves.push(move);
    if (moves.length > 200) throw new Error("The game is stuck");
  }
  return { game: current, moves };
};

const pointsIn = (cards: Card[]): number => {
  let points = 0;
  for (const each of cards) points += cardPoints(each);
  return points;
};

// The whole deck in 10 tricks: five worth 40, one worth 30 and four worth 5
const tricksByWorth = (): Card[][] => {
  const deck = createDeck();
  const tens = deck.filter(each => cardPoints(each) === 10);
  const fives = deck.filter(each => cardPoints(each) === 5);
  const zeros = deck.filter(each => cardPoints(each) === 0);

  const tricks: Card[][] = [];
  while (tens.length > 0) {
    tricks.push(tens.splice(0, NUMBER_OF_PLAYERS));
  }
  // One card with points in each of these, and worthless cards for the rest
  for (const pointCard of [card(3, Suit.Spades), ...fives]) {
    tricks.push([pointCard, ...zeros.splice(0, NUMBER_OF_PLAYERS - 1)]);
  }
  return tricks;
};

// Who wins each trick, so that the bidding team takes exactly these points. Seat 0
// wins tricks for the bidding team, and seat 1 wins the others
const chooseWinners = (tricks: Card[][], taken: number): Seat[] => {
  const winners: Seat[] = [];
  let stillNeeded = taken;
  for (const trick of tricks) {
    const points = pointsIn(trick);
    if (points <= stillNeeded) {
      winners.push(0);
      stillNeeded -= points;
    } else {
      winners.push(1);
    }
  }
  if (stillNeeded !== 0) throw new Error(`Cannot take ${taken} points`);
  return winners;
};

// Has this seat win the trick, by leading the best of these cards
const playTrick = (cards: Card[], winner: Seat, trump: Suit): PlayedCard[] => {
  // Any trump is better than any other card
  const strength = (each: Card) => (each.suit === trump ? 100 : 0) + each.rank;
  const bestFirst = [...cards].sort((a, b) => strength(b) - strength(a));

  const trick: PlayedCard[] = [];
  let seat = winner;
  for (const each of bestFirst) {
    trick.push({ seat, card: each });
    seat = nextSeat(seat);
  }
  return trick;
};

// A finished game in which seat 0 bid `bid`, seat 2 is the teammate and their
// team took `taken` points. taken must be 40a + 5b, or 30 more with the 3 of
// Spades, with a up to 5 and b up to 4
export const finishedGame = (bid: number, taken: number): Game => {
  const trump = Suit.Hearts;
  const cards = tricksByWorth();
  const winners = chooseWinners(cards, taken);
  const tricks = cards.map((each, i) => playTrick(each, winners[i], trump));

  // Any card that seat 2 played makes seat 2 the teammate
  const teammatePlayed = tricks[0].find(played => played.seat === 2);
  const teammateCard = (teammatePlayed as PlayedCard).card;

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
