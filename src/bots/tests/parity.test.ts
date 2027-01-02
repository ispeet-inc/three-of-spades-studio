// Asks the old bots, through the app's own saga, and the new ones for every bid,
// trump choice and card, and checks that they agree
import { configureStore, type Middleware } from "@reduxjs/toolkit";
import createSagaMiddleware from "redux-saga";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { agentRegistry } from "../../agents/agentRegistry";
import RandomBot from "../../agents/RandomBot";
import { greedyBot, randomBot, type Bot } from "..";
import {
  applyMove,
  createDeck,
  createGame,
  cardsInPlayOrder,
  playerView,
  SUITS,
  turnOf,
  type Card,
  type Game,
  type Move,
  type Seat,
  Phase,
  MoveType,
  Suit,
} from "../../engine";
import { shuffle } from "../../engine/core/deal";
import { nextRandom } from "../../engine/utils/random";
import {
  allPass,
  card,
  stackedDeck,
  suitHands,
  unwrap,
} from "../../engine/tests/testHelpers";
import reducer, {
  botShouldBid,
  botShouldPlayCard,
  botShouldSelectTrump,
  passBid,
  placeBid,
  playCard,
  playerSetup,
  setBidAndTrump,
  setStage,
  startBiddingRound,
  startGame,
  startNewTrick,
} from "../../store/gameSlice";
import { GameStages } from "../../store/gameStages";
import botAISaga from "../../store/sagas/botAISaga";
import type { Card as OldCard } from "../../types/game";
import { createCard } from "../../utils/cardUtils";

// The saga leaves this seat to the human, so give the human no seat
vi.mock("../../utils/constants", async importOriginal => ({
  ...(await importOriginal<typeof import("../../utils/constants")>()),
  FIRST_PLAYER_ID: -1,
}));

type OldState = ReturnType<typeof reducer>;

// A card as the old code writes it
const toOld = ({ suit, rank }: Card): OldCard =>
  createCard(SUITS.indexOf(suit), rank === 14 ? 1 : rank);
// An old card as the engine writes it
const toNew = ({ suite, rank }: OldCard): Card => ({
  suit: SUITS[suite],
  rank: rank as Card["rank"],
});

// Math.random gives the same numbers as the engine does from this state
let randomState = 0;
// Stands in for Math.random
const seededRandom = () => {
  const [value, next] = nextRandom(randomState);
  randomState = next;
  return value;
};

// The old reducer dealt the same hands as the engine
const dealOld = (deck: Card[], seed: number, opener: Seat): OldState => {
  let state = reducer(undefined, { type: "test/init" });
  state = {
    ...state,
    tableState: { ...state.tableState, discardedCards: deck.map(toOld) },
  };
  randomState = seed;
  state = reducer(state, startGame({ startingPlayer: opener }));
  return reducer(reducer(state, playerSetup()), startBiddingRound());
};

// The old reducer's action for an engine move
const actionFor = (state: OldState, move: Move) => {
  switch (move.type) {
    case MoveType.Bid:
      return placeBid({ playerIndex: move.seat, bidAmount: move.amount });
    case MoveType.Pass:
      return passBid({ playerIndex: move.seat });
    case MoveType.ChooseTrump:
      return setBidAndTrump({
        trumpSuite: SUITS.indexOf(move.trump),
        bidder: move.seat,
        teammateCard: toOld(move.teammateCard),
      });
    case MoveType.PlayCard: {
      const { hash } = toOld(move.card);
      const cardIndex = state.playerState.players[move.seat].hand.findIndex(
        card => card.hash === hash
      );
      return playCard({ playerIndex: move.seat, cardIndex });
    }
    case MoveType.NextTrick:
      return startNewTrick();
  }
};

// A store that runs the app's bot saga and keeps what it asks for to itself
const oldApp = (preloaded: OldState, agent: string) => {
  let asking = false;
  let answer: Move | null = null;

  const listen: Middleware = store => next => action => {
    const state = (store.getState() as { game: OldState }).game;
    if (asking && playCard.match(action)) {
      const { playerIndex, cardIndex } = action.payload;
      const held = state.playerState.players[playerIndex].hand[cardIndex];
      answer = {
        type: MoveType.PlayCard,
        seat: playerIndex as Seat,
        card: toNew(held),
      };
    } else if (asking && placeBid.match(action)) {
      const { playerIndex, bidAmount } = action.payload;
      answer = {
        type: MoveType.Bid,
        seat: playerIndex as Seat,
        amount: bidAmount,
      };
    } else if (asking && passBid.match(action)) {
      answer = {
        type: MoveType.Pass,
        seat: action.payload.playerIndex as Seat,
      };
    } else if (asking && setBidAndTrump.match(action)) {
      const { trumpSuite, bidder, teammateCard } = action.payload;
      answer = {
        type: MoveType.ChooseTrump,
        seat: bidder as Seat,
        trump: SUITS[trumpSuite],
        teammateCard: toNew(teammateCard),
      };
    } else {
      return next(action);
    }
  };

  const saga = createSagaMiddleware();
  const agents = preloaded.playerState.playerAgents;
  const game = {
    ...preloaded,
    playerState: {
      ...preloaded.playerState,
      playerAgents: Object.fromEntries(
        Object.keys(agents).map(seat => [seat, agent])
      ),
    },
  };
  const store = configureStore({
    reducer: { game: reducer },
    preloadedState: { game },
    middleware: defaults =>
      defaults({ thunk: false, serializableCheck: false })
        .prepend(listen)
        .concat(saga),
  });
  const task = saga.run(botAISaga);

  return {
    ask: async (
      phase: Phase.Bidding | Phase.ChoosingTrump | Phase.Playing,
      seat: Seat
    ) => {
      const [stage, trigger] = {
        bidding: [GameStages.BIDDING, botShouldBid],
        choosingTrump: [GameStages.TRUMP_SELECTION, botShouldSelectTrump],
        playing: [GameStages.PLAYING, botShouldPlayCard],
      }[phase] as [OldState["gameProgress"]["stage"], typeof botShouldBid];
      store.dispatch(setStage(stage));
      answer = null;
      asking = true;
      store.dispatch(trigger({ playerIndex: seat }));
      // The saga waits with a promise, so the timers have to be awaited
      await vi.advanceTimersByTimeAsync(5000);
      asking = false;
      return answer as Move | null;
    },
    apply: (move: Move) => {
      store.dispatch(actionFor(store.getState().game, move));
    },
    stop: () => task.cancel(),
  };
};

interface Tally {
  asked: Record<Phase.Bidding | Phase.ChoosingTrump | Phase.Playing, number>;
  // Where the old bot chose a move that the rules do not allow, or none
  oldFailed: string[];
}

// Plays games with the new bot, asking the old one at each step
const compare = async (
  bot: Bot,
  agent: string,
  games: number
): Promise<Tally> => {
  const tally: Tally = {
    asked: { bidding: 0, choosingTrump: 0, playing: 0 },
    oldFailed: [],
  };
  let deck = createDeck();

  for (let seed = 0; seed < games; seed++) {
    const opener = (seed % 4) as Seat;
    // Every other game is dealt from the last game's cards
    if (seed % 2 === 0) deck = shuffle(createDeck(), seed)[0];
    let game: Game = unwrap(createGame({ seed, opener, deck }));
    const old = oldApp(dealOld(deck, seed, opener), agent);
    let botSeed = seed + 1000;

    for (;;) {
      const seat = turnOf(game) ?? 0;
      const view = playerView(game, seat);
      if (!view.moves.length) break;
      let chosen: Move;
      const before = botSeed;
      [chosen, botSeed] = bot(view, botSeed);

      const { phase } = view;
      if (phase !== Phase.TrickDone && phase !== Phase.GameOver) {
        randomState = before;
        const errors = vi.mocked(console.error).mock.calls.length;
        const answer = await old.ask(phase, seat);
        tally.asked[phase]++;
        const failed = vi.mocked(console.error).mock.calls.length > errors;
        if (failed || !answer || !applyMove(game, answer).ok) {
          const bid = answer?.type === MoveType.Bid ? ` ${answer.amount}` : "";
          tally.oldFailed.push(`${phase}${bid}`);
        } else {
          expect(chosen, `seed ${seed}, ${phase}`).toEqual(answer);
        }
      }

      game = unwrap(applyMove(game, chosen));
      old.apply(chosen);
    }

    old.stop();
    deck = cardsInPlayOrder(game);
  }
  return tally;
};

describe("the new bots and the old ones", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(Math, "random").mockImplementation(seededRandom);
    for (const method of ["log", "info", "warn", "error"] as const) {
      vi.spyOn(console, method).mockImplementation(() => {});
    }
    agentRegistry.RandomBot = RandomBot;
  });
  afterEach(() => {
    delete agentRegistry.RandomBot;
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("greedy: choose the same bids, trumps, teammate cards and cards", async () => {
    const { asked, oldFailed } = await compare(greedyBot, "GreedyBot", 200);
    expect(asked.bidding).toBeGreaterThan(800);
    expect(asked.choosingTrump).toBe(200);
    expect(asked.playing).toBe(200 * 40);
    // The old bot only fails when it finds no teammate card to name
    expect(oldFailed.every(each => each === Phase.ChoosingTrump)).toBe(true);
    expect(oldFailed.length).toBeLessThan(5);
  }, 20_000);

  // Seat 0 holds every spade, so no suit it holds is short of a top card
  it("greedy: differ where the old bot finds no card to name", async () => {
    const deck = stackedDeck(suitHands(), 7);
    const game = allPass(unwrap(createGame({ seed: 7, opener: 0, deck })));
    let state = dealOld(deck, 7, 0);
    for (const call of game.auction.slice(1)) {
      state = reducer(state, passBid({ playerIndex: call.seat }));
    }

    await oldApp(state, "GreedyBot").ask(Phase.ChoosingTrump, 0);
    // It throws, and the saga then names the ace of a suit picked by chance
    expect(console.error).toHaveBeenCalledWith(
      "Bot 0 trump selection error:",
      expect.any(TypeError)
    );
    expect(greedyBot(playerView(game, 0), 0)[0]).toMatchObject({
      trump: Suit.Spades,
      teammateCard: card(14, Suit.Hearts),
    });
  });

  it("random: draw the same numbers to the same effect", async () => {
    const { asked, oldFailed } = await compare(randomBot, "RandomBot", 100);
    expect(asked.playing).toBe(100 * 40);
    // The old bot raises 195 by 10, and the rules do not allow 205
    expect(oldFailed.every(each => each === "bidding 205")).toBe(true);
  }, 20_000);
});
