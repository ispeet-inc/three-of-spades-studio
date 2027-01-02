// Plays the same cards and moves through the old reducer and the new engine
import { MoveType, Phase } from "../types";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  applyMove,
  bidWinner,
  completedTricks,
  createDeck,
  createGame,
  currentBid,
  gameResult,
  legalMoves,
  phaseOf,
  cardsInPlayOrder,
  SUITS,
  teamPoints,
  trickWinner,
  turnOf,
  type Card,
  type Game,
  type GameResult,
  type Move,
  type Seat,
} from "../index";
import { nextRandom } from "../utils/random";
import { randomMove, stackedDeck, suitHands, unwrap } from "./testHelpers";
import reducer, {
  completeGame,
  passBid,
  placeBid,
  playCard,
  setBidAndTrump,
  startBiddingRound,
  startGame,
  startNewTrick,
} from "@/store/gameSlice";
import type { Card as OldCard } from "@/types/game";
import { createCard } from "@/utils/cardUtils";

type OldState = ReturnType<typeof reducer>;

const toOld = ({ suit, rank }: Card): OldCard =>
  createCard(SUITS.indexOf(suit), rank === 14 ? 1 : rank);

const hashes = (cards: Card[]) => cards.map(card => toOld(card).hash);
const oldHashes = (cards: OldCard[]) => cards.map(card => card.hash);

const oldWithDeck = (deck: Card[]): OldState => {
  const state = reducer(undefined, { type: "test/init" });
  return {
    ...state,
    tableState: { ...state.tableState, discardedCards: deck.map(toOld) },
  };
};

// Has the old code stack, cut and deal the cards it kept from its last game,
// with Math.random giving the same numbers as the engine does for this seed
const startOld = (old: OldState, seed: number, opener: Seat): OldState => {
  let current = seed;
  const spy = vi.spyOn(Math, "random").mockImplementation(() => {
    const [value, nextSeed] = nextRandom(current);
    current = nextSeed;
    return value;
  });
  const started = reducer(old, startGame({ startingPlayer: opener }));
  spy.mockRestore();
  return reducer(started, startBiddingRound());
};

const applyOld = (old: OldState, move: Move): OldState => {
  switch (move.type) {
    case MoveType.Bid:
      return reducer(
        old,
        placeBid({ playerIndex: move.seat, bidAmount: move.amount })
      );
    case MoveType.Pass:
      return reducer(old, passBid({ playerIndex: move.seat }));
    case MoveType.ChooseTrump:
      return reducer(
        old,
        setBidAndTrump({
          trumpSuite: SUITS.indexOf(move.trump),
          bidder: move.seat,
          teammateCard: toOld(move.teammateCard),
        })
      );
    case MoveType.PlayCard: {
      const { hash } = toOld(move.card);
      const cardIndex = old.playerState.players[move.seat].hand.findIndex(
        card => card.hash === hash
      );
      return reducer(old, playCard({ playerIndex: move.seat, cardIndex }));
    }
    case MoveType.NextTrick:
      return reducer(old, startNewTrick());
  }
};

// Plays one game through both, comparing after every move
const playBoth = (
  game: Game,
  old: OldState,
  choose: (game: Game) => Move
): { game: Game; old: OldState } => {
  game.hands.forEach((hand, seat) => {
    expect(oldHashes(old.playerState.players[seat].hand)).toEqual(hashes(hand));
  });

  while (phaseOf(game) !== Phase.GameOver) {
    const move = choose(game);
    game = unwrap(applyMove(game, move));
    old = applyOld(old, move);

    expect(old.biddingState.currentBid).toBe(currentBid(game.auction));
    expect(old.biddingState.bidWinner).toBe(bidWinner(game.auction));
    if (phaseOf(game) === Phase.Bidding) {
      expect(old.biddingState.currentBidder).toBe(turnOf(game));
    }
    if (phaseOf(game) === Phase.Playing) {
      expect(old.tableState.turn).toBe(turnOf(game));
    }
    if (game.contract) {
      const { bidding, defending } = teamPoints(game);
      expect(old.gameProgress.scores).toEqual({
        team1: bidding,
        team2: defending,
      });
      const tricks = completedTricks(game);
      if (old.tableState.trickWinner) {
        expect(old.tableState.trickWinner.player).toBe(
          trickWinner(tricks[tricks.length - 1], game.contract.trump)
        );
      }
    }
  }

  // The old code also needs a "next trick" after the last one
  old = reducer(reducer(old, startNewTrick()), completeGame());
  const result = gameResult(game) as GameResult;
  const oldResult =
    old.seriesProgress.gameResults[old.seriesProgress.currentGame];
  expect([0, 1, 2, 3].map(seat => oldResult.gameScores[seat])).toEqual(
    result.scores
  );
  expect(oldResult.whitewash).toBe(result.whitewash);
  expect(oldResult.margin).toBe(result.teamPoints.defending);
  // The order of the deck for the next game
  expect(oldHashes(old.tableState.discardedCards)).toEqual(
    hashes(cardsInPlayOrder(game))
  );
  return { game, old };
};

describe("the engine and the old reducer", () => {
  beforeEach(() => {
    vi.spyOn(console, "log").mockImplementation(() => {});
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  // Each game is dealt from the cards of the one before it, in both
  it("agree on 300 games in a row", () => {
    let deck = createDeck();
    let old = oldWithDeck(deck);
    let made = 0;

    for (let seed = 0; seed < 300; seed++) {
      const opener = (seed % 4) as Seat;
      let moveSeed = seed + 1000;
      const played = playBoth(
        unwrap(createGame({ seed, opener, deck })),
        startOld(old, seed, opener),
        game => {
          const [move, nextSeed] = randomMove(game, moveSeed);
          moveSeed = nextSeed;
          return move;
        }
      );
      old = played.old;
      deck = cardsInPlayOrder(played.game);
      if (gameResult(played.game)?.bidMade) made++;
    }

    // Both outcomes must have been compared
    expect(made).toBeGreaterThan(20);
    expect(made).toBeLessThan(280);
  }, 25_000);

  it("agree on a whitewash", () => {
    const deck = stackedDeck(suitHands(), 7);
    const { game } = playBoth(
      unwrap(createGame({ seed: 7, opener: 0, deck })),
      startOld(oldWithDeck(deck), 7, 0),
      game => {
        const moves = legalMoves(game, turnOf(game) ?? 0);
        // Seat 0 holds every spade: with spades as trumps it wins every trick
        return moves[0];
      }
    );
    expect(gameResult(game)?.whitewash).toBe(true);
  });
});
