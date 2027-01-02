import type { Bot } from "../bots";
import type {
  Card,
  Move,
  Rejection,
  Seat,
  SeriesLength,
  SeriesView,
} from "../engine";

// The time, as the loop is given it. Each function is called on the clock, so
// the browser's timers have to be wrapped, not copied onto it
export interface Clock {
  now: () => number;
  setTimeout: (run: () => void, ms: number) => unknown;
  clearTimeout: (timer: unknown) => void;
}

// What the loop is waiting for. Only during Turn can a move be made
export enum Step {
  Dealing = "dealing",
  Turn = "turn",
  AuctionWon = "auctionWon",
  // Trump and teammate card are on show until a person moves on
  ContractShown = "contractShown",
  // The full trick is on show, then it is being collected. After the last card
  // of a game it is the last of view.game.tricks, not on the table
  TrickShown = "trickShown",
  TrickCollected = "trickCollected",
  Whitewash = "whitewash",
  GameSummary = "gameSummary",
  Finished = "finished",
}

export interface LoopView extends SeriesView {
  step: Step;
  // When the bid timer or the pause runs out, in the clock's time. Null when
  // nothing is counting down, apart from a bot thinking
  until: number | null;
}

export type Player = Bot | "person";

// Why the loop refused something, on top of the engine's own reasons
export enum LoopRejection {
  Stopped = "stopped",
  NotAPerson = "notAPerson",
  NotYourSeat = "notYourSeat",
  LoopOnly = "loopOnly",
  NotNow = "notNow",
  TooLate = "tooLate",
  NotWaiting = "notWaiting",
  BadSeats = "badSeats",
}

export type Refusal = Rejection | LoopRejection;

export type Outcome = { ok: true } | { ok: false; reason: Refusal };

// Something that went wrong and was stepped over. For a bot's refused move the
// error is the reason
export interface Problem {
  source: "bot" | "listener";
  seat: Seat | null;
  error: unknown;
}

export interface LoopOptions {
  seed: number;
  length: SeriesLength;
  // Who plays each seat, indexed by seat
  seats: readonly Player[];
  clock: Clock;
  // The cards of the last game played, if there was one: at the end of a game
  // they are those of view.game.tricks, in order
  deck?: Card[];
  onError?: (problem: Problem) => void;
}

export interface Loop {
  view: (seat: Seat) => LoopView;
  // A person's move for their own seat
  move: (seat: Seat, move: Move) => Outcome;
  // A person moving on from ContractShown or GameSummary
  next: (seat: Seat) => Outcome;
  // Calls the listener after every change. Returns how to stop listening
  subscribe: (listener: () => void) => () => void;
  // Ends the loop for good
  stop: () => void;
}

export type LoopResult =
  | { ok: true; loop: Loop }
  | { ok: false; reason: Rejection | LoopRejection.BadSeats };
