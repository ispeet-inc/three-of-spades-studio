import { SEATS } from "../rules";
import { MoveType, Rejection, Suit } from "../types";
import { describe, expect, it } from "vitest";
import { createDeck } from "../utils/cards";
import { applyMove, createGame, legalMoves } from "../core/game";
import {
  allPass,
  card,
  playMoves,
  newGame,
  oneSuitEach,
  playRandomGame,
  randomMove,
  outcomeOf,
  unwrap,
} from "./testHelpers";
import type { Card, Game, Move, NewGameOptions, Seat } from "../types";

const deepFreeze = <T>(value: T): T => {
  if (value && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
};

// applyMove takes a Move, but a server cannot trust what arrives
const send = (game: Game, anything: unknown) =>
  outcomeOf(applyMove(game, anything as Move));

const playing = () =>
  playMoves(allPass(oneSuitEach()), {
    type: MoveType.ChooseTrump,
    seat: 0,
    trump: Suit.Spades,
    teammateCard: card(14, Suit.Hearts),
  });

describe("createGame", () => {
  const create = (options: unknown) =>
    outcomeOf(createGame(options as NewGameOptions));

  it("rejects a bad seed", () => {
    for (const seed of [NaN, -1, 1.5, 2 ** 32, Infinity, "1", undefined]) {
      expect(create({ seed, opener: 0 })).toBe(Rejection.BadSeed);
    }
    expect(create(undefined)).toBe(Rejection.BadSeed);
    expect(create(null)).toBe(Rejection.BadSeed);
  });

  it("rejects a bad opener", () => {
    for (const opener of [4, -1, 0.5, NaN, "0", undefined]) {
      expect(create({ seed: 1, opener })).toBe(Rejection.BadOpener);
    }
  });

  it("rejects a bad deck", () => {
    const deck = createDeck();
    const decks: unknown[] = [
      null,
      "deck",
      deck.slice(1),
      [...deck, deck[0]],
      [deck[1], ...deck.slice(1)],
      [null, ...deck.slice(1)],
      [{ suit: Suit.Spades, rank: 2 }, ...deck.slice(1)],
      new Array(40),
    ];
    for (const each of decks) {
      expect(create({ seed: 1, opener: 0, deck: each })).toBe(
        Rejection.BadDeck
      );
    }
  });

  it("keeps nothing but the suit and rank of a deck card", () => {
    const deck = createDeck().map(c => ({ ...c, extra: true }));
    const game = unwrap(createGame({ seed: 1, opener: 0, deck }));
    expect(Object.keys(game.hands[0][0]).sort()).toEqual(["rank", "suit"]);
  });
});

describe("applyMove", () => {
  it("keeps nothing but the suit and rank of a card in a move", () => {
    const withExtra = (each: Card) => ({ ...each, extra: true });
    const game = playMoves(
      allPass(oneSuitEach()),
      {
        type: MoveType.ChooseTrump,
        seat: 0,
        trump: Suit.Spades,
        teammateCard: withExtra(card(14, Suit.Hearts)),
      },
      {
        type: MoveType.PlayCard,
        seat: 0,
        card: withExtra(card(14, Suit.Spades)),
      }
    );
    expect(game.contract?.teammateCard).toEqual(card(14, Suit.Hearts));
    expect(game.table[0].card).toEqual(card(14, Suit.Spades));
  });
});

describe("applyMove rejects", () => {
  it("a move that is not well formed", () => {
    const bidding = newGame();
    const bad: unknown[] = [
      undefined,
      null,
      7,
      MoveType.Pass,
      {},
      { type: "fold", seat: 1 },
      { type: "constructor", seat: 1 },
      { type: MoveType.Pass },
      { type: MoveType.Pass, seat: 4 },
      { type: MoveType.Pass, seat: -1 },
      { type: MoveType.Pass, seat: "1" },
      { type: MoveType.Bid, seat: 1 },
      { type: MoveType.Bid, seat: 1, amount: NaN },
      { type: MoveType.Bid, seat: 1, amount: Infinity },
      { type: MoveType.Bid, seat: 1, amount: 170.5 },
      { type: MoveType.Bid, seat: 1, amount: "170" },
      { type: MoveType.PlayCard, seat: 1 },
      { type: MoveType.PlayCard, seat: 1, card: { suit: "stars", rank: 3 } },
      {
        type: MoveType.PlayCard,
        seat: 1,
        card: { suit: Suit.Spades, rank: 4 },
      },
      {
        type: MoveType.ChooseTrump,
        seat: 1,
        trump: 0,
        teammateCard: card(3, Suit.Clubs),
      },
      {
        type: MoveType.ChooseTrump,
        seat: 1,
        trump: Suit.Clubs,
        teammateCard: null,
      },
    ];
    for (const each of bad) expect(send(bidding, each)).toBe(Rejection.BadMove);
  });

  it("huge and negative bids", () => {
    const game = newGame();
    expect(send(game, { type: MoveType.Bid, seat: 1, amount: 1e300 })).toBe(
      Rejection.InvalidBid
    );
    expect(send(game, { type: MoveType.Bid, seat: 1, amount: -170 })).toBe(
      Rejection.InvalidBid
    );
  });

  it("a move in the wrong phase", () => {
    const bidding = newGame();
    const over = playRandomGame(newGame(2), 2).game;
    const teammateCard = card(3, Suit.Clubs);
    const moves: Move[] = [
      { type: MoveType.Bid, seat: 1, amount: 170 },
      { type: MoveType.Pass, seat: 1 },
      { type: MoveType.ChooseTrump, seat: 0, trump: Suit.Clubs, teammateCard },
      { type: MoveType.PlayCard, seat: 0, card: teammateCard },
      { type: MoveType.NextTrick },
    ];
    for (const each of moves)
      expect(send(over, each)).toBe(Rejection.WrongPhase);
    for (const each of moves.slice(2)) {
      expect(send(bidding, each)).toBe(Rejection.WrongPhase);
    }
    expect(send(playing(), moves[0])).toBe(Rejection.WrongPhase);
    expect(send(playing(), { type: MoveType.NextTrick })).toBe(
      Rejection.WrongPhase
    );
  });

  it("a second pass", () => {
    const game = playMoves(newGame(), { type: MoveType.Pass, seat: 1 });
    expect(send(game, { type: MoveType.Pass, seat: 1 })).toBe(
      Rejection.AlreadyPassed
    );
  });

  it("a card played out of turn or not held", () => {
    const game = playing();
    expect(
      send(game, {
        type: MoveType.PlayCard,
        seat: 1,
        card: card(3, Suit.Hearts),
      })
    ).toBe(Rejection.NotYourTurn);
    expect(
      send(game, {
        type: MoveType.PlayCard,
        seat: 0,
        card: card(3, Suit.Hearts),
      })
    ).toBe(Rejection.CardNotInHand);
    const after = playMoves(game, {
      type: MoveType.PlayCard,
      seat: 0,
      card: card(14, Suit.Spades),
    });
    expect(
      send(after, {
        type: MoveType.PlayCard,
        seat: 0,
        card: card(13, Suit.Spades),
      })
    ).toBe(Rejection.NotYourTurn);
  });
});

describe("the game", () => {
  it("is never changed by applyMove or legalMoves", () => {
    let game = deepFreeze(newGame(11));
    let seed = 11;
    for (let i = 0; i < 80 && legalMovesLeft(game); i++) {
      const before = JSON.stringify(game);
      let next: Move;
      [next, seed] = randomMove(game, seed);
      const after = playMoves(game, deepFreeze(next));
      SEATS.forEach(seat => legalMoves(game, seat));
      send(game, { type: MoveType.Pass, seat: 0 });
      expect(JSON.stringify(game)).toBe(before);
      game = deepFreeze(after);
    }
    expect(game.tricks).toHaveLength(10);
  });

  it("survives a round trip through JSON at every step", () => {
    const { moves } = playRandomGame(newGame(12), 12);
    let game = newGame(12);
    for (const each of moves) {
      const copy = JSON.parse(JSON.stringify(game)) as Game;
      expect(copy).toEqual(game);
      game = playMoves(copy, JSON.parse(JSON.stringify(each)) as Move);
    }
    expect(game).toEqual(playRandomGame(newGame(12), 12).game);
  });

  it("is the same for the same seed and moves", () => {
    const first = playRandomGame(newGame(13, 2), 13);
    expect(playMoves(newGame(13, 2), ...first.moves)).toEqual(first.game);
    expect(newGame(14, 2)).not.toEqual(newGame(13, 2));
  });

  it("deals the same hands for a seed as it always has", () => {
    const [first] = newGame(1).hands;
    expect(first.map(c => `${c.rank} ${c.suit}`)).toMatchInlineSnapshot(`
      [
        "10 spades",
        "12 spades",
        "7 hearts",
        "12 hearts",
        "5 clubs",
        "8 clubs",
        "9 clubs",
        "11 clubs",
        "12 diamonds",
        "13 diamonds",
      ]
    `);
  });
});

const legalMovesLeft = (game: Game) =>
  SEATS.some(seat => legalMoves(game, seat).length > 0);

describe("legalMoves", () => {
  it("is empty for a seat that may not act, or that does not exist", () => {
    const game = newGame();
    expect(legalMoves(game, 0)).toEqual([]);
    expect(legalMoves(game, 4 as Seat)).toEqual([]);
    expect(legalMoves(playing(), 1)).toEqual([]);
  });

  it("offers the next trick to every seat", () => {
    let game = playing();
    for (const seat of [0, 1, 2, 3] as const) {
      game = playMoves(game, legalMoves(game, seat)[0]);
    }
    for (const seat of SEATS) {
      expect(legalMoves(game, seat)).toEqual([{ type: MoveType.NextTrick }]);
    }
  });
});
