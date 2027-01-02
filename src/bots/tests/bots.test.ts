import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyMove,
  createGame,
  gameResult,
  cardsInPlayOrder,
  playerView,
  sameCard,
  SEATS,
  turnOf,
  type Card,
  type Game,
  type Move,
  type Seat,
  MoveType,
  Suit,
} from "../../engine";
import { shuffle } from "../../engine/core/deal";
import { createDeck } from "../../engine/utils/cards";
import {
  allPass,
  card,
  move,
  oneSuitEach,
  unwrap,
} from "../../engine/tests/testHelpers";
import { greedyBot } from "../greedy";
import { randomBot } from "../random";
import type { Bot } from "../types";

// Plays one game. A move the engine rejects throws
const play = (bots: readonly Bot[], seed: number, deck: Card[]) => {
  const opener = (seed % SEATS.length) as Seat;
  let game: Game = unwrap(createGame({ seed, opener, deck }));
  const moves: Move[] = [];
  let botSeed = seed;
  for (;;) {
    // Any seat may move on from a finished trick
    const seat = turnOf(game) ?? SEATS[0];
    const view = playerView(game, seat);
    if (!view.moves.length) return { game, moves };
    let next: Move;
    [next, botSeed] = bots[seat](view, botSeed);
    moves.push(next);
    const applied = applyMove(game, next);
    if (applied.ok === false) {
      throw new Error(`Seed ${seed}: ${applied.reason} ${next.type}`);
    }
    game = applied.game;
  }
};

// A shuffled deck for this seed
const shuffled = (seed: number) => shuffle(createDeck(), seed)[0];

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
    const bots = SEATS.map(() => greedyBot);
    let deck = shuffled(0);
    let bids = 0;
    for (let seed = 0; seed < 1000; seed++) {
      // Half the games are dealt from the last game's cards, as in a series
      const result = play(bots, seed, seed % 2 ? deck : shuffled(seed));
      deck = cardsInPlayOrder(result.game);
      expect(deck).toHaveLength(createDeck().length);
      bids += result.moves.filter(each => each.type === MoveType.Bid).length;
    }
    expect(bids).toBeGreaterThan(1000);
  }, 20_000);

  it("finish 300 games mixed with random bots with no rejected move", () => {
    for (let seed = 0; seed < 300; seed++) {
      const bots = SEATS.map(seat =>
        (seed >> seat) & 1 ? greedyBot : randomBot
      );
      const { game } = play(bots, seed, shuffled(seed));
      expect(cardsInPlayOrder(game)).toHaveLength(createDeck().length);
    }
  }, 20_000);

  // The check against the old bot goes when the old bot does. This stays
  it("play greedy games the same way as they always have", () => {
    const bots = SEATS.map(() => greedyBot);
    const totals = SEATS.map(() => 0);
    for (let seed = 0; seed < 100; seed++) {
      const { game } = play(bots, seed, shuffled(seed));
      gameResult(game)?.scores.forEach(
        (score, seat) => (totals[seat] += score)
      );
    }
    expect(totals).toMatchInlineSnapshot(`
      [
        12305,
        8905,
        9115,
        11775,
      ]
    `);
  });

  it("replay the same game from the same seed", () => {
    const bots = SEATS.map(seat => (seat % 2 ? greedyBot : randomBot));
    for (let seed = 0; seed < 20; seed++) {
      expect(play(bots, seed, shuffled(seed))).toEqual(
        play(bots, seed, shuffled(seed))
      );
    }
  });

  // Seat 0 holds every spade, so no suit it holds is short of a top card
  it("name a card they lack, even when holding only top cards", () => {
    const game = allPass(oneSuitEach());
    for (const bot of [greedyBot, randomBot]) {
      for (let seed = 0; seed < 20; seed++) {
        const [chosen] = bot(playerView(game, 0), seed);
        if (chosen.type !== MoveType.ChooseTrump) throw new Error(chosen.type);
        expect(
          game.hands[0].some(held => sameCard(held, chosen.teammateCard))
        ).toBe(false);
        expect(() => move(game, chosen)).not.toThrow();
      }
    }
    expect(greedyBot(playerView(game, 0), 0)[0]).toMatchObject({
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
