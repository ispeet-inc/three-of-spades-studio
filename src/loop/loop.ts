// createLoop runs a series: it asks the bots for moves, takes the moves of people, and
// waits between the steps so that players can follow the game. The engine decides
// what is allowed. Everything here is about when things happen
import {
  applySeriesMove,
  createSeries,
  gameResult,
  isSeriesOver,
  legalMoves,
  MoveType,
  NUMBER_OF_PLAYERS,
  Phase,
  phaseOf,
  playerView,
  Rejection,
  seriesView,
  startNextGame,
  turnOf,
  type Move,
  type Seat,
} from "../engine";
import type { Bot } from "../bots";
import { LoopRejection, PERSON, ProblemSource, Step } from "./types";
import type {
  LoopOptions,
  LoopResult,
  LoopView,
  Outcome,
  Problem,
  Refusal,
} from "./types";
import { TIMINGS } from "./utils/timings";

// The move or request was taken
const accepted: Outcome = { ok: true };
// The move or request was refused, and why
const refuse = (reason: Refusal): Outcome => ({ ok: false, reason });

// The bots get random numbers of their own, so that how they play does not change
// which cards are dealt. Any number other than 0 would do here
const BOT_SEED_MIX = 0x9e3779b9;
const botSeedFrom = (seed: number): number => (seed ^ BOT_SEED_MIX) >>> 0;

// What came back from a bot: its move, or what went wrong
type BotAnswer = { ok: true; move: Move } | { ok: false; error: unknown };

// How long a bot seems to think before it makes its move
const thinkingTime = (phase: Phase): number => {
  switch (phase) {
    case Phase.Bidding:
      return TIMINGS.botBid;
    case Phase.ChoosingTrump:
      return TIMINGS.botTrump;
    default:
      return TIMINGS.botPlay;
  }
};

// Starts a series and runs it until it is finished or stopped
export const createLoop = (options: LoopOptions): LoopResult => {
  const { seed, numberOfGames, clock, deck, onError } = options;
  if (options.seats?.length !== NUMBER_OF_PLAYERS) {
    return { ok: false, reason: LoopRejection.BadSeats };
  }
  const seats = [...options.seats];
  const isPerson = (seat: Seat): boolean => seats[seat] === PERSON;
  const hasPeople = seats.includes(PERSON);

  const created = createSeries({ seed, numberOfGames, deck });
  if (created.ok === false) return { ok: false, reason: created.reason };

  // The state of the loop. The series holds every hand, so it never leaves this
  // function: view gives each seat only what it may see
  let series = created.series;
  let botSeed = botSeedFrom(seed);
  let step: Step = Step.Dealing;
  // When the bid timer or the pause runs out. Null when there is none
  let until: number | null = null;
  // Everything that is counting down now
  let timers: unknown[] = [];
  let stopped = false;
  const listeners = new Set<() => void>();

  // Tells the owner of the loop about a problem. If that fails too, the loop goes on
  const report = (problem: Problem) => {
    try {
      onError?.(problem);
    } catch {
      // Nothing is left to tell
    }
  };

  // Tells every listener that something changed
  const notify = () => {
    // A listener may add or remove listeners, or stop the loop, so go through a copy
    for (const listener of [...listeners]) {
      if (stopped) return;
      try {
        listener();
      } catch (error) {
        report({ source: ProblemSource.Listener, seat: null, error });
      }
    }
  };

  // Runs this later, unless the step ends first
  const after = (ms: number, run: () => void) => {
    timers.push(clock.setTimeout(run, ms));
  };

  // Cancels everything that is counting down
  const cancelTimers = () => {
    timers.forEach(timer => clock.clearTimeout(timer));
    timers = [];
  };

  // Goes to a step that lasts until a person moves on, or for good. Here and below,
  // listeners are told last, as they may move the loop on themselves
  const enter = (nextStep: Step) => {
    cancelTimers();
    step = nextStep;
    until = null;
    notify();
  };

  // Goes to a step that lasts this long, and then does what comes after it
  const enterFor = (nextStep: Step, ms: number, whatsNext: () => void) => {
    cancelTimers();
    step = nextStep;
    until = clock.now() + ms;
    after(ms, whatsNext);
    notify();
  };

  // Shows the cards being dealt. The engine has dealt them already
  const showDeal = () => enterFor(Step.Dealing, TIMINGS.dealing, startTurn);

  // Waits for the seat whose turn it is, and starts its timers
  const startTurn = () => {
    cancelTimers();
    step = Step.Turn;
    until = null;
    const phase = phaseOf(series.game);
    const seat = turnOf(series.game) as Seat;
    const player = seats[seat];

    // Anyone who takes too long to bid passes. There is no such limit in the other
    // phases
    if (phase === Phase.Bidding) {
      until = clock.now() + TIMINGS.bidTimer;
      after(TIMINGS.bidTimer, () => play({ type: MoveType.Pass, seat }));
    }
    if (player !== PERSON) {
      after(thinkingTime(phase), () => playBot(seat, player));
    }
    notify();
  };

  // Gives the move to the engine, and goes on to whatever follows it
  const play = (move: Move): Outcome => {
    const phaseBefore = phaseOf(series.game);
    const result = applySeriesMove(series, move);
    if (result.ok === false) return refuse(result.reason);
    series = result.series;

    const phaseAfter = phaseOf(series.game);
    switch (phaseAfter) {
      case Phase.Bidding:
        startTurn();
        break;
      case Phase.ChoosingTrump:
        // This move ended the auction
        enterFor(Step.AuctionWon, TIMINGS.auctionWon, startTurn);
        break;
      case Phase.Playing:
        // The trump has just been chosen: show it until a person moves on. With only
        // bots at the table, nobody would
        if (phaseBefore === Phase.ChoosingTrump && hasPeople) {
          enter(Step.ContractShown);
        } else {
          startTurn();
        }
        break;
      case Phase.TrickDone:
      case Phase.GameOver:
        showTrick();
        break;
    }
    return accepted;
  };

  // Asks the bot for its move. Nothing a bot does may break the loop, so an error is
  // returned, not thrown
  const askBot = (seat: Seat, bot: Bot): BotAnswer => {
    try {
      const [move, nextSeed] = bot(playerView(series.game, seat), botSeed);
      botSeed = nextSeed;
      const isOwnMove = move.type !== MoveType.NextTrick && move.seat === seat;
      if (!isOwnMove) return { ok: false, error: LoopRejection.NotYourSeat };
      return { ok: true, move };
    } catch (error) {
      return { ok: false, error };
    }
  };

  // Makes the bot's move. If the bot fails, the game still has to go on, so the first
  // legal move is made instead
  const playBot = (seat: Seat, bot: Bot) => {
    const answer = askBot(seat, bot);
    let error: unknown;
    if (answer.ok === true) {
      const outcome = play(answer.move);
      if (outcome.ok === true) return;
      error = outcome.reason;
    } else {
      error = answer.error;
    }

    // Play before reporting, so that the report cannot get in the way
    play(legalMoves(series.game, seat)[0]);
    report({ source: ProblemSource.Bot, seat, error });
  };

  // Leaves the full trick on the table for players to see, and then collects it
  const showTrick = () =>
    enterFor(Step.TrickShown, TIMINGS.trickShown, collectTrick);
  const collectTrick = () =>
    enterFor(Step.TrickCollected, TIMINGS.trickCollected, afterTrick);

  // Starts the next trick, or ends the game after the last one
  const afterTrick = () => {
    if (phaseOf(series.game) === Phase.GameOver) {
      finishGame();
      return;
    }
    const result = applySeriesMove(series, { type: MoveType.NextTrick });
    if (result.ok === false) return;
    series = result.series;
    startTurn();
  };

  // Celebrates a whitewash, if this was one, before the summary
  const finishGame = () => {
    const isWhitewash = gameResult(series.game)?.whitewash === true;
    if (isWhitewash) {
      enterFor(Step.Whitewash, TIMINGS.whitewash, showSummary);
    } else {
      showSummary();
    }
  };

  // Shows the result. The next game starts by itself, if there is one
  const showSummary = () => {
    if (isSeriesOver(series)) {
      enter(Step.Finished);
    } else {
      enterFor(Step.GameSummary, TIMINGS.gameSummary, startGame);
    }
  };

  // Starts the next game of the series
  const startGame = () => {
    const result = startNextGame(series);
    if (result.ok === false) return;
    series = result.series;
    showDeal();
  };

  // What this seat may see
  const view = (seat: Seat): LoopView => {
    const seen = seriesView(series, seat);
    // The engine does not know about pauses, and lists moves during them too
    if (step !== Step.Turn) seen.game.moves = [];
    return { ...seen, step, until };
  };

  // Makes a person's move. These checks are about who moves and when. The engine
  // checks the move itself
  const move = (seat: Seat, chosen: Move): Outcome => {
    if (stopped) return refuse(LoopRejection.Stopped);
    if (!isPerson(seat)) return refuse(LoopRejection.NotAPerson);
    if (typeof chosen !== "object" || chosen === null) {
      return refuse(Rejection.BadMove);
    }
    // The loop clears the table itself, after the pause
    if (chosen.type === MoveType.NextTrick) {
      return refuse(LoopRejection.LoopOnly);
    }
    if (chosen.seat !== seat) return refuse(LoopRejection.NotYourSeat);
    if (step !== Step.Turn) return refuse(LoopRejection.NotNow);
    // A browser can run timers late when the tab is in the background, so look at the
    // time as well
    const isTooLate = until !== null && clock.now() >= until;
    if (isTooLate) return refuse(LoopRejection.TooLate);
    return play(chosen);
  };

  // A person moves on from a step that waits for them
  const next = (seat: Seat): Outcome => {
    if (stopped) return refuse(LoopRejection.Stopped);
    if (!isPerson(seat)) return refuse(LoopRejection.NotAPerson);
    switch (step) {
      case Step.ContractShown:
        startTurn();
        return accepted;
      case Step.GameSummary:
        startGame();
        return accepted;
      default:
        return refuse(LoopRejection.NotWaiting);
    }
  };

  // Adds a listener, and returns a function that removes it again
  const subscribe = (listener: () => void) => {
    if (!stopped) listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  };

  // Cancels every timer and drops every listener
  const stop = () => {
    stopped = true;
    cancelTimers();
    listeners.clear();
  };

  showDeal();
  return { ok: true, loop: { view, move, next, subscribe, stop } };
};
