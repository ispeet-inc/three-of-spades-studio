// The game loop: it holds the running series, asks bots for moves, runs the
// timers and pauses, and hands out player views. Everything outside this folder
// imports from here.
//
// loop.ts    createLoop: the steps of a series, in the order they happen
//              dealing → turns (bidding) → auctionWon → turn (trump) →
//              contractShown → turns → trickShown → trickCollected →
//              whitewash → gameSummary → dealing ... → finished
// types.ts   the loop, its options, and what it hands out
// utils/     how long each timer and pause lasts
// tests/     tests and a clock they can move by hand
export { createLoop } from "./loop";
export { LoopRejection, PERSON, ProblemSource, Step } from "./types";
export type * from "./types";
export { TIMINGS } from "./utils/timings";
