import { describe, expect, it } from "vitest";
import { cardPoints } from "../utils/cards";
import { gameResult, cardsInPlayOrder, teamPoints } from "../core/scoring";
import { newGame, playRandomGame } from "./testHelpers";
import type { Seat } from "../types";

describe("random legal play", () => {
  it("finishes 1,000 games with all 250 points shared out", () => {
    for (let seed = 0; seed < 1000; seed++) {
      const opener = (seed % 4) as Seat;
      // A failure to finish throws inside playRandomGame
      const { game } = playRandomGame(newGame(seed, opener), seed);
      const { bidding, defending } = teamPoints(game);

      expect(bidding + defending).toBe(250);
      expect(
        cardsInPlayOrder(game).reduce((s, c) => s + cardPoints(c), 0)
      ).toBe(250);
      expect(game.hands.flat()).toEqual([]);
      expect(gameResult(game)).not.toBeNull();
    }
  }, 20_000);
});
