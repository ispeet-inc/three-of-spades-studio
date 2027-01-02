import { describe, expect, it } from "vitest";
import { greedyBot, randomBot, type Bot } from "../../bots";
import {
  createDeck,
  createSeries,
  GAMES_PER_SERIES,
  MoveType,
  Phase,
  randomBelow,
  Rejection,
  SEATS,
  Suit,
  type Card,
  type Move,
  type Seat,
} from "../../engine";
import {
  card,
  stackedDeck,
  suitHands,
  unwrapSeries,
} from "../../engine/tests/testHelpers";
import {
  BID_TIMER_DURATION,
  TIMINGS as APP_TIMINGS,
} from "../../utils/constants";
import { createLoop, TIMINGS } from "..";
import { LoopRejection, PERSON, ProblemSource, Step } from "../types";
import type { Loop, LoopOptions, Player, Problem } from "../types";
import { fakeClock } from "./fakeClock";

const PEOPLE: Player[] = SEATS.map(() => PERSON);
const GREEDY: Player[] = SEATS.map(() => greedyBot);
const ONE_PERSON: Player[] = [PERSON, greedyBot, greedyBot, greedyBot];

// A loop on a fake clock, which also collects what went wrong
const start = (options: Partial<LoopOptions> = {}) => {
  const time = fakeClock();
  const problems: Problem[] = [];
  const created = createLoop({
    seed: 1,
    numberOfGames: GAMES_PER_SERIES,
    seats: PEOPLE,
    clock: time.clock,
    onError: problem => problems.push(problem),
    ...options,
  });
  if (created.ok === false) throw new Error(created.reason);
  return { ...time, loop: created.loop, problems };
};

type Running = ReturnType<typeof start>;

// The view of the seat whose turn it is
const onTurn = (loop: Loop) => loop.view(loop.view(0).game.turn as Seat);

// Makes the first legal move for the seat on turn, or the one asked for
const act = (loop: Loop, type?: Move["type"]) => {
  const { game } = onTurn(loop);
  const chosen = game.moves.find(move => !type || move.type === type) as Move;
  expect(loop.move(game.seat, chosen)).toEqual({ ok: true });
};

// Fires timers and plays for the people until the loop reaches the step
const runTo = (run: Running, step: Step) => {
  for (let i = 0; i < 2000; i++) {
    const view = run.loop.view(0);
    if (view.step === step) return;

    const isWaitingForMoveOn = view.step === Step.ContractShown;
    const isTurn = view.step === Step.Turn;
    // With no timer running, the loop can only be waiting for a person
    const isPersonsTurn = isTurn && run.pending() === 0;
    const isBidding = isTurn && view.game.phase === Phase.Bidding;

    if (isWaitingForMoveOn) {
      run.loop.next(0);
    } else if (isPersonsTurn) {
      act(run.loop);
    } else if (isBidding) {
      // Pass, so that the auction ends. This is refused if it is a bot's turn
      const { seat } = onTurn(run.loop).game;
      const passed = run.loop.move(seat, { type: MoveType.Pass, seat });
      if (passed.ok === false) run.tick();
    } else {
      run.tick();
    }
  }
  throw new Error(`Never reached ${step}`);
};

// Seat 0 is dealt every spade, so wins every trick with spades as trumps
const startWhitewash = (numberOfGames: number) => {
  const seed = 3;
  const [, dealSeed] = randomBelow(seed, SEATS.length);
  const deck = stackedDeck(suitHands(), dealSeed);
  return start({ seed, numberOfGames, deck });
};

// Has seat 0 win the auction and then every trick
const playWhitewash = (run: Running) => {
  run.advance(TIMINGS.dealing);
  while (run.loop.view(0).game.phase === Phase.Bidding) {
    const isSeat0 = run.loop.view(0).game.turn === 0;
    act(run.loop, isSeat0 ? MoveType.Bid : MoveType.Pass);
  }
  runTo(run, Step.Whitewash);
};

// Everything that any seat can see
const allViews = (loop: Loop) => JSON.stringify(SEATS.map(loop.view));

// The whole flow of the loop: the steps that may follow each step
const NEXT_STEPS: Record<Step, Step[]> = {
  [Step.Dealing]: [Step.Turn],
  [Step.Turn]: [
    Step.Turn,
    Step.AuctionWon,
    Step.ContractShown,
    Step.TrickShown,
  ],
  [Step.AuctionWon]: [Step.Turn],
  [Step.ContractShown]: [Step.Turn],
  [Step.TrickShown]: [Step.TrickCollected],
  [Step.TrickCollected]: [
    Step.Turn,
    Step.Whitewash,
    Step.GameSummary,
    Step.Finished,
  ],
  [Step.Whitewash]: [Step.GameSummary, Step.Finished],
  [Step.GameSummary]: [Step.Dealing],
  [Step.Finished]: [],
};

describe("the steps", () => {
  it("follow each other only as the table says, and in every way it says", () => {
    const seen = new Set<string>();
    // Notes every change of step from here on
    const watch = (run: Running) => {
      let last = run.loop.view(0).step;
      run.loop.subscribe(() => {
        const { step } = run.loop.view(0);
        seen.add(`${last} > ${step}`);
        last = step;
      });
      return run;
    };

    runTo(watch(start({ seats: GREEDY })), Step.Finished);
    runTo(watch(start()), Step.Finished);
    for (const numberOfGames of [1, 2]) {
      const run = watch(startWhitewash(numberOfGames));
      playWhitewash(run);
      runTo(run, Step.Finished);
    }

    const allowed: string[] = [];
    for (const [step, nextSteps] of Object.entries(NEXT_STEPS)) {
      for (const nextStep of nextSteps) allowed.push(`${step} > ${nextStep}`);
    }
    expect([...seen].sort()).toEqual(allowed.sort());
  });
});

describe("a series of bots", () => {
  it("plays all 4 games with nothing to report", () => {
    for (const seats of [GREEDY, SEATS.map(() => randomBot)]) {
      const run = start({ seats });
      const steps = new Set<Step>();
      run.loop.subscribe(() => steps.add(run.loop.view(0).step));
      while (run.loop.view(0).step !== Step.Finished) run.tick();

      const view = run.loop.view(0);
      expect(view.results).toHaveLength(4);
      expect(view.winners.length).toBeGreaterThan(0);
      expect(run.problems).toEqual([]);
      expect(run.pending()).toBe(0);
      // Nobody is there to move on, so the contract is not held on show
      expect(steps).not.toContain(Step.ContractShown);
      expect(steps).toContain(Step.GameSummary);
    }
  });

  it("lasts as long as each step does today", () => {
    const run = start({ seats: GREEDY, numberOfGames: 1 });
    const waits: string[] = [];
    while (run.loop.view(0).step !== Step.Finished) {
      const { step, game } = run.loop.view(0);
      const kind = step === Step.Turn ? game.phase : step;
      waits.push(`${kind} ${run.tick()}`);
    }
    expect([...new Set(waits)].sort()).toEqual([
      "auctionWon 3000",
      "bidding 2000",
      "choosingTrump 2000",
      "dealing 2000",
      "playing 1000",
      "trickCollected 2500",
      "trickShown 1500",
    ]);
    expect(waits.filter(wait => wait.startsWith("trickShown"))).toHaveLength(
      10
    );
  });

  it("uses the timings of the app", () => {
    expect(TIMINGS).toMatchObject({
      bidTimer: BID_TIMER_DURATION * APP_TIMINGS.biddingTimerStepMs,
      botBid: APP_TIMINGS.botBidThinkMs,
      botTrump: APP_TIMINGS.botTrumpThinkMs,
      botPlay: APP_TIMINGS.botPlayDelayMs,
      auctionWon: APP_TIMINGS.biddingResultDelayMs,
      trickShown: APP_TIMINGS.trickDisplayMs,
      trickCollected:
        APP_TIMINGS.collectionAnimationMs + APP_TIMINGS.collectionBufferMs,
      gameSummary: APP_TIMINGS.nextGameAutoStartMs,
    });
  });
});

describe("a series with people", () => {
  it("plays all 4 games", () => {
    const run = start({ seats: ONE_PERSON });
    for (let game = 1; game < GAMES_PER_SERIES; game++) {
      runTo(run, Step.GameSummary);
      expect(run.loop.view(0).gameNumber).toBe(game);
      expect(run.loop.next(0)).toEqual({ ok: true });
    }
    runTo(run, Step.Finished);
    expect(run.loop.view(0).results).toHaveLength(4);
    expect(run.problems).toEqual([]);
  });

  it("waits on the contract until a person moves on", () => {
    const run = start({ seats: ONE_PERSON });
    runTo(run, Step.ContractShown);
    expect(run.pending()).toBe(0);
    expect(run.loop.next(1)).toEqual({
      ok: false,
      reason: LoopRejection.NotAPerson,
    });
    expect(run.loop.view(0).game.moves).toEqual([]);
    expect(run.loop.next(0)).toEqual({ ok: true });
    expect(run.loop.view(0).step).toBe(Step.Turn);
  });

  it("deals the next game by itself after the summary", () => {
    const run = start();
    runTo(run, Step.GameSummary);
    expect(run.loop.view(0).until).toBe(run.clock.now() + 30_000);
    run.advance(29_999);
    expect(run.loop.view(0).gameNumber).toBe(1);
    run.advance(1);
    expect(run.loop.view(0)).toMatchObject({
      gameNumber: 2,
      step: Step.Dealing,
    });
  });

  it("never waits for a person to play a card or name the trump", () => {
    const run = start();
    runTo(run, Step.AuctionWon);
    run.advance(TIMINGS.auctionWon);
    expect(run.loop.view(0).game.phase).toBe(Phase.ChoosingTrump);
    expect(run.pending()).toBe(0);
    expect(run.loop.view(0).until).toBeNull();
    act(run.loop);
    run.loop.next(0);
    expect(run.loop.view(0).game.phase).toBe(Phase.Playing);
    expect(run.pending()).toBe(0);
  });
});

describe("the bid timer", () => {
  // Past the deal, to the first turn to bid
  const bidding = () => {
    const run = start();
    run.advance(TIMINGS.dealing);
    return run;
  };

  it("passes for a person who does not act", () => {
    const run = bidding();
    const first = run.loop.view(0).game.turn as Seat;
    expect(run.loop.view(0).until).toBe(run.clock.now() + 30_000);
    run.advance(29_999);
    expect(run.loop.view(0).game.turn).toBe(first);
    run.advance(1);
    expect(run.loop.view(0).game.auction.at(-1)).toEqual({
      seat: first,
      amount: null,
    });
  });

  it("restarts on each turn, after a bid as after a pass", () => {
    const run = bidding();
    for (const type of [MoveType.Bid, MoveType.Pass] as const) {
      run.advance(20_000);
      act(run.loop, type);
      const second = run.loop.view(0).game.turn;
      expect(run.loop.view(0).until).toBe(run.clock.now() + 30_000);
      run.advance(29_999);
      expect(run.loop.view(0).game.turn).toBe(second);
      expect(run.pending()).toBe(1);
    }
  });

  it("gives a seat its full time when the turn comes round again", () => {
    const run = bidding();
    const first = run.loop.view(0).game.turn;
    for (let i = 0; i < SEATS.length; i++) {
      run.advance(5000);
      act(run.loop, MoveType.Bid);
      expect(run.pending()).toBe(1);
    }
    expect(run.loop.view(0).game.turn).toBe(first);
    run.advance(29_999);
    expect(run.loop.view(0).game.turn).toBe(first);
  });

  it("stops once the auction is won", () => {
    const run = bidding();
    for (let i = 0; i < 3; i++) act(run.loop, MoveType.Pass);
    expect(run.loop.view(0).step).toBe(Step.AuctionWon);
    // Only the pause is left
    expect(run.pending()).toBe(1);
    run.advance(TIMINGS.bidTimer * 2);
    expect(run.loop.view(0).game.phase).toBe(Phase.ChoosingTrump);
    expect(run.loop.view(0).game.auction).toHaveLength(4);
  });

  it("refuses a move that comes after time, even before it has fired", () => {
    const run = bidding();
    const { seat, moves } = onTurn(run.loop).game;
    run.sleep(TIMINGS.bidTimer);
    expect(run.loop.move(seat, moves[1])).toEqual({
      ok: false,
      reason: LoopRejection.TooLate,
    });
    run.advance(0);
    expect(run.loop.move(seat, moves[1])).toMatchObject({ ok: false });
    expect(run.loop.view(0).game.auction.at(-1)?.amount).toBeNull();
  });
});

describe("a refused move", () => {
  // Expects the reason, with nothing changed and nobody told
  const refused = (run: Running, seat: Seat, move: unknown, reason: string) => {
    const before = allViews(run.loop);
    let told = 0;
    const leave = run.loop.subscribe(() => told++);
    expect(run.loop.move(seat, move as Move)).toEqual({ ok: false, reason });
    expect(allViews(run.loop)).toBe(before);
    expect(told).toBe(0);
    leave();
  };

  it("is one for another seat, out of turn, or in a pause", () => {
    const run = start();
    refused(run, 0, { type: MoveType.Pass, seat: 0 }, LoopRejection.NotNow);
    run.advance(TIMINGS.dealing);
    const turn = run.loop.view(0).game.turn as Seat;
    const other = SEATS.find(seat => seat !== turn) as Seat;
    refused(
      run,
      other,
      { type: MoveType.Pass, seat: turn },
      LoopRejection.NotYourSeat
    );
    refused(
      run,
      other,
      { type: MoveType.Pass, seat: other },
      Rejection.NotYourTurn
    );
    refused(run, turn, { type: MoveType.NextTrick }, LoopRejection.LoopOnly);
    refused(run, turn, null, Rejection.BadMove);
    refused(
      run,
      turn,
      { type: MoveType.Bid, seat: turn, amount: 1 },
      Rejection.InvalidBid
    );
    expect(run.loop.view(other).game.moves).toEqual([]);
  });

  it("is one from a bot's seat, or before the trick is cleared", () => {
    const bots = start({ seats: ONE_PERSON });
    refused(
      bots,
      1,
      { type: MoveType.Pass, seat: 1 },
      LoopRejection.NotAPerson
    );

    const run = start();
    runTo(run, Step.TrickShown);
    for (const seat of SEATS) {
      expect(run.loop.view(seat).game.moves).toEqual([]);
      refused(run, seat, { type: MoveType.NextTrick }, LoopRejection.LoopOnly);
    }
    expect(run.loop.next(0)).toEqual({
      ok: false,
      reason: LoopRejection.NotWaiting,
    });
  });
});

describe("stop", () => {
  it("cancels every timer at every step, and nothing happens after it", () => {
    // Stops one more step into the series each time
    for (let stopAt = 0; stopAt < 150; stopAt++) {
      const run = start({ seats: GREEDY });
      for (let i = 0; i < stopAt; i++) run.tick();
      let told = 0;
      run.loop.subscribe(() => told++);
      const before = allViews(run.loop);
      run.loop.stop();
      expect(run.pending()).toBe(0);
      run.advance(1_000_000);
      expect(allViews(run.loop)).toBe(before);
      expect(told).toBe(0);
    }
  });

  it("refuses moves afterwards", () => {
    const run = start();
    run.advance(TIMINGS.dealing);
    const { seat, moves } = onTurn(run.loop).game;
    run.loop.stop();
    const stopped = { ok: false, reason: LoopRejection.Stopped };
    expect(run.loop.move(seat, moves[0])).toEqual(stopped);
    expect(run.loop.next(seat)).toEqual(stopped);
    expect(run.pending()).toBe(0);
  });

  it("works from inside a listener", () => {
    const run = start({ seats: GREEDY });
    let told = 0;
    run.loop.subscribe(() => run.loop.stop());
    run.loop.subscribe(() => told++);
    run.tick();
    expect(run.pending()).toBe(0);
    expect(told).toBe(0);
  });
});

describe("a failing bot", () => {
  const throws: Bot = () => {
    throw new Error("broken");
  };
  // A move for a card nobody holds in this phase
  const illegal: Bot = (view, seed) => [
    { type: MoveType.PlayCard, seat: view.seat, card: card(3, Suit.Spades) },
    seed,
  ];
  const otherSeat: Bot = (view, seed) => [
    { type: MoveType.Pass, seat: ((view.seat + 1) % SEATS.length) as Seat },
    seed,
  ];
  const nothing = (() => undefined) as unknown as Bot;

  it("does not freeze the game, and is reported", () => {
    for (const bot of [throws, illegal, otherSeat, nothing]) {
      const run = start({ seats: SEATS.map(() => bot) });
      while (run.loop.view(0).step !== Step.Finished) run.tick();
      expect(run.loop.view(0).results).toHaveLength(4);
      expect(run.problems.length).toBeGreaterThan(100);
      expect(run.problems[0]).toMatchObject({ source: ProblemSource.Bot });
    }
  });

  it("has the first legal move played for it", () => {
    const run = start({ seats: SEATS.map(() => throws) });
    run.advance(TIMINGS.dealing);
    const { seat } = onTurn(run.loop).game;
    run.advance(TIMINGS.botBid);
    expect(run.loop.view(0).game.auction.at(-1)).toEqual({
      seat,
      amount: null,
    });
  });
});

describe("a listener", () => {
  it("that throws stops neither the game nor the others", () => {
    const run = start({ seats: GREEDY, numberOfGames: 1 });
    let told = 0;
    run.loop.subscribe(() => {
      throw new Error("broken");
    });
    run.loop.subscribe(() => told++);
    while (run.loop.view(0).step !== Step.Finished) run.tick();
    expect(told).toBe(run.problems.length);
    expect(run.problems[0]).toMatchObject({ source: ProblemSource.Listener });
  });

  it("may move as soon as it is told", () => {
    const run = start();
    run.loop.subscribe(() => {
      const view = run.loop.view(0);
      if (view.step === Step.ContractShown) run.loop.next(0);
      else if (view.step === Step.Turn) act(run.loop);
    });
    while (run.loop.view(0).step !== Step.GameSummary) run.tick();
    expect(run.problems).toEqual([]);
    expect(run.pending()).toBe(1);
  });

  it("is not told once it has left", () => {
    const run = start({ seats: GREEDY });
    let told = 0;
    const leave = run.loop.subscribe(() => told++);
    leave();
    run.tick();
    expect(told).toBe(0);
  });
});

describe("what comes out", () => {
  it("is a copy that cannot change the game", () => {
    const run = start();
    run.advance(TIMINGS.dealing);
    const before = allViews(run.loop);
    const view = onTurn(run.loop);
    view.game.hand.length = 0;
    view.game.auction.length = 0;
    view.game.moves.length = 0;
    view.totals[0] = 999;
    expect(allViews(run.loop)).toBe(before);
  });

  it("is a seat's view, the step and the time left", () => {
    expect(Object.keys(start().loop.view(0)).sort()).toEqual(
      [
        "numberOfGames",
        "gameNumber",
        "results",
        "totals",
        "winners",
        "game",
        "step",
        "until",
      ].sort()
    );
  });
});

describe("a new loop", () => {
  it("rejects bad options", () => {
    const why = (options: object) => {
      const created = createLoop({
        seed: 1,
        numberOfGames: GAMES_PER_SERIES,
        seats: PEOPLE,
        clock: fakeClock().clock,
        ...options,
      } as LoopOptions);
      return created.ok === false ? created.reason : "accepted";
    };
    expect(why({ seats: [greedyBot] })).toBe(LoopRejection.BadSeats);
    expect(why({ seed: -1 })).toBe(Rejection.BadSeed);
    expect(why({ numberOfGames: 0 })).toBe(Rejection.BadNumberOfGames);
    expect(why({ deck: createDeck().slice(1) })).toBe(Rejection.BadDeck);
  });

  it("can cut the last game's cards", () => {
    const first = start({ seats: GREEDY, numberOfGames: 1 });
    while (first.loop.view(0).step !== Step.Finished) first.tick();
    const deck: Card[] = first.loop
      .view(0)
      .game.tricks.flat()
      .map(played => played.card);
    const second = start({ deck, seed: 2 });
    const expected = unwrapSeries(
      createSeries({ seed: 2, numberOfGames: GAMES_PER_SERIES, deck })
    ).game;
    expect(SEATS.map(seat => second.loop.view(seat).game.hand)).toEqual(
      expected.hands
    );
  });

  it("celebrates a whitewash before the result", () => {
    const run = startWhitewash(1);
    playWhitewash(run);
    expect(run.loop.view(0).game.result?.whitewash).toBe(true);
    expect(run.tick()).toBe(5000);
    expect(run.loop.view(0).step).toBe(Step.Finished);
  });
});
