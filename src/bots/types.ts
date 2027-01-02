import type { Move, PlayerView } from "../engine";

// Chooses a move for the seat whose view this is. The view must have a move to
// choose from. A bot takes a seed and returns the next one, so that a
// game can be replayed
export type Bot = (
  view: PlayerView,
  seed: number
) => [move: Move, nextSeed: number];
