import type { Bot } from "../bots";
import type { Card, Move, Rejection, Seat, SeriesView } from "../engine";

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

// What one seat may see: its view of the series, and what the loop is doing
export interface LoopView extends SeriesView {
  step: Step;
  // When the bid timer or the pause runs out, in the clock's time. Null when
  // nothing is counting down, apart from a bot thinking
  until: number | null;
}

// Who plays a seat: a bot, or a person, whose moves come in through loop.move
export const PERSON = "person";
export type Player = Bot | typeof PERSON;

// Why the loop refused something, on top of the engine's own reasons
export enum LoopRejection {
  // The loop has been stopped
  Stopped = "stopped",
  // A bot plays this seat
  NotAPerson = "notAPerson",
  // The move is for another seat than the one making it
  NotYourSeat = "notYourSeat",
  // Only the loop itself may make this move
  LoopOnly = "loopOnly",
  // No move can be made in this step
  NotNow = "notNow",
  // The bid timer has run out
  TooLate = "tooLate",
  // This step does not wait for a person to move on
  NotWaiting = "notWaiting",
  // There is not one player for each seat
  BadSeats = "badSeats",
}

// Why a move or request was refused
export type Refusal = Rejection | LoopRejection;

// Whether a move or request was taken
export type Outcome = { ok: true } | { ok: false; reason: Refusal };

// Whose code went wrong
export enum ProblemSource {
  Bot = "bot",
  Listener = "listener",
}

// Something that went wrong, which the loop got past by itself. If the move of a bot
// was refused, the error is the reason
export interface Problem {
  source: ProblemSource;
  // The seat of the bot. Null for a listener
  seat: Seat | null;
  error: unknown;
}

// What createLoop needs to start a series
export interface LoopOptions {
  seed: number;
  // Any number from 1 up
  numberOfGames: number;
  // Who plays each seat: seats[2] plays seat 2
  seats: readonly Player[];
  clock: Clock;
  // The cards of the last game played before this series, in the order they were
  // played: the cards of view.game.tricks when a game is over. Without them, a new
  // deck is shuffled
  deck?: Card[];
  // Told about every problem
  onError?: (problem: Problem) => void;
}

// A running series
export interface Loop {
  // What this seat may see now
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

// The running loop, or why it could not start
export type LoopResult =
  | { ok: true; loop: Loop }
  | { ok: false; reason: Rejection | LoopRejection.BadSeats };
