import { describe, expect, it } from "vitest";
import { initialBiddingState } from "./gameSetupUtils";

describe("initialBiddingState", () => {
  it("opens an active round at 165, with the next seat to act", () => {
    expect(initialBiddingState(4, 2, true)).toEqual({
      biddingActive: true,
      currentBid: 165,
      currentBidder: 3,
      passedPlayers: [],
      bidWinner: null,
      bidHistory: { 2: 165 },
      bidTimer: 30,
    });
  });

  it("wraps from the last seat to the first", () => {
    expect(initialBiddingState(4, 3, true).currentBidder).toBe(0);
  });

  it("records no opening bid while inactive", () => {
    expect(initialBiddingState(4, 2, false)).toEqual({
      biddingActive: false,
      currentBid: 165,
      currentBidder: 2,
      passedPlayers: [],
      bidWinner: null,
      bidHistory: {},
      bidTimer: 30,
    });
  });
});
