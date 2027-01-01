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
} from "../engine";
import type { Bot } from "../bots";
import type {
  LoopOptions,
  LoopResult,
  LoopView,
  Outcome,
  Problem,
  Refusal,
  Step,
} from "./types";
import { TIMINGS } from "./utils/timings";

const done: Outcome = { ok: true };
// Why a move or request was not taken
const refuse = (reason: Refusal): Outcome => ({ ok: false, reason });

// Starts a series and runs it until it is finished or stopped
export const createLoop = (options: LoopOptions): LoopResult => {
  const { seed, length, clock, deck, onError } = options;
  if (options.seats?.length !== NUMBER_OF_PLAYERS) {
    return { ok: false, reason: "badSeats" };
  }
  const seats = [...options.seats];
  const created = createSeries({ seed, length, deck });
  if (created.ok === false) return { ok: false, reason: created.reason };

  // Only the engine makes a new series, and it never leaves this function
  let series = created.series;
  // The bots' seed, kept apart from the one that deals
  let botSeed = (seed ^ 0x9e3779b9) >>> 0;
  let step: Step = "dealing";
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
  const deal = () => enter("dealing", TIMINGS.dealing, startTurn);

  // Waits for the seat whose turn it is, and starts its timers
  const startTurn = () => {
    cancelTimers();
    step = "turn";
    until = null;
    const phase = phaseOf(series.game);
    const seat = turnOf(series.game) as Seat;
    const player = seats[seat];

    if (phase === "bidding") {
      until = clock.now() + TIMINGS.bidTimer;
      after(TIMINGS.bidTimer, () => play({ type: "pass", seat }));
    }
    if (player !== "person") {
      const thinking = {
        bidding: TIMINGS.botBid,
        choosingTrump: TIMINGS.botTrump,
        playing: TIMINGS.botPlay,
      }[phase as "bidding" | "choosingTrump" | "playing"];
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

    if (before === "bidding" && phase === "choosingTrump") {
      enter("auctionWon", TIMINGS.auctionWon, startTurn);
    } else if (before === "choosingTrump") {
      // With nobody to move on, do not wait
      if (seats.includes("person")) enter("contractShown");
      else startTurn();
    } else if (phase === "trickDone" || phase === "gameOver") {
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
      if (move.type !== "nextTrick" && move.seat === seat) chosen = move;
      else error = "notYourSeat";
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
    enter("trickShown", TIMINGS.trickShown, () =>
      enter("trickCollected", TIMINGS.trickCollected, clearTrick)
    );

  // Starts the next trick, or ends the game after the last one
  const clearTrick = () => {
    if (phaseOf(series.game) === "gameOver") return finishGame();
    const applied = applySeriesMove(series, { type: "nextTrick" });
    if (applied.ok === false) return;
    series = applied.series;
    startTurn();
  };

  // Celebrates a whitewash before the summary
  const finishGame = () => {
    if (gameResult(series.game)?.whitewash) {
      enter("whitewash", TIMINGS.whitewash, summarise);
    } else {
      summarise();
    }
  };

  // Shows the result, and deals the next game if there is one
  const summarise = () => {
    if (isSeriesOver(series)) enter("finished");
    else enter("gameSummary", TIMINGS.gameSummary, nextGame);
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
    if (step !== "turn") seen.game.moves = [];
    return { ...seen, step, until };
  };

  // A person's move, for their own seat and in time
  const move = (seat: Seat, chosen: Move): Outcome => {
    if (stopped) return refuse("stopped");
    if (seats[seat] !== "person") return refuse("notAPerson");
    if (typeof chosen !== "object" || chosen === null) return refuse("badMove");
    // The loop clears the table itself, after the pause
    if (chosen.type === "nextTrick") return refuse("loopOnly");
    if (chosen.seat !== seat) return refuse("notYourSeat");
    if (step !== "turn") return refuse("notNow");
    // The timer may be late to fire, in a tab in the background
    if (until !== null && clock.now() >= until) return refuse("tooLate");
    return play(chosen);
  };

  // A person moving on from a step that waits for them
  const next = (seat: Seat): Outcome => {
    if (stopped) return refuse("stopped");
    if (seats[seat] !== "person") return refuse("notAPerson");
    if (step === "contractShown") startTurn();
    else if (step === "gameSummary") nextGame();
    else return refuse("notWaiting");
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
