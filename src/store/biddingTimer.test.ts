import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Every test gets its own store and sagas. Only legal moves are dispatched: the
// current bidder acts, and raises use the minimum increment.
const startBidding = async () => {
  vi.resetModules();
  const { store } = await import("./index");
  const { passBid, placeBid, setStage, startBiddingRound } = await import(
    "./gameSlice"
  );

  store.dispatch(setStage("BIDDING"));
  store.dispatch(startBiddingRound());

  const bidding = () => store.getState().game.biddingState;
  const raise = () => {
    const { currentBid, currentBidder } = bidding();
    store.dispatch(
      placeBid({
        playerIndex: currentBidder,
        bidAmount: currentBid + (currentBid < 200 ? 5 : 10),
      })
    );
  };
  const pass = () => {
    store.dispatch(passBid({ playerIndex: bidding().currentBidder }));
  };

  return { bidding, raise, pass };
};

const seconds = (count: number) => vi.advanceTimersByTimeAsync(count * 1000);

describe("bidding timer", { timeout: 20_000 }, () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(console, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("counts down from the start of the round", async () => {
    const { bidding } = await startBidding();

    expect(bidding().bidTimer).toBe(30);
    await seconds(3);
    expect(bidding().bidTimer).toBe(27);
  });

  it("counts down after several bids and passes in a row", async () => {
    const { bidding, raise, pass } = await startBidding();
    await seconds(3);

    for (const move of [raise, raise, pass, raise, pass]) {
      move();
      expect(bidding().bidTimer).toBe(30);
      await seconds(3);
      expect(bidding().bidTimer).toBe(27);
    }
  });

  it("auto-passes at 0 and counts down for the next bidder", async () => {
    const { bidding } = await startBidding();

    for (const passed of [[1], [1, 2]]) {
      const bidder = bidding().currentBidder;

      await seconds(29);
      expect(bidding().bidTimer).toBe(1);
      expect(bidding().currentBidder).toBe(bidder);

      await seconds(1);
      expect(bidding().passedPlayers).toEqual(passed);
      expect(bidding().currentBidder).toBe(bidder + 1);
      expect(bidding().bidTimer).toBe(30);
    }

    await seconds(3);
    expect(bidding().bidTimer).toBe(27);
  });

  it("stops once only one bidder is left", async () => {
    const { bidding, raise, pass } = await startBidding();
    raise();
    pass();
    pass();
    await seconds(4);
    expect(bidding().bidTimer).toBe(26);

    pass();
    const atEnd = { ...bidding() };
    expect(atEnd.bidWinner).toBe(1);

    await seconds(60);
    expect(bidding()).toEqual(atEnd);
    expect(vi.getTimerCount()).toBe(0);
  });
});
