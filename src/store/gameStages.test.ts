import { describe, expect, it } from "vitest";
import {
  GameStages,
  isValidStageTransition,
  type GameStage,
} from "./gameStages";

const ALLOWED: Record<GameStage, GameStage[]> = {
  INIT: ["DISTRIBUTE_CARDS"],
  DISTRIBUTE_CARDS: ["BIDDING"],
  BIDDING: ["BIDDING_COMPLETE"],
  BIDDING_COMPLETE: ["TRUMP_SELECTION"],
  TRUMP_SELECTION: ["TRUMP_SELECTION_COMPLETE"],
  TRUMP_SELECTION_COMPLETE: ["PLAYING"],
  PLAYING: ["CARDS_DISPLAY", "GAME_OVER"],
  CARDS_DISPLAY: ["TRICK_COMPLETE"],
  TRICK_COMPLETE: ["PLAYING", "GAME_OVER", "GAME_SUMMARY", "SERIES_SUMMARY"],
  GAME_OVER: ["GAME_SUMMARY", "INIT"],
  GAME_SUMMARY: ["SERIES_SUMMARY", "DISTRIBUTE_CARDS"],
  SERIES_SUMMARY: ["INIT"],
};

describe("isValidStageTransition", () => {
  it.each(Object.values(GameStages))("from %s", from => {
    const allowed = Object.values(GameStages).filter(to =>
      isValidStageTransition(from, to)
    );

    expect(allowed.sort()).toEqual([...ALLOWED[from]].sort());
  });
});
