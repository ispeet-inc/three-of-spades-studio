// The auction is the list of every bid and pass, in order. The current bid, who
// is next and who has won are all read from that list
import { Rejection } from "../types";
import { NUMBER_OF_PLAYERS, nextSeat } from "../utils/cards";
import type { AuctionCall, Seat } from "../types";

export const OPENING_BID = 165;
export const MAX_BID = 250;

// Bids go up in small steps until they reach this bid, then in large steps
const LARGE_STEP_FROM = 200;
export const SMALL_BID_STEP = 5;
const LARGE_BID_STEP = 10;

// The lowest bid allowed after this one: one step more
export const minimumRaise = (bid: number): number => {
  const step = bid < LARGE_STEP_FROM ? SMALL_BID_STEP : LARGE_BID_STEP;
  return bid + step;
};

// Whether this amount is on a step: a multiple of the step size that applies
const isBidStep = (amount: number): boolean => {
  const step = amount <= LARGE_STEP_FROM ? SMALL_BID_STEP : LARGE_BID_STEP;
  return amount % step === 0;
};

// Why this bid is not allowed, or null if it is
export const bidError = (current: number, amount: number): Rejection | null => {
  if (amount > MAX_BID) return Rejection.BidTooHigh;
  if (amount < minimumRaise(current)) return Rejection.BidTooLow;
  if (!isBidStep(amount)) return Rejection.BidStep;
  return null;
};

// The last bid made, which is always the highest
const highestBid = (auction: AuctionCall[]): AuctionCall => {
  const bids = auction.filter(call => call.amount !== null);
  return bids[bids.length - 1];
};

// The amount to beat
export const currentBid = (auction: AuctionCall[]): number =>
  highestBid(auction).amount as number;

// Whether this seat is out of the auction
export const hasPassed = (auction: AuctionCall[], seat: Seat): boolean =>
  auction.some(call => call.seat === seat && call.amount === null);

// The last seat that has not passed, which is always the highest bidder
export const bidWinner = (auction: AuctionCall[]): Seat | null => {
  // A seat passes only once, so 3 passes mean that one seat is left
  const passes = auction.filter(call => call.amount === null);
  const isBiddingOver = passes.length === NUMBER_OF_PLAYERS - 1;
  return isBiddingOver ? highestBid(auction).seat : null;
};

// The next seat, clockwise, that has not passed
export const nextBidder = (auction: AuctionCall[]): Seat => {
  const lastCall = auction[auction.length - 1];
  let seat = nextSeat(lastCall.seat);
  while (hasPassed(auction, seat)) {
    seat = nextSeat(seat);
  }
  return seat;
};
