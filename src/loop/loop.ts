import { LoopRejection, Step } from "./types";
import {
  NUMBER_OF_PLAYERS,
  applySeriesMove,
  createSeries,
  gameResult,
  isSeriesOver,
  legalMoves,
  phaseOf,
  playerView,
  seriesView,
  startNextGame,
  turnOf,
  type Move,
  type Seat,
  Phase,
  MoveType,
  Rejection,
} from "../engine";
import type { Bot } from "../bots";
import type {
  LoopOptions,
  LoopResult,
  LoopView,
  Outcome,
  Problem,
  Refusal,
} from "./types";
import { TIMINGS } from "./utils/timings";

const done: Outcome = { ok: true };
// Why a move or request was not taken
const refuse = (reason: Refusal): Outcome => ({ ok: false, reason });

// Starts a series and runs it until it is finished or stopped
export const createLoop = (options: LoopOptions): LoopResult => {
  const { seed, length, clock, deck, onError } = options;
  if (options.seats?.length !== NUMBER_OF_PLAYERS) {
    return { ok: false, reason: LoopRejection.BadSeats };
  }
  const seats = [...options.seats];
  const created = createSeries({ seed, length, deck });
  if (created.ok === false) return { ok: false, reason: created.reason };

  // Only the engine makes a new series, and it never leaves this function
  let series = created.series;
  // The bots' seed, kept apart from the one that deals
  let botSeed = (seed ^ 0x9e3779b9) >>> 0;
  let step: Step = Step.Dealing;
  let until: number | null = null;
  let timers: unknown[] = [];
  let stopped = false;
  const listeners = new Set<() => void>();

  // Tells the owner of the loop, without letting that break the loop
  const report = (problem: Problem) => {
    try {
      onError?.(problem);
    } catch {
      // Nothing is left to tell
    }
  };

  // Tells every listener that something changed
  const notify = () => {
    for (const listener of [...listeners]) {
      if (stopped) return;
      try {
        listener();
      } catch (error) {
        report({ source: "listener", seat: null, error });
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

  // Moves to a step. Listeners are told last, as they may move the loop on
  const enter = (to: Step, ms: number | null = null, then?: () => void) => {
    cancelTimers();
    step = to;
    until = ms === null ? null : clock.now() + ms;
    if (ms !== null && then) after(ms, then);
    notify();
  };

  // The cards are being dealt
  const deal = () => enter(Step.Dealing, TIMINGS.dealing, startTurn);

  // Waits for the seat whose turn it is, and starts its timers
  const startTurn = () => {
    cancelTimers();
    step = Step.Turn;
    until = null;
    const phase = phaseOf(series.game);
    const seat = turnOf(series.game) as Seat;
    const player = seats[seat];

    if (phase === Phase.Bidding) {
      until = clock.now() + TIMINGS.bidTimer;
      after(TIMINGS.bidTimer, () => play({ type: MoveType.Pass, seat }));
    }
    if (player !== "person") {
      const thinking = {
        [Phase.Bidding]: TIMINGS.botBid,
        [Phase.ChoosingTrump]: TIMINGS.botTrump,
        [Phase.Playing]: TIMINGS.botPlay,
      }[phase as Phase.Bidding | Phase.ChoosingTrump | Phase.Playing];
      after(thinking, () => playBot(seat, player));
    }
    notify();
  };

  // Gives the move to the engine and goes on to whatever follows it
  const play = (move: Move): Outcome => {
    const before = phaseOf(series.game);
    const applied = applySeriesMove(series, move);
    if (applied.ok === false) return refuse(applied.reason);
    series = applied.series;
    const phase = phaseOf(series.game);

    if (before === Phase.Bidding && phase === Phase.ChoosingTrump) {
      enter(Step.AuctionWon, TIMINGS.auctionWon, startTurn);
    } else if (before === Phase.ChoosingTrump) {
      // With nobody to move on, do not wait
      if (seats.includes("person")) enter(Step.ContractShown);
      else startTurn();
    } else if (phase === Phase.TrickDone || phase === Phase.GameOver) {
      showTrick();
    } else {
      startTurn();
    }
    return done;
  };

  // Asks the bot for its move. If it fails, plays the first legal move instead
  const playBot = (seat: Seat, bot: Bot) => {
    let chosen: Move | null = null;
    let error: unknown;
    try {
      const [move, nextSeed] = bot(playerView(series.game, seat), botSeed);
      botSeed = nextSeed;
      if (move.type !== MoveType.NextTrick && move.seat === seat) chosen = move;
      else error = LoopRejection.NotYourSeat;
    } catch (thrown) {
      error = thrown;
    }
    if (chosen) {
      const outcome = play(chosen);
      if (outcome.ok === true) return;
      error = outcome.reason;
    }
    // Play before reporting, so that the report cannot get in the way
    play(legalMoves(series.game, seat)[0]);
    report({ source: "bot", seat, error });
  };

  // Shows the full trick, then lets it be collected
  const showTrick = () =>
    enter(Step.TrickShown, TIMINGS.trickShown, () =>
      enter(Step.TrickCollected, TIMINGS.trickCollected, clearTrick)
    );

  // Starts the next trick, or ends the game after the last one
  const clearTrick = () => {
    if (phaseOf(series.game) === Phase.GameOver) return finishGame();
    const applied = applySeriesMove(series, { type: MoveType.NextTrick });
    if (applied.ok === false) return;
    series = applied.series;
    startTurn();
  };

  // Celebrates a whitewash before the summary
  const finishGame = () => {
    if (gameResult(series.game)?.whitewash) {
      enter(Step.Whitewash, TIMINGS.whitewash, summarise);
    } else {
      summarise();
    }
  };

  // Shows the result, and deals the next game if there is one
  const summarise = () => {
    if (isSeriesOver(series)) enter(Step.Finished);
    else enter(Step.GameSummary, TIMINGS.gameSummary, nextGame);
  };

  // Deals the next game of the series
  const nextGame = () => {
    const started = startNextGame(series);
    if (started.ok === false) return;
    series = started.series;
    deal();
  };

  // What this seat may see. No moves are offered during a pause
  const view = (seat: Seat): LoopView => {
    const seen = seriesView(series, seat);
    if (step !== Step.Turn) seen.game.moves = [];
    return { ...seen, step, until };
  };

  // A person's move, for their own seat and in time
  const move = (seat: Seat, chosen: Move): Outcome => {
    if (stopped) return refuse(LoopRejection.Stopped);
    if (seats[seat] !== "person") return refuse(LoopRejection.NotAPerson);
    if (typeof chosen !== "object" || chosen === null) {
      return refuse(Rejection.BadMove);
    }
    // The loop clears the table itself, after the pause
    if (chosen.type === MoveType.NextTrick) {
      return refuse(LoopRejection.LoopOnly);
    }
    if (chosen.seat !== seat) return refuse(LoopRejection.NotYourSeat);
    if (step !== Step.Turn) return refuse(LoopRejection.NotNow);
    // The timer may be late to fire, in a tab in the background
    if (until !== null && clock.now() >= until) {
      return refuse(LoopRejection.TooLate);
    }
    return play(chosen);
  };

  // A person moving on from a step that waits for them
  const next = (seat: Seat): Outcome => {
    if (stopped) return refuse(LoopRejection.Stopped);
    if (seats[seat] !== "person") return refuse(LoopRejection.NotAPerson);
    if (step === Step.ContractShown) startTurn();
    else if (step === Step.GameSummary) nextGame();
    else return refuse(LoopRejection.NotWaiting);
    return done;
  };

  // Adds a listener
  const subscribe = (listener: () => void) => {
    if (!stopped) listeners.add(listener);
    // Removes it again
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

  deal();
  return { ok: true, loop: { view, move, next, subscribe, stop } };
};
