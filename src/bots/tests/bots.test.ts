import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyMove,
  cardsInPlayOrder,
  createDeck,
  createGame,
  DECK_SIZE,
  gameResult,
  includesCard,
  MoveType,
  playerView,
  SEATS,
  Suit,
  turnOf,
  type Card,
  type Game,
  type Move,
  type Seat,
} from "../../engine";
import { shuffle } from "../../engine/core/deal";
import {
  allPass,
  card,
  oneSuitEach,
  playMoves,
  unwrap,
} from "../../engine/tests/testHelpers";
import { greedyBot } from "../greedy";
import { randomBot } from "../random";
import type { Bot } from "../types";

// Plays one game, with bots[2] in seat 2. Throws if the engine rejects a move
const playGame = (bots: readonly Bot[], seed: number, deck: Card[]) => {
  const opener = (seed % SEATS.length) as Seat;
  let game: Game = unwrap(createGame({ seed, opener, deck }));
  const moves: Move[] = [];
  let botSeed = seed;

  for (;;) {
    // Any seat may clear a full trick
    const seat = turnOf(game) ?? SEATS[0];
    const view = playerView(game, seat);
    const isOver = view.moves.length === 0;
    if (isOver) return { game, moves };

    let move: Move;
    [move, botSeed] = bots[seat](view, botSeed);
    moves.push(move);
    const result = applyMove(game, move);
    if (result.ok === false) {
      throw new Error(`Seed ${seed}: ${result.reason} ${move.type}`);
    }
    game = result.game;
  }
};

const fourGreedyBots = SEATS.map(() => greedyBot);

// A shuffled deck for this seed
const shuffledDeck = (seed: number): Card[] => {
  const [deck] = shuffle(createDeck(), seed);
  return deck;
};

describe("bots", () => {
  beforeEach(() => {
    vi.spyOn(Math, "random").mockImplementation(() => {
      throw new Error("A bot must use the seed it is given");
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("finish 1,000 games of greedy bots with no rejected move", () => {
    let lastDeck = shuffledDeck(0);
    let bids = 0;
    for (let seed = 0; seed < 1000; seed++) {
      // Half the games are dealt from the last game's cards, as in a series
      const deck = seed % 2 === 0 ? shuffledDeck(seed) : lastDeck;
      const { game, moves } = playGame(fourGreedyBots, seed, deck);
      lastDeck = cardsInPlayOrder(game);
      expect(lastDeck).toHaveLength(DECK_SIZE);
      bids += moves.filter(move => move.type === MoveType.Bid).length;
    }
    expect(bids).toBeGreaterThan(1000);
  }, 20_000);

  it("finish 300 games mixed with random bots with no rejected move", () => {
    for (let seed = 0; seed < 300; seed++) {
      // Each bit of the seed picks the bot of one seat, which gives every mix
      const bots = SEATS.map(seat => {
        const isGreedy = ((seed >> seat) & 1) === 1;
        return isGreedy ? greedyBot : randomBot;
      });
      const { game } = playGame(bots, seed, shuffledDeck(seed));
      expect(cardsInPlayOrder(game)).toHaveLength(DECK_SIZE);
    }
  }, 20_000);

  // If this fails, the greedy bot plays in another way than before. Update the
  // numbers only if that was the plan
  it("play greedy games the same way as they always have", () => {
    const totals = SEATS.map(() => 0);
    for (let seed = 0; seed < 100; seed++) {
      const { game } = playGame(fourGreedyBots, seed, shuffledDeck(seed));
      const result = gameResult(game);
      if (!result) throw new Error("The game is not over");
      for (const seat of SEATS) totals[seat] += result.scores[seat];
    }
    expect(totals).toEqual([12305, 8905, 9115, 11775]);
  });

  it("replay the same game from the same seed", () => {
    const bots = [randomBot, greedyBot, randomBot, greedyBot];
    for (let seed = 0; seed < 20; seed++) {
      const firstTime = playGame(bots, seed, shuffledDeck(seed));
      const secondTime = playGame(bots, seed, shuffledDeck(seed));
      expect(firstTime).toEqual(secondTime);
    }
  });

  it("name a card they lack, even when holding only top cards", () => {
    // Seat 0 holds every spade, so the suit it holds has no card missing
    const game = allPass(oneSuitEach());
    for (const bot of [greedyBot, randomBot]) {
      for (let seed = 0; seed < 20; seed++) {
        const [move] = bot(playerView(game, 0), seed);
        if (move.type !== MoveType.ChooseTrump) throw new Error(move.type);
        expect(includesCard(game.hands[0], move.teammateCard)).toBe(false);
        expect(() => playMoves(game, move)).not.toThrow();
      }
    }

    const [greedyMove] = greedyBot(playerView(game, 0), 0);
    expect(greedyMove).toMatchObject({
      trump: Suit.Spades,
      teammateCard: card(14, Suit.Hearts),
    });
  });

  it("refuse to move for a seat that has no move", () => {
    const view = playerView(oneSuitEach(), 0);
    expect(() => greedyBot(view, 0)).toThrow();
    expect(() => randomBot(view, 0)).toThrow();
  });
});
