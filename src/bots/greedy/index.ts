// The greedy bot: it plays to fixed habits and looks no further than the current
// trick. bid.ts, trump.ts and play.ts hold what it does in each phase
import { Phase } from "../../engine";
import type { Move, PlayerView } from "../../engine";
import type { Bot } from "../types";
import { chooseBid } from "./bid";
import { chooseCard } from "./play";
import { chooseTrump } from "./trump";

// The move for the phase the game is in
const chooseMove = (view: PlayerView): Move => {
  if (view.moves.length === 0) throw new Error("This seat has no move to make");
  switch (view.phase) {
    case Phase.Bidding:
      return chooseBid(view);
    case Phase.ChoosingTrump:
      return chooseTrump(view);
    case Phase.Playing:
      return chooseCard(view);
    case Phase.TrickDone:
    case Phase.GameOver:
      // The only move here is to clear the trick
      return view.moves[0];
  }
};

// It leaves nothing to chance, so it returns the seed as it got it
export const greedyBot: Bot = (view, seed) => [chooseMove(view), seed];
